//! State shared by every request.

use std::sync::Arc;

use common::{AppConfig, retry::Retry};
use ephdata::ayanamsha::Ayanamsha;
use geography::Cities;
use patro::catalog::{DocumentsService, documents_service};

/// Shared by every request. Connection pools (Postgres, Redis) join it in step 2.
#[derive(Debug, Clone)]
pub struct AppState {
    /// Settings, read once at startup.
    pub config: Arc<AppConfig>,
    /// The GeoNames city database.
    pub cities: Cities,
    /// Documents and Veda catalog data.
    pub documents: DocumentsService,
    /// Shared weather client and forecast cache.
    pub weather: crate::weather::WeatherService,
    /// Publisher headlines, read from RSS and kept in memory.
    pub news: crate::news::NewsService,
    /// NEPSE share prices, recorded through the trading day.
    pub nepse: crate::nepse::NepseService,
    /// Lock Screen cards kept up by push.
    pub card: crate::card::CardPush,
    /// A fixed "now" for tests; the system clock when `None`.
    pub fixed_now: Option<timescale::UtcInstant>,
    /// The account layer (Postgres), when `PATRO_RS_DATABASE_URL` is set.
    pub accounts: Option<accounts::Accounts>,
    /// Vastu reference data, read on first use.
    vastu: Arc<Retry<Arc<vastu::Rules>, String>>,
    /// The Surya Siddhanta Chebyshev file (`PATRO_RS_SURYA_CHEB`): batches for clients. `None` answers 501.
    pub surya_cheb: Option<std::sync::Arc<siddhanta_table::cheb::ChebTable>>,
    /// The Drik Chebyshev file (`PATRO_RS_DRIK_CHEB`): batches for clients. `None` answers 501.
    pub drik_cheb: Option<std::sync::Arc<siddhanta_table::cheb::ChebTable>>,
}

/// The own-ephemeris files a server loaded, and the system built on them.
#[derive(Debug, Clone, Copy)]
pub struct DrikFiles {
    /// The system requests with `siddhanta=drik` are answered by (Lahiri).
    pub system: astronomy::System,
    /// The same kernel in every ayanamsha, by [`Ayanamsha::index`].
    pub modes: [astronomy::System; 5],
    /// Kernel file size, bytes.
    pub kernel_bytes: u64,
}

impl DrikFiles {
    /// The system for `mode`.
    #[must_use]
    pub const fn system_in(&self, mode: Ayanamsha) -> astronomy::System {
        self.modes[mode.index()]
    }
}

/// Loads `kernel.veph` from the folder named by `PATRO_RS_EPHDATA` on first success. A failed load (the
/// file mid-deploy, a full disk) is tried again 30 s later instead of keeping drik off until a restart.
/// The data is leaked on purpose: it lives as long as the process and every request reads it without
/// reference counting.
fn load_drik() -> Option<DrikFiles> {
    static LOADED: Retry<DrikFiles> = Retry::new();
    LOADED.get_or_try(load_drik_files).copied()
}

fn load_drik_files() -> Option<DrikFiles> {
    let dir = std::path::PathBuf::from(std::env::var_os("PATRO_RS_EPHDATA")?);
    let kernel_path = dir.join("kernel.veph");
    let sky = match ephdata::Sky::open(&kernel_path) {
        Ok(sky) => Arc::new(sky),
        Err(e) => {
            tracing::error!(error = %e, path = %kernel_path.display(), "own ephemeris kernel not loaded: siddhanta=drik stays off");
            return None;
        }
    };
    let size = |p: &std::path::Path| std::fs::metadata(p).map_or(0, |m| m.len());
    let lahiri: &'static astronomy::DrikSky = Box::leak(Box::new(astronomy::DrikSky::new(sky)));
    let modes = Ayanamsha::ALL.map(|mode| {
        astronomy::System::Drik(if mode == Ayanamsha::Lahiri {
            lahiri
        } else {
            Box::leak(Box::new(lahiri.in_mode(mode)))
        })
    });
    let files = DrikFiles {
        kernel_bytes: size(&kernel_path),
        system: modes[Ayanamsha::Lahiri.index()],
        modes,
    };
    tracing::info!(
        kernel_bytes = files.kernel_bytes,
        "own ephemeris loaded: siddhanta=drik is on"
    );
    Some(files)
}

/// A Chebyshev file named by the environment variable `var`, or `None` (logged) when unset or unreadable.
fn load_cheb(var: &str) -> Option<std::sync::Arc<siddhanta_table::cheb::ChebTable>> {
    let path = std::path::PathBuf::from(std::env::var_os(var)?);
    match siddhanta_table::cheb::open(&path) {
        Ok(table) => Some(std::sync::Arc::new(table)),
        Err(e) => {
            tracing::error!(error = %e, var, "chebyshev file not loaded: its batch endpoint stays off");
            None
        }
    }
}

impl AppState {
    /// Our own ephemeris (`PATRO_RS_EPHDATA`); `None` keeps `siddhanta=drik` answering 501.
    #[must_use]
    pub fn drik(&self) -> Option<DrikFiles> {
        load_drik()
    }

    /// State for one running server.
    #[must_use]
    pub fn new(config: AppConfig) -> Self {
        let cities = Cities::new(config.cities_db());
        let documents = documents_service(&config.data_dir);
        Self {
            config: Arc::new(config),
            cities,
            documents,
            weather: crate::weather::WeatherService::from_env(),
            news: crate::news::NewsService::new(),
            nepse: crate::nepse::NepseService::new(),
            card: crate::card::CardPush::new(),
            fixed_now: None,
            accounts: None,
            vastu: Arc::new(Retry::new()),
            surya_cheb: load_cheb("PATRO_RS_SURYA_CHEB"),
            drik_cheb: load_cheb("PATRO_RS_DRIK_CHEB"),
        }
    }

    /// The same state with the account layer mounted.
    #[must_use]
    pub fn with_accounts(mut self, accounts: accounts::Accounts) -> Self {
        self.accounts = Some(accounts);
        self
    }

    /// The same state with "now" pinned (for goldens of routes that read the clock).
    #[must_use]
    pub const fn with_fixed_now(mut self, now: timescale::UtcInstant) -> Self {
        self.fixed_now = Some(now);
        self
    }

    /// The Vastu zone uses, room index and room sizes.
    ///
    /// # Errors
    ///
    /// The data files are missing or malformed.
    pub fn vastu(&self) -> Result<Arc<vastu::Rules>, String> {
        self.vastu
            .get_or_try_result(|| {
                vastu::Rules::load(&self.config.data_dir)
                    .map(Arc::new)
                    .map_err(|e| e.to_string())
            })
            .cloned()
    }

    /// The current moment: the pinned one in tests, the system clock otherwise.
    ///
    /// # Panics
    ///
    /// Never: the Unix epoch is a valid instant.
    #[must_use]
    pub fn now(&self) -> timescale::UtcInstant {
        self.fixed_now.unwrap_or_else(|| {
            let micros = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map_or(0, |d| i64::try_from(d.as_micros()).unwrap_or(0));
            timescale::UtcInstant::from_utc(timescale::CivilDay::new(1970, 1, 1), 0, 0, 0, 0)
                .expect("the Unix epoch is a valid instant")
                .add_micros(micros)
        })
    }
}
