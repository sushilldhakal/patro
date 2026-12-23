/**
 * The phone's whole attitude → the horizon camera's rotation, shared by the web
 * (`DeviceOrientationEvent`) and the app (expo-sensors `DeviceMotion`, whose `rotation` is the same
 * intrinsic Z-X'-Y'' triple: CoreMotion's yaw/pitch/roll on iOS, Chrome's own `-azimuth, -pitch,
 * roll` from the rotation vector on Android).
 *
 * The triple is composed into one quaternion and decomposed once in the camera's `'YXZ'` order, so a
 * branch flip in the triple never reaches the view, the sky can be followed past the zenith, and the
 * camera rolls with the phone and with the screen (landscape). See apps/web/src/lib/sky3d/
 * device-orientation.ts for the full derivation.
 *
 * Heading: `alpha` is not reliably north-referenced (iOS's frame starts at magnetic north on its own
 * x axis, Safari's at wherever tracking began), so the compass — the true bearing of the phone's
 * top edge — calibrates it through a slow offset ({@link stepHeadingOffset}).
 */

import * as THREE from "three";

import { dampHeading } from "../../geography/compass-heading";

const DEG = Math.PI / 180;

const deviceEuler = new THREE.Euler();
const cameraEuler = new THREE.Euler(0, 0, 0, "YXZ");
const screenTransform = new THREE.Quaternion();
/** −90° about x: the spec's (east, north, up) world and screen-out device z → three.js y-up, −z north, looking out of the back. */
const cameraCorrection = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
const zAxis = new THREE.Vector3(0, 0, 1);

export const normalizeDeg = (d: number) => ((d % 360) + 360) % 360;

/**
 * `alpha`/`beta`/`gamma` (degrees, `alpha` already north-referenced) and the screen's rotation
 * (degrees, counter-clockwise: 90 with the phone turned left into landscape) → the world rotation of
 * a camera looking out of the back lens, in the scene's frame (−z north, +y zenith).
 */
export function deviceOrientationToCameraQuaternion(alphaDeg: number, betaDeg: number, gammaDeg: number, screenAngleDeg: number, out: THREE.Quaternion): THREE.Quaternion {
  deviceEuler.set(betaDeg * DEG, alphaDeg * DEG, -gammaDeg * DEG, "YXZ");
  out.setFromEuler(deviceEuler);
  out.multiply(cameraCorrection);
  // Turned sideways, the screen's up is no longer the phone's up: the camera rolls with the screen.
  out.multiply(screenTransform.setFromAxisAngle(zAxis, -screenAngleDeg * DEG));
  return out;
}

export type OrientationSample = { yaw: number; pitch: number; roll: number };

/** The same rotation as `cam.rotation.set(-pitch, yaw, roll)` takes it — the exact inverse, so nothing is lost. */
export function cameraEulerFromQuaternion(q: THREE.Quaternion): OrientationSample {
  cameraEuler.setFromQuaternion(q, "YXZ");
  return { yaw: cameraEuler.y, pitch: -cameraEuler.x, roll: cameraEuler.z };
}

/** How much of the top edge survives projection onto the ground, [0, 1]: 1 flat, 0 upright (bearing is noise). */
export function compassAxisHorizontality(betaDeg: number): number {
  return Math.abs(Math.cos(betaDeg * DEG));
}

/** Degrees to add to `alpha` to make it north-referenced, from one compass reading of the top edge. */
export function headingOffsetDeg(compassDeg: number, alphaDeg: number, betaDeg: number): number {
  const psi = Math.cos(betaDeg * DEG) >= 0 ? 0 : 180;
  return normalizeDeg(psi - alphaDeg - compassDeg);
}

/** Below this projection the compass reads an edge pointing at the sky; 0.25 ≈ within 15° of upright. */
const HEADING_TRUST_HORIZONTALITY = 0.25;
/** Per-sample pull of the offset at the sharpest posture: it corrects a drifting reference, not the reader's turning. */
const HEADING_OFFSET_DAMP = 0.05;

export type HeadingOffset = { deg: number | null; calibrated: boolean };

/**
 * One compass reading folded into the offset: snapped on the first, then damped by how square-on the
 * reading is, held once the phone is upright — unless nothing square-on has arrived yet, in which case
 * the upright readings are averaged at full rate (noisy, not biased).
 */
export function stepHeadingOffset(state: HeadingOffset, compassDeg: number, alphaDeg: number, betaDeg: number): void {
  const want = headingOffsetDeg(compassDeg, alphaDeg, betaDeg);
  const trust = compassAxisHorizontality(betaDeg);
  const trusted = trust >= HEADING_TRUST_HORIZONTALITY;
  if (state.deg == null) state.deg = want;
  else if (trusted) state.deg = dampHeading(state.deg, want, HEADING_OFFSET_DAMP * trust);
  else if (!state.calibrated) state.deg = dampHeading(state.deg, want, HEADING_OFFSET_DAMP);
  if (trusted) state.calibrated = true;
}
