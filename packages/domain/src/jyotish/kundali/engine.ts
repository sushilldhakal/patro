/**
 * The kundali routes made on the device (apps/rust `handlers/kundali.rs` over `jyotish`):
 * `/planetary/positions`, `/kundali/vimshottari`, `/kundali/dasha/expand`. Each takes the birth
 * instant as a Julian Day (UT) and the place it is read at, and answers the server's shape.
 */
import type { DayLagna, KundaliMilanResponse, KundaliResponse, MoonPhase, PlanetBlock, ResponseLocation, ShadbalaResponse, VimshottariResponse } from "../../api-types";
import type { Sky } from "../../astronomy/sky";
import { instantLagna, planetsWithExtras } from "../../panchanga/engine/at-time";
import { moonPhase } from "../../panchanga/engine/blocks";
import { buildDay, locationBlock, type DayInput } from "../../panchanga/engine/day";
import { eraLanguage } from "../../panchanga/engine/era-render";
import { pyMod, pyRound } from "../../panchanga/engine/py";
import { utcIso, wallIn } from "../../panchanga/engine/instant";
import { suryaLongitude } from "../../astronomy/surya-formulas";
import { localInstant } from "../../panchanga/engine/midnight";
import { bsToJdn, civilFromJdn, civilJdn, FIRST_DEVICE_JDN } from "../../astronomy/lunar-month";
import { shadbala } from "./shadbala-engine";
import { kundaliMilan, type MilanPartner } from "./milan-engine";
import { parseIso, usFromJd, vimshottariPayload } from "./vimshottari-engine";

/** The era a request was written in and its language, echoed only when it named one. */
type EraEcho = { era?: string; language?: string };

/** `/planetary/positions`. */
export interface PlanetaryPositionsPayload extends EraEcho {
  planets: Record<string, PlanetBlock>;
  lagna: DayLagna;
  moon_phase: MoonPhase;
  anchor: "instant";
  computed_at: string;
  ayanamsha: string;
  location: ResponseLocation;
  query_instant: string;
}
/** Where the chart is read: the place block the server echoes. */
export type KundaliPlace = Omit<DayInput, "year" | "month" | "day">;
/** The era the request was written in, echoed with its language as the server does. */
export interface KundaliEcho {
  era?: string;
  language?: string;
}

/** How a kundali request names its moment (`instant_for_request`): a Julian Day or era parts with a clock, or a `datetime`. */
export interface KundaliMoment {
  jd?: number;
  clock?: string;
  datetime?: string;
  era?: string;
  year?: number;
  month?: number;
  day?: number;
}

const clockSeconds = (clock: string): number | null => {
  const m = /^(\d{1,2}):(\d\d)(?::(\d\d))?$/.exec(clock.trim());
  if (!m) return null;
  const [h, mi, s] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
  return h > 23 || mi > 59 || s > 59 ? null : h * 3600 + mi * 60 + s;
};

/** The moment as a Julian Day (UT): a clock on the place's wall, or a `datetime` (its own offset, else the place's). Null for the server. */
export function momentJd(q: KundaliMoment, timeZone: string): number | null {
  if (q.datetime) {
    const text = q.datetime.trim();
    const parsed = parseIso(text);
    if (!parsed) return null;
    const hasOffset = /(Z|[+-]\d\d:\d\d(:\d\d)?)$/.test(text) && text.includes("T");
    const jdOfUs = (us: number) => us / 86_400_000_000 + 2440587.5;
    if (hasOffset) return jdOfUs(parsed.us);
    const wall = jdOfUs(parsed.us); // read as UTC: the wall clock as a day count
    const jdn = Math.floor(wall + 0.5);
    return jdn < FIRST_DEVICE_JDN ? null : localInstant(jdn, Math.round((wall + 0.5 - jdn) * 86400), timeZone);
  }
  if (!q.clock) return null;
  const seconds = clockSeconds(q.clock);
  if (seconds === null) return null;
  let jdn: number | null = null;
  if (q.jd !== undefined) jdn = Math.floor(q.jd + 0.5);
  else if (q.year !== undefined && q.month !== undefined && q.day !== undefined) {
    if (q.era === "bs") jdn = bsToJdn(q.year, q.month, q.day);
    else if (q.era === "ad" || q.era === undefined) jdn = civilJdn(q.year, q.month, q.day);
  }
  if (jdn === null || jdn < FIRST_DEVICE_JDN) return null;
  return localInstant(jdn, seconds, timeZone);
}

const ayanamshaKey = (sky: Sky) => (sky.system === "surya" ? "surya_siddhanta" : sky.ayanamsha);
const echo = (q: KundaliEcho): EraEcho => (q.era ? { era: q.era, language: q.language ?? eraLanguage(q.era) } : {});
const placeBlock = (place: KundaliPlace) => locationBlock({ ...place, year: 0, month: 0, day: 0 } as DayInput);

/** `/planetary/positions`: the nine grahas and the lagna at an instant. */
export function planetaryPositions(sky: Sky, jd: number, place: KundaliPlace, q: KundaliEcho = {}): PlanetaryPositionsPayload | null {
  const lagna = instantLagna(sky, jd, place.latitude, place.longitude);
  if (!lagna) return null;
  return {
    planets: planetsWithExtras(sky, jd),
    lagna,
    moon_phase: moonPhase(sky, jd),
    anchor: "instant",
    computed_at: utcIso(jd),
    ayanamsha: ayanamshaKey(sky),
    location: placeBlock(place),
    query_instant: wallIn(jd, place.timeZone).iso,
    ...echo(q),
  };
}

/** `/kundali/vimshottari`: the mahadasha sequence from the birth Moon (`cycles` 1 to 3). */
export function vimshottari(sky: Sky, jd: number, place: KundaliPlace, cycles: number, q: KundaliEcho = {}): (VimshottariResponse & EraEcho) | null {
  if (!Number.isInteger(cycles) || cycles < 1 || cycles > 3) return null;
  // A dasha date moves ~1.8 h per arcsecond of Moon: read the text's own formula, not the fitted sky.
  const p = sky.system === "surya" ? null : sky.positionsAt(jd, 2, false);
  if (sky.system !== "surya" && !p) return null;
  const moon = p ? p.longitude[1] : suryaLongitude("moon", jd);
  return {
    ayanamsha: "surya_siddhanta",
    moon_longitude: pyRound(moon!, 6),
    location: placeBlock(place),
    query_instant: wallIn(jd, place.timeZone).iso,
    ...vimshottariPayload(moon!, usFromJd(jd), cycles),
    ...echo(q),
  };
}

/** `/shadbala`: sixfold strength at an instant. */
export function shadbalaRoute(sky: Sky, jd: number, place: KundaliPlace, q: KundaliEcho = {}): (ShadbalaResponse & EraEcho) | null {
  const payload = shadbala(sky, jd, place);
  return payload && { ...payload, location: placeBlock(place), query_instant: wallIn(jd, place.timeZone).iso, ...echo(q) };
}

/** One milan partner: the birth moment and where it was (coordinates in Nepal's box read Nepal time). */
export interface MilanPerson {
  moment: KundaliMoment;
  lat?: number;
  lon?: number;
  timezone?: string;
}

/** `/kundali/milan`: Ashtakoota of two births, or null for the server. */
export function milanRoute(sky: Sky, boy: MilanPerson, girl: MilanPerson, lang = "ne"): KundaliMilanResponse | null {
  const partner = (p: MilanPerson): MilanPartner | null => {
    const tz = p.timezone || "Asia/Kathmandu";
    const inNepal = p.lat !== undefined && p.lon !== undefined && p.lat >= 26.35 && p.lat <= 30.45 && p.lon >= 80.05 && p.lon <= 88.2;
    const zone = inNepal ? "Asia/Kathmandu" : tz;
    const jd = momentJd(p.moment, zone);
    if (jd === null) return null;
    const moon = sky.system === "surya" ? suryaLongitude("moon", jd) : sky.positionsAt(jd, 2, false)?.longitude[1];
    if (moon === undefined) return null;
    return { moonLongitude: moon, birthInstant: wallIn(jd, zone).iso, location: { lat: p.lat ?? null, lon: p.lon ?? null, timezone: tz } };
  };
  const b = partner(boy);
  const g = partner(girl);
  return b && g ? kundaliMilan(b, g, lang) : null;
}

/** `/kundali/{date}?era=bs|ad`: the grahas at sunrise of a civil day (from the earlier device port). */
export function kundaliDayRoute(sky: Sky, place: KundaliPlace, dateKey: string, era: string, q: KundaliEcho = {}): (KundaliResponse & EraEcho) | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(dateKey);
  if (!m || (era !== "bs" && era !== "ad")) return null;
  const jdn = era === "bs" ? bsToJdn(+m[1]!, +m[2]!, +m[3]!) : civilJdn(+m[1]!, +m[2]!, +m[3]!);
  if (jdn === null) return null;
  const c = civilFromJdn(jdn);
  if (era === "ad" && (c.month !== +m[2]! || c.day !== +m[3]!)) return null;
  const day = buildDay(sky, { ...place, year: c.year, month: c.month, day: c.day });
  if (!day) return null;
  const planets: Record<string, string> = {};
  for (const [name, pos] of Object.entries(day.planets ?? {})) planets[name] = `${pos.rashi_name ?? ""} ${pyMod(pos.longitude ?? 0, 30).toFixed(1)}°`;
  const bs = day.bs_date!;
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date_bs: `${bs.year}-${pad(bs.month)}-${pad(bs.day)}`,
    date_ad: `${String(c.year).padStart(4, "0")}-${pad(c.month)}-${pad(c.day)}`,
    location: day.location,
    planets,
    planets_detail: day.planets,
    lagna_note: "Lagna requires birth time; positions are at sunrise (udaya).",
    ...echo(q),
  };
}

export { dashaExpand } from "./vimshottari-engine";
