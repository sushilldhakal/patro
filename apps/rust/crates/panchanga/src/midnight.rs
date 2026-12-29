//! The moving angas of a civil day re-read at local midnight
//! (`build_panchanga_civil_day` in `services/panchanga/panchanga_at_time.py`).
//!
//! Midnight is both the reference moment and the ghati origin, and the day-window
//! spans run midnight → next midnight. Python hands the builders zone-aware local
//! bounds, so every instant here prints on the observer's clock
//! ([`ZonedInstant`]).

use astronomy::engine::{moon_longitude, sun_longitude};
use serde_json::Value;
use timescale::{CivilDay, PyInstant, ZonedInstant};

use crate::{
    angas::tithi,
    blocks_bala::{chandrabala_table, chandrabalam, tarabala_table, tarabalam},
    blocks_lagna::{
        lagna, lagna_rows_value, lagna_spans_with_pushkara, panchaka_rahita, udaya_lagna,
    },
    daily::{
        DailyError, Location, chandra_rashi_spans, karana_block, nakshatra_block,
        nakshatra_pada_spans, paksha_block, rashi_payload, tithi_block, yoga_block,
    },
};

/// The blocks `build_panchanga_civil_day` overlays onto the daily detail, in its
/// `detail.update` order.
#[derive(Debug, Clone, PartialEq)]
pub struct MidnightOverlay {
    /// `(key, value)` pairs in Python's overlay order.
    pub detail: Vec<(&'static str, Value)>,
}

impl MidnightOverlay {
    /// One overlay block by key.
    #[must_use]
    pub fn get(&self, key: &str) -> &Value {
        self.detail
            .iter()
            .find(|(k, _)| *k == key)
            .map_or(&Value::Null, |(_, v)| v)
    }
}

/// The midnight overlay of a civil day. `lunar` is the day's `lunar_month` block
/// and `vaara` its weekday number (from the sunrise state).
///
/// # Errors
///
/// [`DailyError::BeforeGregorian`] when local midnight cannot be placed.
pub fn midnight_overlay(
    day: CivilDay,
    location: &Location,
    lunar: &Value,
    vaara: u32,
) -> Result<MidnightOverlay, DailyError> {
    let zone = &location.zone;
    let system = location.system;
    let midnight =
        ZonedInstant::local_midnight(day, zone).ok_or(DailyError::BeforeGregorian(day))?;
    // The next civil midnight, not 24 hours on (Python): a DST day is 23 or 25 hours long.
    let next_midnight = ZonedInstant::local_midnight(day.add_days(1), zone)
        .unwrap_or_else(|| midnight.add_hours(24));
    let jd = midnight.to_jd();

    let tithi_info = tithi(system, jd);
    let tithi = tithi_block(system, midnight, midnight, zone, &tithi_info);
    let nakshatra = nakshatra_block(system, midnight, midnight, zone);
    let yoga = yoga_block(system, midnight, midnight, zone);
    let karana = karana_block(system, midnight, midnight, zone);
    let paksha = paksha_block(lunar, tithi_info.paksha);
    let chandra_rashi = rashi_payload(moon_longitude(system, jd));
    let surya_rashi = rashi_payload(sun_longitude(system, jd));
    let lagna_now = lagna(system, jd, location.lat, location.lon);

    let spans = lagna_spans_with_pushkara(
        system,
        midnight,
        next_midnight,
        location.lat,
        location.lon,
        zone,
    );
    let rashi_spans = chandra_rashi_spans(system, midnight, next_midnight, zone);
    let pada_spans = nakshatra_pada_spans(system, midnight, next_midnight, zone);

    let tara = tarabalam(midnight, &nakshatra, zone);
    let chandra = chandrabalam(midnight, &rashi_spans, zone);
    let tara_table = tarabala_table(&nakshatra);
    let chandra_table = chandrabala_table(&chandra_rashi);
    let panchaka = panchaka_rahita(system, midnight, &spans, vaara, zone);
    let udaya = crate::payload::to_value(&udaya_lagna(&spans));
    let lagna_spans = lagna_rows_value(&spans);

    Ok(MidnightOverlay {
        detail: vec![
            ("tithi", tithi),
            ("nakshatra", nakshatra),
            ("yoga", yoga),
            ("karana", karana),
            ("paksha", paksha),
            ("chandra_rashi", chandra_rashi),
            ("surya_rashi", surya_rashi),
            ("chandra_rashi_spans", rashi_spans),
            ("nakshatra_pada_spans", pada_spans),
            ("lagna", lagna_now),
            ("lagna_spans", lagna_spans),
            ("udaya_lagna", udaya),
            ("tarabalam", tara),
            ("chandrabalam", chandra),
            ("tarabala_table", tara_table),
            ("chandrabala_table", chandra_table),
            ("panchaka_rahita", panchaka),
        ],
    })
}
