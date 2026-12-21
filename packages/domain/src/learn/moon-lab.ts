/**
 * Sun–Earth–Moon lab: the one model every view of the lab is drawn from.
 *
 * Mean circular orbits (no eccentricity, no lunar inequalities), which is what
 * a teaching model needs: the Earth goes round the Sun once a sidereal year, the
 * Moon round the Earth once a sidereal month on an orbit tilted 5.145° to the
 * ecliptic whose nodes slide backwards once in 18.6 years, the Earth spins once
 * a sidereal day about an axis tilted 23.44°, and the Moon spins once per orbit.
 * The synodic month is not an input: it falls out of the two orbital rates.
 *
 * Positions are true kilometres in ecliptic coordinates (x toward the March
 * equinox, z toward the north ecliptic pole). The heliocentric and geocentric
 * frames are the same positions with a different origin, so switching frames
 * can never change the physics. Drawing scale lives in {@link visualScale} and
 * is kept apart from these numbers on purpose.
 */

/** Real values, shown in the lab's info panel as they are. */
export const ASTRO = {
  sunDistanceKm: 149_600_000,
  moonDistanceKm: 384_400,
  sunRadiusKm: 696_000,
  earthRadiusKm: 6_371,
  moonRadiusKm: 1_737.4,
  siderealYearDays: 365.256363,
  siderealMonthDays: 27.321661,
  /** Earth's spin relative to the stars: 23 h 56 m 4 s. */
  siderealDayHours: 23.934469,
  earthTiltDeg: 23.44,
  moonInclinationDeg: 5.145,
  nodeRegressionDays: 6798.38,
} as const;

/** One new moon to the next, from the two orbital rates (≈ 29.53 days). */
export const SYNODIC_MONTH_DAYS = 1 / (1 / ASTRO.siderealMonthDays - 1 / ASTRO.siderealYearDays);

/** Ascending node at day 0, placed so the day-0 new moon is not an eclipse. */
const NODE_AT_EPOCH_DEG = 60;

export type Vec3 = { x: number; y: number; z: number };

const RAD = Math.PI / 180;
const norm360 = (d: number) => ((d % 360) + 360) % 360;
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const len = (a: Vec3) => Math.sqrt(dot(a, a));
const angleDeg = (a: Vec3, b: Vec3) => Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (len(a) * len(b))))) / RAD;
const lonDeg = (v: Vec3) => norm360(Math.atan2(v.y, v.x) / RAD);

export const PHASE_KEYS = [
  "new",
  "waxing_crescent",
  "first_quarter",
  "waxing_gibbous",
  "full",
  "waning_gibbous",
  "last_quarter",
  "waning_crescent",
] as const;
export type PhaseKey = (typeof PHASE_KEYS)[number];

export type LabState = {
  /** Simulation day; day 0 is a new moon. */
  day: number;
  /** Heliocentric positions, km. */
  sun: Vec3;
  earth: Vec3;
  moon: Vec3;
  /** Unit vector from the Earth to the Moon. */
  moonDir: Vec3;
  /** Ecliptic longitudes seen from the Earth, degrees. */
  sunLon: number;
  moonLon: number;
  /** Moon's ecliptic latitude, degrees (within ±5.145). */
  moonLat: number;
  /** Ascending node longitude, degrees. */
  nodeLon: number;
  /** Moon east of the Sun along the ecliptic, 0–360°. */
  elongation: number;
  /** Sun–Moon angle seen from the Earth, 0–180°. */
  separation: number;
  /** Sun–Moon–Earth angle at the Moon, 0° at full, 180° at new. */
  phaseAngle: number;
  /** Fraction of the Earth-facing disk that is lit, 0–1. */
  illuminated: number;
  waxing: boolean;
  phase: PhaseKey;
  /** Days since the last new moon. */
  age: number;
  /** Earth's rotation about its axis, degrees (sidereal). */
  earthSpin: number;
  /** Moon's rotation about its axis, degrees: once per orbit, so one face stays toward the Earth. */
  moonSpin: number;
};

/** Earth's north pole in ecliptic coordinates: tipped toward the Sun at the June solstice (Sun at 90°). */
export const EARTH_POLE: Vec3 = { x: 0, y: Math.sin(ASTRO.earthTiltDeg * RAD), z: Math.cos(ASTRO.earthTiltDeg * RAD) };

/** Unit vector of a body on the Moon's tilted orbit, given its longitude along the orbit and the node. */
function onMoonOrbit(argLatDeg: number, nodeDeg: number): Vec3 {
  const u = argLatDeg * RAD;
  const o = nodeDeg * RAD;
  const i = ASTRO.moonInclinationDeg * RAD;
  return {
    x: Math.cos(o) * Math.cos(u) - Math.sin(o) * Math.sin(u) * Math.cos(i),
    y: Math.sin(o) * Math.cos(u) + Math.cos(o) * Math.sin(u) * Math.cos(i),
    z: Math.sin(u) * Math.sin(i),
  };
}

/** Everything the lab shows at one simulation day, computed from positions. */
export function labStateAt(day: number): LabState {
  const sunLonMean = norm360((360 * day) / ASTRO.siderealYearDays);
  const nodeLon = norm360(NODE_AT_EPOCH_DEG - (360 * day) / ASTRO.nodeRegressionDays);
  const moonMeanLon = norm360((360 * day) / ASTRO.siderealMonthDays);

  const sunGeo: Vec3 = { x: Math.cos(sunLonMean * RAD), y: Math.sin(sunLonMean * RAD), z: 0 };
  const sun: Vec3 = { x: 0, y: 0, z: 0 };
  const earth: Vec3 = {
    x: -sunGeo.x * ASTRO.sunDistanceKm,
    y: -sunGeo.y * ASTRO.sunDistanceKm,
    z: 0,
  };
  const moonDir = onMoonOrbit(moonMeanLon - nodeLon, nodeLon);
  const moon: Vec3 = {
    x: earth.x + moonDir.x * ASTRO.moonDistanceKm,
    y: earth.y + moonDir.y * ASTRO.moonDistanceKm,
    z: earth.z + moonDir.z * ASTRO.moonDistanceKm,
  };

  const toSun = sub(sun, earth);
  const toMoon = sub(moon, earth);
  const sunLon = lonDeg(toSun);
  const moonLon = lonDeg(toMoon);
  const elongation = norm360(moonLon - sunLon);
  const phaseAngle = angleDeg(sub(sun, moon), sub(earth, moon));

  return {
    day,
    sun,
    earth,
    moon,
    moonDir,
    sunLon,
    moonLon,
    moonLat: Math.asin(moonDir.z) / RAD,
    nodeLon,
    elongation,
    separation: angleDeg(toSun, toMoon),
    phaseAngle,
    illuminated: (1 + Math.cos(phaseAngle * RAD)) / 2,
    waxing: elongation < 180,
    phase: PHASE_KEYS[Math.floor(norm360(elongation + 22.5) / 45) % 8]!,
    age: (elongation / 360) * SYNODIC_MONTH_DAYS,
    earthSpin: norm360((360 * day * 24) / ASTRO.siderealDayHours),
    moonSpin: norm360(moonLon + 180),
  };
}

/** Day of the new moon that starts the synodic month containing `day`. */
export const monthStart = (day: number) => Math.floor(day / SYNODIC_MONTH_DAYS) * SYNODIC_MONTH_DAYS;

/** Day within the same synodic month at which the Moon shows `phase`. */
export const dayOfPhase = (day: number, phase: PhaseKey) =>
  monthStart(day) + (PHASE_KEYS.indexOf(phase) / 8) * SYNODIC_MONTH_DAYS;

export type Frame = "helio" | "geo";

/**
 * Where the frame's origin sits: the Sun (heliocentric) or the Earth
 * (geocentric). `blend` 0–1 slides between them for the camera transition;
 * every body is drawn at (position − origin), so nothing else changes.
 */
export const frameOrigin = (s: LabState, blend: number): Vec3 => ({
  x: s.earth.x * blend,
  y: s.earth.y * blend,
  z: s.earth.z * blend,
});

/**
 * Drawing scale. Real sizes and distances cannot share one scale on a screen
 * (at the Earth–Sun distance the Moon's orbit is 1/389 of it and the Earth a
 * speck), so the lab draws distances and radii on separate, readable scales.
 * These are scene units, not astronomy: the info panel shows {@link ASTRO}.
 */
export function visualScale(bodySize = 1) {
  return {
    sunDistance: 80,
    moonDistance: 7,
    sunRadius: 5.5 * bodySize,
    earthRadius: 1.2 * bodySize,
    moonRadius: 0.42 * bodySize,
  };
}
export type VisualScale = ReturnType<typeof visualScale>;

/**
 * A heliocentric km position in scene units: the Earth–Sun line is scaled to
 * `sunDistance` and the Moon's offset from the Earth to `moonDistance`, so the
 * direction of every body from the Earth is still the true one.
 */
export function toVisual(s: LabState, body: "sun" | "earth" | "moon", scale: VisualScale, origin: Vec3): Vec3 {
  const k = scale.sunDistance / ASTRO.sunDistanceKm;
  const o = { x: origin.x * k, y: origin.y * k, z: origin.z * k };
  if (body === "sun") return { x: -o.x, y: -o.y, z: -o.z };
  const e = { x: s.earth.x * k - o.x, y: s.earth.y * k - o.y, z: s.earth.z * k - o.z };
  if (body === "earth") return e;
  return {
    x: e.x + s.moonDir.x * scale.moonDistance,
    y: e.y + s.moonDir.y * scale.moonDistance,
    z: e.z + s.moonDir.z * scale.moonDistance,
  };
}
