// The Drik frame: how Drik positions become sidereal time, obliquity and the horizon for the
// derivations in `siddhanta-offline` (lagna, sunrise). The positions themselves come from the Sky.
import {
  wrap360,
  type PositionFrame,
} from "./siddhanta-offline";

const J2000 = 2451545.0;

/**
 * The Drik frame, from the server's own functions
 * (`DrikSky::greenwich_sidereal_degrees`, `mean_obliquity` in
 * `crates/ephdata/src/frames.rs`): the IAU 2006 mean obliquity of date,
 * the rigorous Greenwich sidereal time (Earth Rotation Angle plus the
 * equation of the equinoxes), and the −0.833° upper-limb horizon. The
 * obliquity and sidereal time take TT; the client has no ΔT, so UT is
 * used instead — the error is under a thousandth of an arcsecond in the
 * sidereal time, far below what the lagna can show.
 */
export const drikFrame: PositionFrame = {
  obliquityAt(jdUt: number): number {
    const t = (jdUt - J2000) / 36525;
    // Horner over t, arcseconds, IAU 2006.
    const arcsec =
      84381.406 +
      t *
        (-46.836769 +
          t *
            (-0.0001831 +
              t * (0.0020034 + t * (-0.000000576 + t * -0.0000000434))));
    return arcsec / 3600;
  },
  localSiderealDegrees(jdUt: number, longitude: number): number {
    const du = jdUt - J2000;
    const frac = (x: number) => x - Math.floor(x);
    const era = 360 * frac(0.779057273264 + 1.0027378119113546 * du);
    const t = du / 36525;
    const arcsec =
      0.014506 +
      t *
        (4612.156534 +
          t *
            (1.3915817 +
              t * (-0.00000044 + t * (-0.000029956 + t * -0.0000000368))));
    return wrap360(era + arcsec / 3600 + longitude);
  },
  horizonDegrees: -0.833,
};
