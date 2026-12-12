// Drik eclipses, made on the device by the server's rules (`astronomy::drik_eclipse` in apps/rust), from
// our own Drik series (Sun and Moon of date, the Moon's latitude and distance) instead of the server's
// ephemeris; good to a minute or two. The candidate syzygies and the worldwide solar type come from
// the eclipse theory in Meeus, Astronomical Algorithms, chapter 54.
//   - Lunar: the Moon's distance from the anti-Sun against the umbra and penumbra (Danjon's rule);
//     visible when the Moon is up at some moment of the eclipse.
//   - Solar, local: the topocentric discs overlap; visible when the Sun's upper limb is up at some
//     moment between the contacts, which are printed only then.
import { deltaTSeconds, drikAnalyticSource, drikLatitudeAt, DRIK_ANALYTIC_SPAN } from "./drik-analytic";
import { utcOffsetMinutes } from "./lunar-month";
import { isoLocal } from "./sky-month";
import { wrap360 } from "./siddhanta-offline";
import type { EclipseEvent, EclipseType } from "./surya-eclipse";

const RAD = Math.PI / 180;
const SYNODIC_DAYS = 29.530588861;
const EARTH_RADII_PER_AU = 23_454.8;
const MOON_RADIUS = 0.272_507_6; // Earth radii
const SUN_RADIUS = 109.12; // Earth radii
const DANJON = 1 + 1 / 85;
const WINDOW = 0.3;
const VISIBILITY_STEP = 5 / 1440;
const asinDeg = (x: number) => Math.asin(x) / RAD;

/** Whether `up` holds at some moment of `[a, b]`, sampled every five minutes. */
function ever(up: (t: number) => boolean, a: number, b: number): boolean {
  for (let t = a; t < b; t += VISIBILITY_STEP) if (up(t)) return true;
  return up(b);
}

const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);

interface Syzygy {
  jde: number;
  gamma: number;
  u: number;
  mp: number;
}

/** Meeus 54: the syzygy of lunation `k` (integer new moon, +0.5 full moon), or null when it cannot eclipse. */
function syzygy(k: number, filter = true): Syzygy | null {
  const t = k / 1236.85;
  const t2 = t * t;
  const full = k % 1 !== 0;
  let jde = 2_451_550.097_66 + 29.530_588_861 * k + 0.000_154_37 * t2 - 0.000_000_15 * t2 * t + 0.000_000_000_73 * t2 * t2;
  const m = 2.5534 + 29.105_356_7 * k - 0.000_001_4 * t2 - 0.000_000_11 * t2 * t;
  const mp = 201.5643 + 385.816_935_28 * k + 0.010_758_2 * t2 + 0.000_012_38 * t2 * t - 0.000_000_058 * t2 * t2;
  const f = 160.7108 + 390.670_502_84 * k - 0.001_611_8 * t2 - 0.000_002_27 * t2 * t + 0.000_000_011 * t2 * t2;
  const om = 124.7746 - 1.563_755_88 * k + 0.002_067_2 * t2 + 0.000_002_15 * t2 * t;
  if (filter && Math.abs(sin(f)) > 0.36) return null;
  const e = 1 - 0.002_516 * t - 0.000_007_4 * t2;
  const f1 = f - 0.026_65 * sin(om);
  const a1 = 299.77 + 0.107_408 * k - 0.009_173 * t2;
  jde +=
    (full ? -0.4065 : -0.4075) * sin(mp) + (full ? 0.1727 : 0.1721) * e * sin(m) + 0.0161 * sin(2 * mp) - 0.0097 * sin(2 * f1) +
    0.0073 * e * sin(mp - m) - 0.005 * e * sin(mp + m) - 0.0023 * sin(mp - 2 * f1) + 0.0021 * e * sin(2 * m) + 0.0012 * sin(mp + 2 * f1) +
    0.0006 * e * sin(2 * mp + m) - 0.0004 * sin(3 * mp) - 0.0003 * e * sin(m + 2 * f1) + 0.0003 * sin(a1) - 0.0002 * e * sin(m - 2 * f1) -
    0.0002 * e * sin(2 * mp - m) - 0.0002 * sin(om);
  const p = 0.207 * e * sin(m) + 0.0024 * e * sin(2 * m) - 0.0392 * sin(mp) + 0.0116 * sin(2 * mp) - 0.0073 * e * sin(mp + m) + 0.0067 * e * sin(mp - m) + 0.0118 * sin(2 * f1);
  const q = 5.2207 - 0.0048 * e * cos(m) + 0.002 * e * cos(2 * m) - 0.3299 * cos(mp) - 0.006 * e * cos(mp + m) + 0.0041 * e * cos(mp - m);
  const gamma = (p * cos(f1) + q * sin(f1)) * (1 - 0.0048 * Math.abs(cos(f1)));
  const u = 0.0059 + 0.0046 * e * cos(m) - 0.0182 * cos(mp) + 0.0004 * cos(2 * mp) - 0.0005 * cos(m + mp);
  return { jde, gamma, u, mp };
}

const toUt = (jde: number) => jde - deltaTSeconds(2000 + (jde - 2_451_545) / 365.25) / 86_400;

/** The Moon's distance, Earth radii (the main terms of Meeus table 47.A). */
function moonDistance(jdUt: number): number {
  const t = (jdUt - 2_451_545) / 36_525;
  const d = 297.850_192_1 + 445_267.111_403_4 * t;
  const m = 357.529_109_2 + 35_999.050_290_9 * t;
  const mp = 134.963_396_4 + 477_198.867_505_5 * t;
  const f = 93.272_095 + 483_202.017_523_3 * t;
  const km =
    385_000.56 +
    (-20_905_355 * cos(mp) - 3_699_111 * cos(2 * d - mp) - 2_955_968 * cos(2 * d) - 569_925 * cos(2 * mp) + 48_888 * cos(m) - 3_149 * cos(2 * f) +
      246_158 * cos(2 * d - 2 * mp) - 152_138 * cos(2 * d - m - mp) - 170_733 * cos(2 * d + mp) - 204_586 * cos(2 * d - m) - 129_620 * cos(m - mp) +
      108_743 * cos(d) + 104_755 * cos(m + mp) + 10_321 * cos(2 * d - 2 * f)) /
      1000;
  return km / 6378.14;
}

/** Sun–Earth distance, Earth radii. */
function sunDistance(jdUt: number): number {
  const m = 357.529 + 0.985_600_28 * (jdUt - 2_451_545);
  return (1.000_14 - 0.016_71 * cos(m) - 0.000_14 * cos(2 * m)) * EARTH_RADII_PER_AU;
}

type Vec = [number, number, number];

/** Geocentric equatorial position (Earth radii) of the Sun or the Moon, of date, and the local sidereal angle. */
function bodyAt(body: "sun" | "moon", jdUt: number): Vec | null {
  const pos = drikAnalyticSource.positionsAt(jdUt, 2, false);
  if (!pos) return null;
  const lam = wrap360(pos.longitude[body === "sun" ? 0 : 1]! + pos.ayanamsha);
  const beta = body === "moon" ? drikLatitudeAt("moon", jdUt) : 0;
  const r = body === "moon" ? moonDistance(jdUt) : sunDistance(jdUt);
  const eps = 23.439_291 - 0.013_004_2 * ((jdUt - 2_451_545) / 36_525);
  const x = cos(beta) * cos(lam);
  const y = cos(beta) * sin(lam);
  const z = sin(beta);
  return [r * x, r * (y * cos(eps) - z * sin(eps)), r * (y * sin(eps) + z * cos(eps))];
}

function observer(jdUt: number, lat: number, lon: number): Vec {
  const theta = wrap360(280.460_618_37 + 360.985_647_366_29 * (jdUt - 2_451_545) + lon);
  return [cos(lat) * cos(theta), cos(lat) * sin(theta), sin(lat)];
}

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
const angle = (a: Vec, b: Vec) => Math.acos(Math.min(1, Math.max(-1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (len(a) * len(b))))) / RAD;

/** Altitude, degrees, of the Sun or the Moon's centre seen from a place (topocentric). */
function altitude(body: "sun" | "moon", jdUt: number, lat: number, lon: number): number {
  const g = bodyAt(body, jdUt);
  if (!g) return -90;
  const up = observer(jdUt, lat, lon);
  return 90 - angle(sub(g, up), up);
}

/** Seen from a place: (Sun–Moon distance less the sum of their radii, degrees; negative while eclipsed). */
function solarGap(jdUt: number, lat: number, lon: number): number {
  const s = bodyAt("sun", jdUt);
  const m = bodyAt("moon", jdUt);
  if (!s || !m) return 1;
  const up = observer(jdUt, lat, lon);
  const ts = sub(s, up);
  const tm = sub(m, up);
  return angle(ts, tm) - Math.asin(SUN_RADIUS / len(ts)) / RAD - Math.asin(MOON_RADIUS / len(tm)) / RAD;
}

/** (Moon from the anti-Sun, umbra radius, penumbra radius, Moon radius), degrees, geocentric. */
function shadow(jdUt: number): [number, number, number, number] {
  const s = bodyAt("sun", jdUt);
  const m = bodyAt("moon", jdUt);
  if (!s || !m) return [180, 0, 0, 0];
  const anti: Vec = [-s[0], -s[1], -s[2]];
  const [dm, ds] = [len(m), len(s)];
  const [pm, ps] = [asinDeg(1 / dm), asinDeg(1 / ds)];
  const [ss, sm] = [asinDeg(SUN_RADIUS / ds), asinDeg(MOON_RADIUS / dm)];
  return [angle(m, anti), DANJON * pm + ps - ss + sm, DANJON * pm + ps + ss + sm, sm];
}

/** The minimum of `f` within `[a, b]` (golden section). */
function minimumOf(f: (t: number) => number, a: number, b: number): number {
  const g = (Math.sqrt(5) - 1) / 2;
  let c = b - g * (b - a);
  let d = a + g * (b - a);
  while (b - a > 1e-6) {
    if (f(c) < f(d)) b = d;
    else a = c;
    c = b - g * (b - a);
    d = a + g * (b - a);
  }
  return (a + b) / 2;
}

/** Where `f` crosses zero between `a` (one sign) and `b` (the other). */
function rootOf(f: (t: number) => number, a: number, b: number): number {
  const fa = f(a);
  for (let i = 0; i < 40; i += 1) {
    const mid = (a + b) / 2;
    if (Math.sign(f(mid)) === Math.sign(fa)) a = mid;
    else b = mid;
  }
  return (a + b) / 2;
}

function solarType(s: Syzygy): EclipseType | null {
  const g = Math.abs(s.gamma);
  if (g > 1.5433 + s.u) return null;
  if (g < 0.9972 + Math.abs(s.u)) {
    if (s.u < 0) return "total";
    // A hybrid (annular along part of the track, total along the rest) is listed as total.
    return g < 0.9972 && s.u < 0.004_64 * Math.sqrt(1 - g * g) ? "total" : "annular";
  }
  return "partial";
}

const NAMES: Record<string, [string, string]> = {
  "solar total": ["पूर्ण सूर्यग्रहण", "Total solar eclipse"],
  "solar annular": ["वलयाकार सूर्यग्रहण", "Annular solar eclipse"],
  "solar partial": ["आंशिक सूर्यग्रहण", "Partial solar eclipse"],
  "lunar total": ["पूर्ण चन्द्रग्रहण", "Total lunar eclipse"],
  "lunar partial": ["आंशिक चन्द्रग्रहण", "Partial lunar eclipse"],
  "lunar penumbral": ["उपच्छाया चन्द्रग्रहण", "Penumbral lunar eclipse"],
};

/**
 * The Drik eclipses of one kind whose middle falls in `[startJd, endJd]`, seen from a place, in the
 * shape of `suryaEclipseSpan`. Null where the Drik series does not reach or before 1582 (the server
 * prints another calendar there).
 */
export function drikEclipseSpan(
  startJd: number,
  endJd: number,
  kind: "solar" | "lunar",
  place: { latitude: number; longitude: number; timeZone: string },
): { kind: string; range_start_jd: number; range_end_jd: number; events: EclipseEvent[] } | null {
  if (startJd < 2_299_160.5 || startJd < DRIK_ANALYTIC_SPAN[0] + 30 || endJd > DRIK_ANALYTIC_SPAN[1] - 30) return null;
  const solar = kind === "solar";
  const { latitude: lat, longitude: lon } = place;
  const offset = (jd: number) => utcOffsetMinutes(place.timeZone, jd);
  const local = (jd: number | null) => (jd === null ? null : isoLocal(jd, offset(jd)));
  const events: EclipseEvent[] = [];
  const first = Math.floor((startJd - 2_451_550.1) / SYNODIC_DAYS) - 1;
  const last = Math.ceil((endJd + 1 - 2_451_550.1) / SYNODIC_DAYS) + 1;
  for (let n = first; n <= last; n += 1) {
    const s = syzygy(solar ? n : n + 0.5, solar);
    if (!s) continue;
    let type: EclipseType | "penumbral" | null;
    let penumbral: [number, number] | null = null;
    let max: number;
    let begin: number | null = null;
    let end: number | null = null;
    let visible: boolean;
    if (solar) {
      type = solarType(s);
      if (!type) continue;
      max = toUt(s.jde);
      if (max < startJd || max >= endJd + 1) continue;
      // Seen from the place: the closest approach within three hours of the geocentric middle.
      const gap = (t: number) => solarGap(t, lat, lon);
      const near = minimumOf(gap, max - 0.125, max + 0.125);
      visible = false;
      if (gap(near) < 0) {
        const b = rootOf(gap, near - 0.2, near);
        const a = rootOf(gap, near, near + 0.2);
        visible = ever((t) => altitude("sun", t, lat, lon) > -0.8333, b, a);
        // With the Sun down the whole time the geometry is through the Earth: no contacts to print.
        if (visible) [begin, end] = [b, a];
      }
    } else {
      max = minimumOf((t) => shadow(t)[0], toUt(s.jde) - WINDOW, toUt(s.jde) + WINDOW);
      if (max < startJd || max >= endJd + 1) continue;
      const [d, umbra, penumbra, sm] = shadow(max);
      if (d >= penumbra) continue;
      type = d < umbra - 2 * sm ? "total" : d < umbra ? "partial" : "penumbral";
      const contacts = (edge: 1 | 2): [number, number] => {
        const g = (t: number) => { const x = shadow(t); return x[0] - x[edge]; };
        return [rootOf(g, max - WINDOW, max), rootOf(g, max, max + WINDOW)];
      };
      const partial = type === "penumbral" ? null : contacts(1);
      penumbral = contacts(2);
      const [a, b] = partial ?? penumbral;
      visible = ever((t) => altitude("moon", t, lat, lon) > 0, a, b);
      [begin, end] = partial ?? [null, null];
    }
    const [ne, en] = NAMES[`${kind} ${type}`]!;
    const off = offset(max);
    events.push({
      kind,
      type,
      type_ne: ne,
      type_en: en,
      max_utc: isoLocal(max, 0),
      max_local: isoLocal(max, off),
      date_jd: Math.floor(max + 0.5 + off / 1440) - 0.5,
      visible,
      begin_local: local(begin),
      end_local: local(end),
      penumbral_begin_local: local(penumbral?.[0] ?? null),
      penumbral_end_local: local(penumbral?.[1] ?? null),
    });
  }
  return { kind, range_start_jd: startJd, range_end_jd: endJd, events };
}
