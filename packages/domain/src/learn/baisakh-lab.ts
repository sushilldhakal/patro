/**
 * The numbers behind /learn/year-begins-baisakh: where the sidereal year's
 * start sits against the seasons in any year, why its months run 29–32 days,
 * and where the equinoxes and solstices land in the sidereal months.
 *
 * Built only on ./sankranti-lab (one solar model, one ayanamsha, root-searched
 * ingresses) and ./seasons (equinoxes, solstices, apsides, declination), so this
 * page and the sankranti page give the same instant for the same event.
 */
import { adToBS, BS_SUPPORTED_END_YEAR, BS_OFFLINE_TABLE_START_YEAR, type BikramSambatDate } from "../calendar/bs-calendar";
import { obliquityAt, sunLongitude, wrap360 } from "./celestial-sphere";
import { rashiIndex, degreeInRashi } from "./rashi-zodiac";
import { AU_MILLION_KM, apsides, dayLengthHours, seasonEvents, solarDeclination, sunDistanceAU, type SeasonEvent } from "./seasons";
import { DAY, KATHMANDU, nextSankrantiMs, siderealSun, type SankSystem } from "./sankranti-lab";

/** Years the page's sliders offer; the ayanamsha models are precise 1000–3000 CE and approximate outside. */
export const EPOCH_YEARS = { from: 0, to: 3000 } as const;
export const isPreciseEpoch = (year: number) => year >= 1000 && year <= 3000;

/** True when the app's BS table holds the civil day (so a BS date can be shown, never invented). */
export function inBsTable(ms: number): boolean {
  const y = new Date(ms).getUTCFullYear();
  return y + 56 >= BS_OFFLINE_TABLE_START_YEAR && y + 57 <= BS_SUPPORTED_END_YEAR;
}
const bsOf = (ms: number): BikramSambatDate | null => (inBsTable(ms) ? adToBS(new Date(Date.UTC(new Date(ms).getUTCFullYear(), new Date(ms).getUTCMonth(), new Date(ms).getUTCDate()))) : null);

export interface EpochRow {
  year: number;
  equinoxMs: number;
  meshaMs: number;
  /** Mesha sankranti − March equinox, days (negative before the zero year). */
  gapDays: number;
  /** Ayanamsha at the Mesha sankranti, deg. */
  ayanamsha: number;
  /** The Sun's declination at the Mesha sankranti, deg (0 when Mesha and the equinox coincide). */
  declAtMesha: number;
  /** Kathmandu's day length on that day, hours (12 h on the equator crossing). */
  dayHoursAtMesha: number;
}

/**
 * The March equinox and the sidereal Mesha sankranti of one year. Before a
 * convention's zero year the sankranti comes first, so it is searched from a
 * month before the equinox and the gap is signed.
 */
export function epochRow(year: number, sys: SankSystem): EpochRow {
  const equinoxMs = seasonEvents(year).march.getTime();
  const meshaMs = nextSankrantiMs(0, equinoxMs - 40 * DAY, sys);
  const d = new Date(meshaMs);
  const decl = solarDeclination(sunLongitude(d), obliquityAt(d));
  return {
    year,
    equinoxMs,
    meshaMs,
    gapDays: (meshaMs - equinoxMs) / DAY,
    ayanamsha: wrap360(sunLongitude(d) - siderealSun(meshaMs, sys) + 180) - 180,
    declAtMesha: decl,
    dayHoursAtMesha: dayLengthHours(KATHMANDU.lat, decl),
  };
}

/** How fast the new year slides against the equinox around a year, days per century (central difference). */
export const driftDaysPerCentury = (year: number, sys: SankSystem) => epochRow(year + 50, sys).gapDays - epochRow(year - 50, sys).gapDays;

export interface ApsisPoint {
  ms: number;
  /** Earth–Sun distance, million km. */
  distanceMkm: number;
  sidereal: number;
  rashi: number;
  degInRashi: number;
  /** The Sun's apparent motion then, deg per day. */
  speed: number;
}

export interface ApsidesRow {
  perihelion: ApsisPoint;
  aphelion: ApsisPoint;
  /** Days from the December solstice of the year before to perihelion (13 today, 0 around 1250 CE). */
  perihelionAfterSolstice: number;
}

const point = (ms: number, sys: SankSystem): ApsisPoint => {
  const sidereal = siderealSun(ms, sys);
  return {
    ms,
    distanceMkm: sunDistanceAU(new Date(ms)) * AU_MILLION_KM,
    sidereal,
    rashi: rashiIndex(sidereal),
    degInRashi: degreeInRashi(sidereal),
    speed: wrap360(siderealSun(ms + DAY / 2, sys) - siderealSun(ms - DAY / 2, sys)),
  };
};

/** Perihelion (early January) and aphelion (early July) of a Gregorian year, with where the Sun stands among the rashis. */
export function apsidesRow(year: number, sys: SankSystem): ApsidesRow {
  const { perihelion, aphelion } = apsides(year);
  return {
    perihelion: point(perihelion.getTime(), sys),
    aphelion: point(aphelion.getTime(), sys),
    perihelionAfterSolstice: (perihelion.getTime() - seasonEvents(year - 1).december.getTime()) / DAY,
  };
}

export interface SeasonInMonth {
  event: SeasonEvent;
  ms: number;
  /** The Sun's sidereal place at the event: which solar month, how far into it. */
  rashi: number;
  degInRashi: number;
  /** The BS date of that civil day (Nepal), or null outside the table. */
  bs: BikramSambatDate | null;
}

/** Where the four equinoxes and solstices of a year fall in the sidereal (BS) months. */
export function seasonsInMonths(year: number, sys: SankSystem, tzMin = 345): SeasonInMonth[] {
  const ev = seasonEvents(year);
  return (["march", "june", "september", "december"] as const).map((event) => {
    const ms = ev[event].getTime();
    const sid = siderealSun(ms, sys);
    return { event, ms, rashi: rashiIndex(sid), degInRashi: degreeInRashi(sid), bs: bsOf(ms + tzMin * 60000) };
  });
}

/**
 * The six ṛtus. Seasonal (sāyana): two tropical signs each, Vasanta from
 * tropical Mīna through Meṣa (330°–30°). By the texts' month names: Chaitra–
 * Baisakh Vasanta, Jestha–Asar Grīṣma … Magh–Phagun Śiśira.
 */
export const RITU_COUNT = 6;
export const sayanaRitu = (tropicalLon: number) => Math.floor(wrap360(tropicalLon + 30) / 60) % RITU_COUNT;
/** The ṛtu the texts name for a BS month (1 = Baisakh). */
export const rituOfBsMonth = (month: number) => Math.floor((month % 12) / 2);

