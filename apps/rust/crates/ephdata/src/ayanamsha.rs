//! Every Drik ayanamsha the apps offer, as the client computes them
//! (`packages/domain/src/astronomy/ayanamsha-modes.ts`), so a request the device could not
//! answer gets the same numbers from the server.
//!
//! Lahiri, KP and Raman are fixed points among the stars carried by IAU 2006 precession;
//! True Chitra and True Pushya follow a star (Spica at 180°, δ Cancri at 106°). Lahiri is
//! [`Sky::ayanamsha`](crate::sky::Sky::ayanamsha) itself; the others are offsets from it.

use crate::{
    deltat::J2000,
    frames::{self, Mat3},
};

/// A Drik ayanamsha.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default)]
pub enum Ayanamsha {
    /// Chitrapaksha as the Indian Calendar Reform Committee fixed it (the Nepal Panchang's).
    #[default]
    Lahiri,
    /// Krishnamurti Paddhati.
    Kp,
    /// B. V. Raman's.
    Raman,
    /// Spica held at 180°.
    TrueCitra,
    /// δ Cancri held at 106°.
    TruePushya,
}

impl Ayanamsha {
    /// Every mode, in [`Self::index`] order.
    pub const ALL: [Self; 5] = [
        Self::Lahiri,
        Self::Kp,
        Self::Raman,
        Self::TrueCitra,
        Self::TruePushya,
    ];

    /// The query value and payload key (`ayanamsha=kp`).
    #[must_use]
    pub const fn name(self) -> &'static str {
        match self {
            Self::Lahiri => "lahiri",
            Self::Kp => "kp",
            Self::Raman => "raman",
            Self::TrueCitra => "true_citra",
            Self::TruePushya => "true_pushya",
        }
    }

    /// The display name a panchanga payload carries (`"Lahiri"`).
    #[must_use]
    pub const fn title(self) -> &'static str {
        match self {
            Self::Lahiri => "Lahiri",
            Self::Kp => "KP",
            Self::Raman => "Raman",
            Self::TrueCitra => "True Chitra",
            Self::TruePushya => "True Pushya",
        }
    }

    /// Position in [`Self::ALL`].
    #[must_use]
    pub const fn index(self) -> usize {
        self as usize
    }

    /// A query value: a name, any case, `-` for `_`; `nepal` (the apps' Nepal Panchang) is Lahiri.
    #[must_use]
    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().replace('-', "_").as_str() {
            "" | "lahiri" | "nepal" => Some(Self::Lahiri),
            "kp" => Some(Self::Kp),
            "raman" => Some(Self::Raman),
            "true_citra" | "true_chitra" => Some(Self::TrueCitra),
            "true_pushya" => Some(Self::TruePushya),
            _ => None,
        }
    }

    /// Degrees to add to the Lahiri ayanamsha for this mode at `jd_tt` (0 for Lahiri).
    #[must_use]
    pub fn offset_from_lahiri(self, jd_tt: f64) -> f64 {
        if self == Self::Lahiri {
            return 0.0;
        }
        let t = (jd_tt - J2000) / 36_525.0;
        let m = frames::ecliptic_of_date(t);
        // What makes each mode agree with the Swiss Ephemeris, arcseconds a + b·T (the client's SWISS_ALIGN).
        let (a, b) = match self {
            Self::Lahiri => (0.0, 0.0),
            Self::Kp => (-0.956, 0.003),
            Self::Raman => (-0.956, 0.0028),
            Self::TrueCitra => (-4.7859, -0.23),
            Self::TruePushya => (18.3107, -0.113),
        };
        let diff = self.raw(jd_tt, &m) - Self::Lahiri.raw(jd_tt, &m);
        (diff + 180.0).rem_euclid(360.0) - 180.0 + (b * t + a) / 3600.0
    }

    fn raw(self, jd_tt: f64, m: &Mat3) -> f64 {
        let longitude = |v: [f64; 3]| v[1].atan2(v[0]).to_degrees().rem_euclid(360.0);
        match self {
            Self::Lahiri => longitude(frames::apply(m, &zero_point(2_435_553.5, 23.245_524_743))),
            Self::Kp => longitude(frames::apply(m, &zero_point(2_415_020.0, 22.363_889))),
            Self::Raman => longitude(frames::apply(m, &zero_point(2_415_020.0, 21.014_44))),
            // Hipparcos, ICRS J2000: RA and Dec in degrees, proper motion μα* and μδ in mas/yr.
            Self::TrueCitra => {
                let spica = star_at(201.298_247_37, -11.161_319_47, -42.35, -30.67, jd_tt);
                longitude(frames::apply(m, &spica)) - 180.0
            }
            Self::TruePushya => {
                let delta_cancri = star_at(131.171_246_71, 18.154_306_50, -17.67, -229.26, jd_tt);
                longitude(frames::apply(m, &delta_cancri)) - 106.0
            }
        }
    }
}

/// The ICRS direction of the point at tropical longitude `degrees` on the ecliptic of `epoch_jd_tt`.
fn zero_point(epoch_jd_tt: f64, degrees: f64) -> [f64; 3] {
    let m = frames::ecliptic_of_date((epoch_jd_tt - J2000) / 36_525.0);
    let a = degrees.to_radians();
    frames::apply_transpose(&m, &[a.cos(), a.sin(), 0.0])
}

/// A star's ICRS direction at `jd_tt`, moved by its proper motion (mas/yr).
fn star_at(ra_deg: f64, dec_deg: f64, pm_ra: f64, pm_dec: f64, jd_tt: f64) -> [f64; 3] {
    let years = (jd_tt - J2000) / 365.25;
    let dec = (dec_deg + pm_dec * years / 3.6e6).to_radians();
    let ra = (ra_deg + pm_ra * years / 3.6e6 / dec_deg.to_radians().cos()).to_radians();
    [dec.cos() * ra.cos(), dec.cos() * ra.sin(), dec.sin()]
}

#[cfg(test)]
mod tests {
    use super::Ayanamsha;

    #[test]
    fn offsets_match_the_client() {
        // `ayanamshaFor(mode, jd) - ayanamshaFor("lahiri", jd)` from ayanamsha-modes.ts. The client
        // takes TT from its own ΔT; at J2000 and 2026 that moves these by far less than the tolerance.
        let cases = [
            (
                2_451_545.0,
                [
                    -0.096_852_342,
                    -1.446_301_322,
                    -0.017_026_090,
                    -1.129_977_364,
                ],
            ),
            (
                2_461_028.5,
                [
                    -0.096_852_307,
                    -1.446_301_290,
                    -0.017_350_614,
                    -1.129_672_187,
                ],
            ),
        ];
        for (jd_ut, want) in cases {
            let jd_tt = crate::deltat::ut_to_tt(jd_ut);
            for (mode, w) in Ayanamsha::ALL[1..].iter().zip(want) {
                let got = mode.offset_from_lahiri(jd_tt);
                assert!((got - w).abs() < 2e-6, "{mode:?} at {jd_ut}: {got} vs {w}");
            }
            assert!(Ayanamsha::Lahiri.offset_from_lahiri(jd_tt).abs() < f64::EPSILON);
        }
    }

    #[test]
    fn parse_takes_the_names_the_apps_send() {
        for mode in Ayanamsha::ALL {
            assert_eq!(Ayanamsha::parse(mode.name()), Some(mode));
            assert_eq!(mode, Ayanamsha::ALL[mode.index()]);
        }
        assert_eq!(Ayanamsha::parse(" Nepal "), Some(Ayanamsha::Lahiri));
        assert_eq!(Ayanamsha::parse("true-chitra"), Some(Ayanamsha::TrueCitra));
        assert_eq!(Ayanamsha::parse("fagan"), None);
    }
}
