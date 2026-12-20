//! The engine primitives every panchanga builder calls, answered by the Surya Siddhanta.
//!
//! A port of the parts of `EngineBase` / `SuryaSiddhantaEngine` (`engine.py`,
//! `surya_siddhanta_engine.py`) and `SunService` (`sun.py`) that the angas, their
//! boundaries, sankrantis and the month grid use. Longitudes are sidereal in the
//! text's own frame; the engine wraps them once more into [0, 360) as Python does.

use crate::angles::wrap360;
use timescale::{CivilDay, Moment, UtcInstant, Zone};

use crate::{
    System,
    position::Ephemeris,
    surya_siddhanta::{Body, Crossing},
};

/// Sidereal longitude (degrees, [0, 360)) of a body, as `EngineBase._calc` returns it.
#[must_use]
pub fn longitude(system: System, body: Body, jd_ut: f64) -> f64 {
    wrap360(system.true_position(body, jd_ut).0)
}

/// Sidereal longitude of the Sun.
#[must_use]
pub fn sun_longitude(system: System, jd_ut: f64) -> f64 {
    longitude(system, Body::Sun, jd_ut)
}

/// Sidereal longitude of the Moon.
#[must_use]
pub fn moon_longitude(system: System, jd_ut: f64) -> f64 {
    longitude(system, Body::Moon, jd_ut)
}

/// (Sun, Moon) sidereal longitudes at one instant.
///
/// Routed through [`Ephemeris::pos`], so drik shares one Earth state, one
/// rotation and one ayanamsha for the pair instead of evaluating the Sun and
/// the Moon separately. The Surya Siddhanta pair is the same two longitudes
/// it computes individually, so the values are unchanged for both systems.
#[must_use]
pub fn sun_moon_longitudes(system: System, jd_ut: f64) -> (f64, f64) {
    let pos = system.pos(jd_ut);
    (pos.sun, pos.moon)
}

/// The Moon's phase angle and lit fraction, from the text's own Sun and Moon
/// (`SuryaSiddhantaEngine.phenomena`): phase angle = 180° − elongation, lit part
/// (1 − cos e) / 2.
#[must_use]
pub fn moon_phase_angle_and_fraction(system: System, jd_ut: f64) -> (f64, f64) {
    let pos = system.pos(jd_ut);
    moon_phase_angle_and_fraction_from(pos.sun, pos.moon)
}

/// The Moon's phase angle and lit fraction from an already-computed
/// (Sun, Moon) longitude pair, so callers holding the pair do not evaluate
/// the Sun and the Moon a second time.
#[must_use]
pub fn moon_phase_angle_and_fraction_from(sun: f64, moon: f64) -> (f64, f64) {
    let d = wrap360(moon - sun);
    let elongation = (if d > 180.0 { d - 360.0 } else { d }).abs();
    (
        180.0 - elongation,
        (1.0 - elongation.to_radians().cos()) / 2.0,
    )
}

/// Where an observer stands: latitude and longitude in degrees, and their time zone.
#[derive(Debug, Clone)]
pub struct Observer {
    /// The siddhanta that answers for this observer.
    pub system: System,
    /// Degrees north.
    pub latitude: f64,
    /// Degrees east.
    pub longitude: f64,
    /// Civil time zone, which decides where a local day starts.
    pub zone: Zone,
}

/// Julian Day of local midnight starting `day` for this observer.
///
/// A `datetime`-range day goes through a UTC `datetime` and `julian_day`, as the
/// Python `rise(date, …)` path does; any other day subtracts the offset from the
/// day's Julian Day, as `rise_civil` does. The two can differ in the last bit,
/// and the Python server takes the first for every CE day.
fn local_midnight_jd(day: CivilDay, zone: &Zone) -> f64 {
    let offset = zone.midnight_offset_seconds(day);
    match UtcInstant::from_utc(day, 0, 0, 0, 0) {
        Some(midnight) if day.is_datetime_range() => {
            midnight.add_micros(-i64::from(offset) * 1_000_000).to_jd()
        }
        _ => day.to_jd_ut() - f64::from(offset) / 86400.0,
    }
}

/// The latitude a polar location's panchanga day is reckoned at: the nearest at which the Sun rises
/// and sets every day of the year (refraction keeps it up all day from ~65.7°).
pub const POLAR_DAY_LATITUDE: f64 = 65.0;

/// The Sun's rise or set that begins and ends a panchanga day. Beyond the polar circles, on a day the
/// Sun does not cross, the day is reckoned at the same longitude and clock at ±[`POLAR_DAY_LATITUDE`]:
/// a calendar day must still begin, and the classical texts give no rule for such days (Surya
/// Siddhanta 12 only describes the six-month day at Meru). Shown sunrise/sunset there are that
/// latitude's, not the place's.
#[must_use]
pub fn day_rise_set(day: CivilDay, observer: &Observer, crossing: Crossing) -> Option<Moment> {
    rise_set_on_day(Body::Sun, day, observer, crossing).or_else(|| {
        // A day the clock skipped (Samoa, 30 December 2011) had no sunrise of its own: the next one
        // the Sun made is the following day's, which is what a day ending "at tomorrow's sunrise" needs.
        if !observer.zone.has_day(day) {
            return day_rise_set(day.add_days(1), observer, crossing);
        }
        if observer.latitude.abs() <= POLAR_DAY_LATITUDE {
            return None;
        }
        let reckoned = Observer {
            latitude: POLAR_DAY_LATITUDE.copysign(observer.latitude),
            ..observer.clone()
        };
        rise_set_on_day(Body::Sun, day, &reckoned, crossing)
    })
}

/// Whether coordinates fall in Nepal's bounding box (`timescale.is_nepal_observer`).
#[must_use]
pub fn is_nepal_observer(latitude: f64, longitude: f64) -> bool {
    (26.35..=30.45).contains(&latitude) && (80.05..=88.20).contains(&longitude)
}

/// The Sun's rise or set on civil day `day` on the observer's own clock, or `None` when
/// it does not cross that day (polar night or day); for the Moon, its first crossing after
/// that midnight. Python took the Sun's first crossing however far off, so a polar day got
/// the next day's sunrise; it also forced Nepal's midnight on any point in Nepal's box whatever
/// zone the caller named, where the zone is already resolved (Nepal's for a point in
/// Nepal) and an Indian town inside the box keeps its own midnight.
///
/// The Sun's set is the one after that day's sunrise: in summer past ~64° (Reykjavik,
/// Fairbanks) the civil day's first set is the evening before's, and the day's own
/// sunset falls after the clock's midnight.
///
/// Returned as the Python engine returns it: a `datetime` truncated to the whole
/// second for CE days, the bare Julian Day before 1582-10-15.
#[must_use]
pub fn rise_set_on_day(
    body: Body,
    day: CivilDay,
    observer: &Observer,
    crossing: Crossing,
) -> Option<Moment> {
    let jd_start = local_midnight_jd(day, &observer.zone);
    let jd_end = local_midnight_jd(day.add_days(1), &observer.zone);
    let next = |body, from, crossing| {
        observer.system.next_rise_or_set(
            body,
            from,
            observer.latitude,
            observer.longitude,
            crossing,
        )
    };
    let jd = next(body, jd_start, crossing)?;
    if body != Body::Sun {
        // The Moon keeps the first crossing after midnight: the asta periods read a moonless
        // day's next moonrise as its own.
        return Some(Moment::from_jd(jd));
    }
    if crossing == Crossing::Set
        && let Some(rise) = next(Body::Sun, jd_start, Crossing::Rise).filter(|r| *r < jd_end)
        && jd < rise
    {
        return next(Body::Sun, rise, Crossing::Set).map(Moment::from_jd);
    }
    (jd < jd_end).then(|| Moment::from_jd(jd))
}

/// The first rise or set of `body` at or after an instant (the panchanga day boundary).
#[must_use]
pub fn rise_set_after(
    body: Body,
    after: Moment,
    observer: &Observer,
    crossing: Crossing,
) -> Option<Moment> {
    observer
        .system
        .next_rise_or_set(
            body,
            after.to_jd(),
            observer.latitude,
            observer.longitude,
            crossing,
        )
        .map(Moment::from_jd)
}

/// Sunrise on the civil day holding `jd_ut` (`SunService.sunrise`).
#[must_use]
pub fn sunrise(jd_ut: f64, observer: &Observer) -> Option<Moment> {
    rise_set_on_day(
        Body::Sun,
        CivilDay::from_jd_ut(jd_ut),
        observer,
        Crossing::Rise,
    )
}

/// Sunset on the civil day holding `jd_ut` (`SunService.sunset`).
#[must_use]
pub fn sunset(jd_ut: f64, observer: &Observer) -> Option<Moment> {
    rise_set_on_day(
        Body::Sun,
        CivilDay::from_jd_ut(jd_ut),
        observer,
        Crossing::Set,
    )
}

#[cfg(test)]
mod polar_tests {
    use super::{Observer, POLAR_DAY_LATITUDE, day_rise_set, rise_set_on_day};
    use crate::{
        System,
        surya_siddhanta::{Body, Crossing},
    };
    use timescale::{CivilDay, Zone};

    fn at(latitude: f64, longitude: f64, zone: &str) -> Observer {
        Observer {
            system: System::SuryaSiddhanta,
            latitude,
            longitude,
            zone: Zone::get(zone).expect("zone"),
        }
    }

    #[test]
    fn a_polar_day_is_reckoned_at_the_nearest_latitude_with_a_sunrise() {
        let svalbard = at(78.22, 15.65, "Arctic/Longyearbyen");
        let reckoned = at(POLAR_DAY_LATITUDE, 15.65, "Arctic/Longyearbyen");
        for day in [CivilDay::new(2026, 6, 15), CivilDay::new(2026, 12, 30)] {
            assert!(rise_set_on_day(Body::Sun, day, &svalbard, Crossing::Rise).is_none());
            for crossing in [Crossing::Rise, Crossing::Set] {
                let polar = day_rise_set(day, &svalbard, crossing).expect("a day boundary");
                let at_65 = rise_set_on_day(Body::Sun, day, &reckoned, crossing).expect("65°");
                assert!((polar.to_jd() - at_65.to_jd()).abs() < 1e-9);
            }
        }
        // Where the Sun does cross, nothing changes; below the polar latitude a miss stays a miss.
        let day = CivilDay::new(2026, 3, 20);
        assert_eq!(
            day_rise_set(day, &svalbard, Crossing::Rise).map(timescale::Moment::to_jd),
            rise_set_on_day(Body::Sun, day, &svalbard, Crossing::Rise)
                .map(timescale::Moment::to_jd)
        );
    }

    #[test]
    fn a_polar_night_has_no_sunrise_and_lends_none_from_tomorrow() {
        let tromso = at(69.65, 18.96, "Europe/Oslo");
        let midwinter = CivilDay::new(2026, 12, 21);
        assert!(rise_set_on_day(Body::Sun, midwinter, &tromso, Crossing::Rise).is_none());
        assert!(rise_set_on_day(Body::Sun, midwinter, &tromso, Crossing::Set).is_none());
        // The first sunrise after the polar night is on its own day.
        let day = CivilDay::new(2027, 1, 30);
        let rise = rise_set_on_day(Body::Sun, day, &tromso, Crossing::Rise).expect("sunrise");
        let next =
            rise_set_on_day(Body::Sun, day.add_days(1), &tromso, Crossing::Rise).expect("next");
        assert!(
            next.to_jd() - rise.to_jd() > 0.9,
            "tomorrow's sunrise is not today's"
        );
    }

    #[test]
    fn a_summer_sunset_past_midnight_closes_its_own_day() {
        let reykjavik = at(64.15, -21.94, "Atlantic/Reykjavik");
        let day = CivilDay::new(2026, 6, 21);
        let rise = rise_set_on_day(Body::Sun, day, &reykjavik, Crossing::Rise).expect("sunrise");
        let set = rise_set_on_day(Body::Sun, day, &reykjavik, Crossing::Set).expect("sunset");
        assert!(
            set.to_jd() > rise.to_jd(),
            "the sunset comes after the sunrise"
        );
        assert!(
            set.to_jd() - rise.to_jd() > 0.8,
            "a midsummer day of ~21 hours"
        );
        // Kathmandu is untouched: both on the civil day.
        let ktm = at(27.7172, 85.324, "Asia/Kathmandu");
        let r = rise_set_on_day(Body::Sun, day, &ktm, Crossing::Rise).expect("rise");
        let s = rise_set_on_day(Body::Sun, day, &ktm, Crossing::Set).expect("set");
        assert!(s.to_jd() - r.to_jd() > 0.55 && s.to_jd() - r.to_jd() < 0.62);
    }
}
