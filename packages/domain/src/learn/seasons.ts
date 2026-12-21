/**
 * The /learn/why-seasons page's astronomy: the Sun's distance and
 * declination, the four season events, sunrise, sunset and day length,
 * noon altitude, and the sunlight a latitude receives in a day. Pure
 * functions on the same time scale and Sun model as ./celestial-sphere
 * (Meeus ch. 25, low precision), tested in test/seasons.test.ts against the
 * Swiss Ephemeris.
 *
 * `tilt` arguments let the page run its "what if the axis were upright?"
 * experiment with the same formulas; leave them out for the real obliquity.
 */
import { julianDay } from "../astronomy/sky3d/orbital-model";
import { nextSunLongitude, obliquityAt, sunLongitude, wrap360 } from "./celestial-sphere";

const RAD = Math.PI / 180;
const DAY = 86400000;

/** Mean tropical year, days (equinox to equinox). */
export const TROPICAL_YEAR_DAYS = 365.24219;
/** Earth's orbital eccentricity (J2000). */
export const EARTH_ECCENTRICITY = 0.0167;
/** Mean Earth–Sun distance, million km. */
export const AU_MILLION_KM = 149.598;
/** Sunrise/sunset altitude of the Sun's centre: 34′ refraction plus 16′ semi-diameter. */
export const SUNRISE_ALTITUDE = -0.833;
/** Mean solar irradiance at 1 AU, W/m². */
export const SOLAR_CONSTANT = 1361;

/** Earth–Sun distance, AU (Meeus 25.5). */
export function sunDistanceAU(date: Date): number {
  const T = (julianDay(date) - 2451545) / 36525;
  const M = (357.52911 + 35999.05029 * T) * RAD;
  const e = 0.016708634 - 0.000042037 * T;
  const C = (1.914602 - 0.004817 * T) * Math.sin(M) + 0.019993 * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const v = M + C * RAD;
  return (1.000001018 * (1 - e * e)) / (1 + e * Math.cos(v));
}

/** The Sun's declination for an ecliptic longitude and axial tilt, deg. */
export const solarDeclination = (lon: number, tilt: number) => Math.asin(Math.sin(tilt * RAD) * Math.sin(lon * RAD)) / RAD;

/** The Sun's right ascension for a longitude and tilt, deg. */
const solarRA = (lon: number, tilt: number) => wrap360(Math.atan2(Math.cos(tilt * RAD) * Math.sin(lon * RAD), Math.cos(lon * RAD)) / RAD);

/** Equation of time (apparent − mean solar time), minutes. */
export function equationOfTime(date: Date): number {
  const T = (julianDay(date) - 2451545) / 36525;
  const L0 = wrap360(280.46646 + 36000.76983 * T);
  const lon = sunLongitude(date);
  const ra = solarRA(lon, obliquityAt(date));
  // L0 − 0.0057° − α, folded into ±180° and turned into minutes of time.
  return (((L0 - 0.0057183 - ra + 540) % 360) - 180) * 4;
}

/**
 * Hours the Sun's centre spends above `altitude` in a day of constant
 * declination: 24 under the midnight Sun, 0 in polar night.
 */
export function dayLengthHours(lat: number, decl: number, altitude = SUNRISE_ALTITUDE): number {
  const c = (Math.sin(altitude * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) / (Math.cos(lat * RAD) * Math.cos(decl * RAD));
  if (c <= -1) return 24;
  if (c >= 1) return 0;
  return (2 * Math.acos(c)) / RAD / 15;
}

/** The Sun's altitude at local noon, deg (negative: it never rises). */
export const noonAltitude = (lat: number, decl: number) => 90 - Math.abs(lat - decl);

export interface SunTimes {
  sunrise: Date | null;
  sunset: Date | null;
  noon: Date;
  dayHours: number;
  nightHours: number;
  noonAlt: number;
  decl: number;
  polar: "midnightSun" | "polarNight" | null;
}

/**
 * Sunrise, solar noon and sunset on the civil day containing `date` at
 * `tzMin` (minutes east of UTC). Each event is solved with the Sun as it is
 * at that event (two passes), which is good to about a minute.
 */
export function sunTimes(date: Date, lat: number, lonEast: number, tzMin: number): SunTimes {
  const localDay = Math.floor((date.getTime() + tzMin * 60000) / DAY) * DAY;
  const localMidnight = localDay - tzMin * 60000;
  // Solar noon: 12:00 at Greenwich on this date, moved by longitude and the equation of time, folded into the local day.
  let noon = localDay + (720 - 4 * lonEast) * 60000;
  noon -= equationOfTime(new Date(noon)) * 60000;
  while (noon < localMidnight) noon += DAY;
  while (noon >= localMidnight + DAY) noon -= DAY;
  const declAt = (ms: number) => {
    const d = new Date(ms);
    return solarDeclination(sunLongitude(d), obliquityAt(d));
  };
  const event = (sign: -1 | 1): Date | null => {
    let t = noon;
    for (let pass = 0; pass < 3; pass++) {
      const decl = declAt(t);
      const c = (Math.sin(SUNRISE_ALTITUDE * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) / (Math.cos(lat * RAD) * Math.cos(decl * RAD));
      if (Math.abs(c) >= 1) return null;
      t = noon + sign * ((Math.acos(c) / RAD / 15) * 3600000);
    }
    return new Date(t);
  };
  const decl = declAt(noon);
  const sunrise = event(-1);
  const sunset = event(1);
  const dayHours = sunrise && sunset ? (sunset.getTime() - sunrise.getTime()) / 3600000 : dayLengthHours(lat, decl);
  const polar = sunrise && sunset ? null : dayHours >= 12 ? "midnightSun" : "polarNight";
  return { sunrise, sunset, noon: new Date(noon), dayHours, nightHours: 24 - dayHours, noonAlt: noonAltitude(lat, decl), decl, polar };
}

/**
 * Mean sunlight reaching the top of the atmosphere over one day, W/m²
 * (the standard daily-insolation formula): what each latitude actually
 * receives, combining day length and the slant of the rays.
 */
export function dailyInsolation(lat: number, decl: number, distanceAU = 1): number {
  const p = lat * RAD;
  const d = decl * RAD;
  const c = -Math.tan(p) * Math.tan(d);
  const h0 = c >= 1 ? 0 : c <= -1 ? Math.PI : Math.acos(c);
  return (SOLAR_CONSTANT / Math.PI / (distanceAU * distanceAU)) * (h0 * Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.sin(h0));
}

export type SeasonEvent = "march" | "june" | "september" | "december";
export const SEASON_LONGITUDE: Record<SeasonEvent, number> = { march: 0, june: 90, september: 180, december: 270 };

/** The four equinox and solstice instants of a calendar year. */
export function seasonEvents(year: number): Record<SeasonEvent, Date> {
  const start = new Date(Date.UTC(year, 0, 1));
  return {
    march: nextSunLongitude(start, 0),
    june: nextSunLongitude(start, 90),
    september: nextSunLongitude(start, 180),
    december: nextSunLongitude(start, 270),
  };
}

export type Season = "spring" | "summer" | "autumn" | "winter";

/** Astronomical season for a hemisphere, from the Sun's tropical longitude. */
export function seasonOf(lon: number, hemisphere: "north" | "south"): Season {
  const q = Math.floor(wrap360(lon) / 90);
  const north: Season[] = ["spring", "summer", "autumn", "winter"];
  return hemisphere === "north" ? north[q]! : north[(q + 2) % 4]!;
}

/** Which hemisphere leans toward the Sun (sign of the Sun's declination); null at an equinox (within 0.5°). */
export function hemisphereTowardSun(lon: number, tilt: number): "north" | "south" | null {
  const d = solarDeclination(lon, tilt);
  return Math.abs(d) < 0.5 ? null : d > 0 ? "north" : "south";
}

/** Perihelion and aphelion of the year: the instants of least and greatest distance (searched an hour at a time near early January and early July). */
export function apsides(year: number): { perihelion: Date; aphelion: Date } {
  const find = (from: number, sign: 1 | -1) => {
    let best = from;
    for (let t = from; t < from + 20 * DAY; t += 3600000) if (sign * (sunDistanceAU(new Date(t)) - sunDistanceAU(new Date(best))) > 0) best = t;
    return new Date(best);
  };
  return { perihelion: find(Date.UTC(year, 0, 1) - 8 * DAY, -1), aphelion: find(Date.UTC(year, 6, 1) - 8 * DAY, 1) };
}

/** Day length at a latitude on each of `dates`, hours (the page passes the middle of each month). */
export const dayLengthsOn = (dates: Date[], lat: number): number[] =>
  dates.map((d) => dayLengthHours(lat, solarDeclination(sunLongitude(d), obliquityAt(d))));
