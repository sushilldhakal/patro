/**
 * The phone's whole attitude, for the sky's gyro and camera modes: where the back camera points, and
 * how the phone (and its screen) is rolled about that line.
 *
 * It used to be two numbers: the compass heading for yaw and the accelerometer's forward tilt for
 * pitch. That has no roll, so the sky stayed level while the phone tipped sideways, and in landscape it
 * was simply wrong: the tilt was read along the phone's long edge, which now lies flat, and the
 * heading is the bearing of the phone's top edge, which now points sideways.
 *
 * Now it is the same rotation the web reads, from expo-sensors `DeviceMotion.rotation` (CoreMotion's
 * yaw/pitch/roll on iOS, the rotation vector on Android: the W3C alpha/beta/gamma triple), composed
 * into one quaternion with the screen's rotation (packages/domain/.../device-attitude.ts). The view is
 * where the back camera points — held up to the sky, the same way the top of the screen leans, in
 * portrait or landscape.
 *
 * North comes from the motion sensor's own frame, never from the compass reading's axis. The compass
 * (expo-location) is the bearing of the phone's top edge, which points at the sky when the phone is
 * held up: noise that flips by half a turn, and calibrating against it spun the sky. Both platforms'
 * `alpha` is already magnetic-north referenced: Android's rotation vector is, and iOS runs CoreMotion
 * in `xMagneticNorthZVertical`, whose x axis points north — so the top edge points west at yaw 0, and
 * W3C alpha (top edge, counter-clockwise from north) is yaw + 90°. The compass only gives the
 * magnetic declination (true − magnetic), which is the same whatever edge it measured.
 *
 * The screen angle: `DeviceMotion`'s `orientation` is the W3C angle on Android but has the opposite
 * sign on iOS (landscapeLeft → −90), and reads 0 whenever the phone lies flat (face up / face down).
 * So iOS is negated, a 0 while the window is wider than tall keeps the last landscape side, and on iOS
 * a portrait window is always upright.
 */

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { Dimensions, Platform } from "react-native";
import * as Location from "expo-location";
import { DeviceMotion } from "expo-sensors";
import * as THREE from "three";
import { cameraEulerFromQuaternion, deviceOrientationToCameraQuaternion } from "@vedic-patro/domain/astronomy/sky3d/device-attitude";
import { createSubscriptionScope } from "@vedic-patro/domain/subscription-scope";
import { useScreenActive } from "@/lib/use-screen-active";

export type DeviceOrientation = {
  /** Where the back camera faces, degrees, 0 = true north, clockwise. Null until the first reading. */
  headingDeg: number | null;
  /** How far above the horizon the back camera points, degrees: 0 horizon, +90 zenith, −90 the ground. */
  pitchDeg: number | null;
  /** Whether the motion sensor is live (it needs no permission). */
  available: boolean;
  /** Location permission was refused: north is magnetic north (a few degrees off true). */
  compassDenied: boolean;
  /**
   * The camera's target rotation (scene frame), updated on every sample without a re-render; the sky glides
   * toward it every frame. `headingDeg` / `pitchDeg` above only change by UI_STEP_DEG, for the UI.
   */
  latest: MutableRefObject<{ q: THREE.Quaternion | null; headingDeg: number | null; pitchDeg: number | null }>;
};

// 60 a second: at 25 the camera trailed the phone by a visible beat.
const MOTION_UPDATE_MS = 16;
/** `headingDeg` / `pitchDeg` (state) change only by at least this much. */
// Coarse on purpose: each change re-renders the whole sky screen, and only the gyro handover reads them.
const UI_STEP_DEG = 5;
const RAD = 180 / Math.PI;

export function useDeviceOrientation(active: boolean): DeviceOrientation {
  const [headingDeg, setHeadingDeg] = useState<number | null>(null);
  const [pitchDeg, setPitchDeg] = useState<number | null>(null);
  const [available, setAvailable] = useState(false);
  const [compassDenied, setCompassDenied] = useState(false);
  const latest = useRef<DeviceOrientation["latest"]["current"]>({ q: null, headingDeg: null, pitchDeg: null });

  // Sensors stop while the sky is out of sight or the app is in the background.
  const { active: screenActive } = useScreenActive();
  const live = active && screenActive;

  useEffect(() => {
    if (!live) {
      setAvailable(false);
      return;
    }
    const scope = createSubscriptionScope();
    /** True minus magnetic north, degrees; 0 until the compass reports both. */
    let declination = 0;
    let landscapeAngle = 90;
    let shownHeading: number | null = null;
    let shownPitch: number | null = null;
    const q = new THREE.Quaternion();

    const screenAngle = (reported: number | undefined): number => {
      const angle = Platform.OS === "ios" ? -(reported ?? 0) : (reported ?? 0);
      const { width, height } = Dimensions.get("window");
      // iOS reports the phone's physical posture: pointed at the zenith or the ground it can read
      // "portrait upside down", but an iPhone app never turns over, so that half turn spun the whole sky.
      // Android's value is the display's own rotation, so its 180 is real.
      if (width <= height) return Platform.OS === "android" && angle === 180 ? 180 : 0;
      if (angle === 90 || angle === -90) landscapeAngle = angle;
      return landscapeAngle;
    };

    DeviceMotion.setUpdateInterval(MOTION_UPDATE_MS);
    const motion = DeviceMotion.addListener(({ rotation, orientation }) => {
      if (scope.closed || !rotation) return;
      // Magnetic-north alpha (iOS: yaw + 90°, see above), then turned to true north: a bearing grows
      // clockwise and alpha counter-clockwise, so the declination is subtracted.
      const alpha = rotation.alpha * RAD + (Platform.OS === "ios" ? 90 : 0) - declination;
      const beta = rotation.beta * RAD;
      const gamma = rotation.gamma * RAD;
      deviceOrientationToCameraQuaternion(alpha, beta, gamma, screenAngle(orientation), q);
      const e = cameraEulerFromQuaternion(q);
      const heading = (((-e.yaw * RAD) % 360) + 360) % 360;
      const pitch = e.pitch * RAD;
      latest.current = { q, headingDeg: heading, pitchDeg: pitch };
      if (shownPitch == null || Math.abs(pitch - shownPitch) >= UI_STEP_DEG) {
        shownPitch = pitch;
        setPitchDeg(pitch);
      }
      if (shownHeading == null || Math.abs(((heading - shownHeading + 540) % 360) - 180) >= UI_STEP_DEG) {
        shownHeading = heading;
        setHeadingDeg(heading);
      }
    });
    if (scope.add(motion)) setAvailable(true);

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (scope.closed) return;
      if (status !== "granted") {
        setCompassDenied(true);
        return;
      }
      // Subscriptions go through the scope so one that finishes starting after teardown removes itself.
      const heading = await Location.watchHeadingAsync((h) => {
        if (scope.closed) return;
        if (h.trueHeading >= 0 && h.magHeading >= 0) declination = ((h.trueHeading - h.magHeading + 540) % 360) - 180;
      });
      scope.add(heading);
    })().catch(() => {
      /* Compass failure: the sky keeps following the phone's own frame; no unhandled rejection. */
    });

    return () => {
      scope.close();
      latest.current = { q: null, headingDeg: null, pitchDeg: null };
      // A stale reading from the last session must not count as the phone's posture now.
      setHeadingDeg(null);
      setPitchDeg(null);
      setAvailable(false);
      setCompassDenied(false);
    };
  }, [live]);

  return { headingDeg, pitchDeg, available, compassDenied, latest };
}
