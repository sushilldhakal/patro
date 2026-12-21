// Shared by the web and app versions of the two-systems Learn scene: where the Earth and the Moon sit.
import * as THREE from "three";
import { eclipticToVec3 } from "@vedic-patro/domain/astronomy/sky3d/geocentric-model";

export function moonAt(sunGeoLon: number, distanceAu: number, moonLon: number, moonLat: number) {
  return earthAt(sunGeoLon, distanceAu).add(vec(moonLon, moonLat, MOON_ORBIT));
}

export const MOON_ORBIT = 1.15;

export function vec(lon: number, lat: number, r: number) {
  return new THREE.Vector3(...eclipticToVec3(lon, lat, r));
}

/**
 * Where Earth stands on its orbit: opposite the direction the Sun is seen in,
 * at the radius its true distance calls for.
 */
export function earthAt(sunGeoLon: number, distanceAu: number) {
  return vec(sunGeoLon + 180, 0, orbitRadius(distanceAu));
}

/** Mean radius of Earth's orbit; the real distance modulates it below. */
export const EARTH_ORBIT = 4.6;

/**
 * How much Earth's eccentricity is exaggerated on screen.
 *
 * The orbit is an ellipse, not a circle: Earth is 0.983 AU from the Sun at
 * perihelion and 1.017 at aphelion, and it runs fastest when nearest. That is
 * not decoration — it is the whole reason a solar month is 29 days at one end
 * of the year and 32 at the other. Drawn true, a 3.4% swing is about seven
 * pixels and reads as a circle; multiplied by six it reads as an orbit that is
 * visibly off-centre, while Earth still rides exactly on the drawn curve
 * because both come from the same distances. The readout states the true figure.
 */
export const ECCENTRICITY_GAIN = 6;

/** Scene radius for a real Sun–Earth distance in AU. */
export function orbitRadius(distanceAu: number) {
  return EARTH_ORBIT * (1 + ECCENTRICITY_GAIN * (distanceAu - 1));
}
