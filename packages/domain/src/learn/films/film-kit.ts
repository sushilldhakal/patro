/**
 * The shared camera and timing vocabulary of the narrated films — the day
 * track's chapters that are each keyed, line by line, to one of the reels'
 * narrations.
 *
 * A film is shot rather than diagrammed: the camera rides behind the Earth so
 * the Moon or Sun is seen against the belt it stands in, cranes up to the whole
 * wheel, and the sums are typed on screen as they are spoken. Every helper here
 * returns plain chapter state, so a film reads as a list of shots.
 */

import { meanAnomalyAt, trueAnomaly, MESHA_FROM_PERIHELION } from "../../astronomy/sky3d/day-mechanics";
import {
  chapterState,
  kf,
  zoomToDistance,
  type Chapter,
  type ChapterSimState,
} from "../chapter-kit";
import type { Keyframe } from "../chapter-player";
import { FILM_LINES } from "./film-lines";

/** The scene's toy year (as the tours): a 365-day year spins the globe into a flicker. */
export const SOLAR_DAYS = 12;
export const E = 0.0167;
export const MOON_LAPS = 365.256363 / 27.321661;
/** One sidereal month, as a fraction of the orbit. */
export const SIDEREAL = 1 / MOON_LAPS;
/** New moon to new moon, as a fraction of the orbit. */
export const SYNODIC = 1 / (MOON_LAPS - 1);
/** Where the scene's Moon stands at orbital position 0, degrees from मेष (DaySimScene's `MOON_ANCHOR_FROM_MESHA`). */
export const MOON_ANCHOR = 189.25;
export const NAK = 360 / 27;
export const PADA = NAK / 4;
/** The scene angle of मेष 0° — DaySimScene's `beltZeroDeg` at this eccentricity. */
export const BELT_ZERO = ((trueAnomaly(MESHA_FROM_PERIHELION, E) * 180) / Math.PI + 180) % 360;

export const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Orbital position at which the Moon stands at `u` degrees from मेष, counted
 * on from lap 0 without wrapping (`u = 400` is 40° on the second lap), so a
 * walk forward is always a rising number.
 */
export function moonU(u: number): number {
  return (SIDEREAL * (u + 360 - MOON_ANCHOR)) / 360;
}

/**
 * Orbital position at which the Moon is `e` degrees ahead of the Sun in
 * lunation `n` (the elongation the scene's tithi readout uses: uniform, from
 * `MOON_ANCHOR` at position 0). `e = 0` is अमावस्या, 180 पूर्णिमा; keep `e`
 * a little inside a tithi's edges so the readout names the one meant.
 */
export function elongP(n: number, e: number): number {
  return SYNODIC * (n + (e - MOON_ANCHOR) / 360);
}

/** The Moon's longitude from मेष at orbital position `p`. */
export function moonLonAt(p: number): number {
  return (((MOON_ANCHOR + MOON_LAPS * 360 * p) % 360) + 360) % 360;
}

/** The Sun's mean longitude from मेष at orbital position `p` (the true one is within 2°). */
export function sunLonAt(p: number): number {
  return (((p * 360) % 360) + 360) % 360;
}

/** `u` moved by whole turns to sit within half a turn of `ref`: the same direction, reached the short way round. */
export function near(u: number, ref: number): number {
  return u + 360 * Math.round((ref - u) / 360);
}

/**
 * The camera just behind the Earth, looking out past it along longitude `u` —
 * the Moon, and the belt beyond it, in the middle of the frame. `off` swings it
 * round the Earth so the line of sight is seen a little from the side.
 */
export function chase(u: number, off = 6, pitch = 0.2, zoom = 60): Partial<ChapterSimState> {
  return {
    cameraTarget: "planet",
    cameraYaw: ((BELT_ZERO + u - 90 + off) * Math.PI) / 180,
    cameraPitch: pitch,
    cameraDistance: zoomToDistance(zoom),
  };
}

/**
 * Over the Earth, the belt tipped toward the camera and turned so longitude `u`
 * sits on the near side, off to the right of centre — a carousel of the belt.
 * To the side, not dead front: the front of the ring falls under the caption.
 * Centred on the Earth because the scene draws the Moon's line only then.
 */
export function carousel(u: number, zoom = 15, pitch = 0.8): Partial<ChapterSimState> {
  return chase(u, 130, pitch, zoom);
}

/**
 * Low behind the Earth, aimed so the sky at longitude `lon` (latitude `lat`)
 * stands just above the globe.
 *
 * The belt hangs on the ecliptic, tilted 23.4° to the equator the camera's
 * pitch is measured from: रोहिणी rides high, ज्येष्ठा low. So the camera drops
 * by that point's declination (sidereal + ~24° ayanamsha → tropical) and then
 * a little more, which lifts the stars clear of the Earth.
 */
export function starView(lon: number, lat = 0, off = 12, zoom = 85): Partial<ChapterSimState> {
  const e = rad(23.44);
  const l = rad(lon + 24);
  const b = rad(lat);
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  return chase(lon, off, -dec - 0.1, zoom);
}

/** High over the Sun, the whole belt in frame, turned to keep `u` at the top. */
export function above(u: number, zoom = 12, pitch = 1.45): Partial<ChapterSimState> {
  return { ...chase(u, 0, pitch, zoom), cameraTarget: "sun" };
}

/** Over the Earth looking straight down on the Moon's orbit — the Sun off to one side. */
export function overEarth(u: number, zoom = 40, pitch = 1.35): Partial<ChapterSimState> {
  return chase(u, 0, pitch, zoom);
}

/** The state every film starts from: the toy year, the Sun shown, no clocks. */
export function filmState(partial: Partial<ChapterSimState> = {}): ChapterSimState {
  return chapterState({
    solarDaysPerYear: SOLAR_DAYS,
    eccentricity: E,
    tiltDeg: 23.439,
    planetOrbit: false,
    trueSun: true,
    primeMeridian: false,
    solarClock: false,
    meanClock: false,
    siderealClock: false,
    ...partial,
  });
}

type Frame = Keyframe<ChapterSimState>;

/**
 * The cue sheet of one narration: `L(n)` is when line n starts.
 *
 * `cut(n, state)` changes state as line n begins (booleans and strings switch,
 * numbers jump, a camera glides for under a second); `move(state, a, b)` eases numbers from line `a`'s start
 * to line `b`'s (either may be a time in seconds instead, written as a string
 * like `"12.5"`).
 */
export function cues(id: string) {
  const sheet = FILM_LINES[id];
  if (!sheet) throw new Error(`no narration timing for film ${id}`);
  const L = (n: number): number => {
    const t = sheet.lines[n - 1];
    if (t === undefined) throw new Error(`film ${id} has no line ${n}`);
    return t;
  };
  const time = (x: number | string) => (typeof x === "string" ? Number(x) : L(x));
  const cut = (n: number | string, state: Partial<ChapterSimState>, dt = 0): Frame => {
    const t = time(n) + dt;
    /* A cut that moves the camera glides there, so it never whips round in a tenth of a second. */
    const span = state.cameraYaw === undefined && state.cameraDistance === undefined ? 0.1 : 0.9;
    return kf(state, { at: `${(t + span).toFixed(2)}s`, from: `${t.toFixed(2)}s`, ease: "quadInOut" });
  };
  const move = (
    state: Partial<ChapterSimState>,
    a: number | string,
    b: number | string,
    ease: "linear" | "quadInOut" | "sineInOut" = "quadInOut",
  ): Frame => kf(state, { at: `${time(b).toFixed(2)}s`, from: `${time(a).toFixed(2)}s`, ease });
  return { L, cut, move, total: sheet.total };
}

/**
 * Every camera turn taken the short way round.
 *
 * A shot is written as "look along this longitude", and the same direction is
 * any multiple of 360° away — so two shots written apart (a longitude near 350°
 * after one near 10°) would swing the camera nearly a whole turn between them.
 * Walking the shots in time order and moving each yaw to within half a turn of
 * the one before makes every cut and glide the shortest swing.
 */
function shortWay(startYaw: number, frames: Frame[]): Frame[] {
  const from = (f: Frame) => parseFloat(String(f.meta.from ?? f.meta.at));
  const order = frames.map((f, i) => ({ f, i })).sort((a, b) => from(a.f) - from(b.f) || a.i - b.i);
  let last = startYaw;
  const fixed = new Map<number, Frame>();
  for (const { f, i } of order) {
    const yaw = f.state.cameraYaw;
    if (yaw === undefined) continue;
    const near = yaw + 2 * Math.PI * Math.round((last - yaw) / (2 * Math.PI));
    last = near;
    fixed.set(i, { ...f, state: { ...f.state, cameraYaw: near } });
  }
  return frames.map((f, i) => fixed.get(i) ?? f);
}

/**
 * One film as a chapter of the day track: its id is also its audio's name
 * (`public/learn/audio/day/<id>.m4a`), and it hands the controls back on its
 * last instant.
 */
export function film(
  id: string,
  partKey: string,
  defaults: Partial<ChapterSimState>,
  frames: Frame[],
): Chapter {
  const { total } = cues(id);
  const start = filmState(defaults);
  return {
    id,
    titleKey: `learn.chapters.film_${id.replace(/-/g, "_")}`,
    partKey,
    defaults: start,
    frames: [
      ...shortWay(start.cameraYaw, frames),
      kf({ handsOff: true }, { at: `${total.toFixed(2)}s`, from: `${(total - 0.1).toFixed(2)}s` }),
    ],
  };
}

/** The first lunation from `from` on whose elongation-`e` moment passes `test` (searched 200 lunations out). */
export function lunation(from: number, e: number, test: (p: number, n: number) => boolean): number {
  for (let n = from; n < from + 200; n += 1) if (test(elongP(n, e), n)) return n;
  throw new Error(`no lunation from ${from} with elongation ${e} passes the test`);
}

/** Within `tol` degrees of `target` round the circle. */
export function within(lon: number, target: number, tol: number): boolean {
  return Math.abs(((lon - target + 540) % 360) - 180) <= tol;
}

/** One day of the real sky, as orbital position. */
export const DAY = 1 / 365.25;

/**
 * The Sun's true longitude from मेष at orbital position `p` — where the scene
 * draws it, and what decides its rashi and every sankranti.
 */
export function trueSunLonAt(p: number): number {
  const t = trueAnomaly(meanAnomalyAt(p), E) - trueAnomaly(MESHA_FROM_PERIHELION, E);
  const lon = ((((t * 180) / Math.PI) % 360) + 360) % 360;
  /* Unwrapped beside the mean Sun (never 2° away), so 359.99… at p = 0 reads 0. */
  return lon + 360 * Math.round((p * 360 - lon) / 360) + 1e-9;
}

/** The rashi (0 = मेष) the Sun stands in at orbital position `p`. */
export const sunRashiAt = (p: number) => Math.floor((trueSunLonAt(p) % 360) / 30);

/** How many sankrantis fall in lunation `n` (अमावस्या to अमावस्या). */
export function sankrantisIn(n: number): number {
  return Math.floor(trueSunLonAt(elongP(n + 1, 0)) / 30) - Math.floor(trueSunLonAt(elongP(n, 0)) / 30);
}

/** Node laps per year (DaySimScene's `NODAL_LAPS_PER_YEAR`): राहु goes round backward in 18.6 years. */
const NODAL_LAPS = 365.256363 / 6793.48;

/** राहु's longitude from मेष at orbital position `p`, as the scene draws it. */
export function rahuLonAt(p: number): number {
  return (((-NODAL_LAPS * 360 * p - BELT_ZERO) % 360) + 360) % 360;
}

/** The Moon's height off the ecliptic at `p`, degrees (5.14° tilt about the nodes). */
export function moonLatAt(p: number): number {
  return 5.14 * Math.sin(rad(moonLonAt(p) - rahuLonAt(p)));
}
