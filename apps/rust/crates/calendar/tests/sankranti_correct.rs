//! Sankranti on its own terms: the Sun is in the new rashi at the entry and in the
//! old one a moment before.

use calendar::{find_sankranti_after_jd, sun_rashi_at_jd};

#[test]
fn the_sun_changes_rashi_exactly_at_the_entry() {
    for k in 0..400_u32 {
        let jd = 2_300_000.0 + f64::from(k) * 211.7;
        let target = (sun_rashi_at_jd(SS, jd) + 1) % 12;
        let entry =
            find_sankranti_after_jd(SS, target, jd, 40).expect("the next entry is within 40 days");
        assert!(entry > jd, "the entry is ahead of {jd}");
        assert_eq!(
            sun_rashi_at_jd(SS, entry + 2e-8),
            target,
            "in {target} just after {entry}"
        );
        assert_eq!(
            sun_rashi_at_jd(SS, entry - 2e-8),
            (target + 11) % 12,
            "in the old rashi just before"
        );
    }
}

#[test]
fn an_entry_far_beyond_the_reach_is_not_found() {
    let jd = 2_460_000.0;
    let target = (sun_rashi_at_jd(SS, jd) + 6) % 12;
    assert!(
        find_sankranti_after_jd(SS, target, jd, 10).is_none(),
        "six rashis ahead is out of a 10-day reach"
    );
}

/// The Sun's longitude moves on every quarter second, at its own speed, in every era: no
/// step function (an f64 day count from creation once held the time of day only to 10.5 s).
#[test]
fn the_sun_moves_smoothly_below_one_second() {
    use astronomy::surya_siddhanta::{Body, true_position};
    let quarter = 0.25 / 86_400.0;
    for start in [
        600_000.0,
        1_500_000.0,
        2_430_859.221,
        2_460_000.3,
        2_800_000.7,
    ] {
        let lon = |k: u32| true_position(Body::Sun, start + f64::from(k) * quarter).0;
        let expected = (lon(240) - lon(0)) / 240.0;
        assert!(expected > 0.0, "the Sun moves forward at {start}");
        for k in 0..240 {
            let step = lon(k + 1) - lon(k);
            assert!(
                (step - expected).abs() < 0.2 * expected,
                "at {start} + {k}/4 s the Sun moved {step}° in a quarter second, expected {expected}°"
            );
        }
    }
}

/// The entry found does not depend on where the search starts.
#[test]
fn the_entry_instant_is_stable() {
    for k in 0..60_u32 {
        let jd = 2_430_000.0 + f64::from(k) * 487.3;
        let target = (sun_rashi_at_jd(SS, jd) + 1) % 12;
        let near = find_sankranti_after_jd(SS, target, jd, 40).expect("entry");
        let far = find_sankranti_after_jd(SS, target, near - 25.0, 40).expect("entry");
        let close = find_sankranti_after_jd(SS, target, near - 0.01, 40).expect("entry");
        for other in [far, close] {
            assert!(
                (other - near).abs() * 86_400.0 < 0.1,
                "entry {near} found again at {other}"
            );
        }
    }
}

const SS: astronomy::System = astronomy::System::SuryaSiddhanta;
