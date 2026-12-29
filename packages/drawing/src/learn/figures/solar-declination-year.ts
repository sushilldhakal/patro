// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
/** Obliquity, degrees — the amplitude of the whole curve. */
export const EPS = 23.44;

/**
 * Ayanamsha, degrees. बैशाख १ is निरयन longitude ०°, so the Sun's *tropical*
 * longitude there is the ayanamsha itself — which is exactly why the सायन
 * markers land inside the months they do rather than on बैशाख १.
 */
export const AYANAMSHA = 24;

export const DAYS = 365;

export const D2R = Math.PI / 180;

/** Tropical longitude of the Sun, degrees, at a given day of the वि.सं. year. */
export const lambdaAt = (day: number) => AYANAMSHA + (day / DAYS) * 360;

/** δ = asin(sin ε · sin λ). */
export const declAt = (day: number) =>
  Math.asin(Math.sin(EPS * D2R) * Math.sin(lambdaAt(day) * D2R)) / D2R;

/** Day of the वि.सं. year at which the Sun reaches tropical longitude λ. */
export const dayOfLambda = (lambda: number) => (((lambda - AYANAMSHA + 360) % 360) / 360) * DAYS;
