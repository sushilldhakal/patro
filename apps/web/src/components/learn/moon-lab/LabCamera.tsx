/**
 * Camera controller: OrbitControls for touch and mouse (rotate, pinch-zoom,
 * pan) in the 3D overview, a fixed pose on the Earth's surface looking at the
 * Moon in observation mode, and an eased move between any two of them.
 *
 * The overview orbits a focus that moves (the Sun, or the Earth when
 * following it or in the geocentric frame): each frame the camera is carried
 * along with the focus, then OrbitControls applies the reader's drag.
 */
import { useEffect, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { visualScale } from "@vedic-patro/domain/learn/moon-lab";
import { transitionSeconds, type LabFrame, type LabSim } from "./lab-sim";

/** Where the camera sits relative to its focus when a mode starts. */
const HELIO_OFFSET = new THREE.Vector3(0, 92, 128);
const EARTH_OFFSET = new THREE.Vector3(0, 9, 22);
/** Portrait screens see less sideways, so start further back until the orbit fits across. */
const fitAspect = (aspect: number) => Math.min(3.2, Math.max(1, 1.5 / aspect));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const modeKey = (s: LabSim) => `${s.frame}|${s.view}|${s.followEarth}`;
const focusesEarth = (s: LabSim) => s.frame === "geo" || s.followEarth;

export function LabCamera({
  frame,
  sim,
  resetToken,
}: {
  frame: MutableRefObject<LabFrame>;
  sim: MutableRefObject<LabSim>;
  /** Bumped by the Reset button to bring the camera back to the mode's start pose. */
  resetToken: number;
}) {
  const get = useThree((s) => s.get);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const controlsRef = useRef<OrbitControls | null>(null);
  const scratch = useRef({ focus: new THREE.Vector3(), pos: new THREE.Vector3(), target: new THREE.Vector3() });
  const tween = useRef({ t: 1, fromPos: new THREE.Vector3(), fromTarget: new THREE.Vector3(), key: "" });
  /** The overview's camera offset from its focus, kept across frames so drags persist. */
  const offset = useRef(HELIO_OFFSET.clone());
  /** The reader's pan away from the focus. */
  const pan = useRef(new THREE.Vector3());
  const aspectRef = useRef(aspect);
  useEffect(() => {
    aspectRef.current = aspect;
  }, [aspect]);

  /** Begin an eased move from wherever the camera is to the current mode's pose. */
  const startMove = (camera: THREE.Camera, controls: OrbitControls) => {
    const s = sim.current;
    tween.current.t = transitionSeconds(s) === 0 ? 1 : 0;
    tween.current.fromPos.copy(camera.position);
    tween.current.fromTarget.copy(controls.target);
    tween.current.key = modeKey(s);
    offset.current.copy(focusesEarth(s) ? EARTH_OFFSET : HELIO_OFFSET).multiplyScalar(fitAspect(aspectRef.current));
    pan.current.set(0, 0, 0);
  };

  useEffect(() => {
    const { camera, gl } = get();
    const c = new OrbitControls(camera, gl.domElement);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.minDistance = 3;
    c.maxDistance = 560;
    c.rotateSpeed = 0.6;
    c.zoomSpeed = 0.9;
    // First mount: no move, start where the mode starts.
    offset.current.copy(HELIO_OFFSET).multiplyScalar(fitAspect(aspectRef.current));
    camera.position.copy(offset.current);
    c.target.set(0, 0, 0);
    tween.current.key = modeKey(sim.current);
    controlsRef.current = c;
    return () => {
      c.dispose();
      controlsRef.current = null;
    };
  }, [get, sim]);

  useEffect(() => {
    if (resetToken && controlsRef.current) startMove(get().camera, controlsRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetToken]);

  useFrame(({ camera }, dt) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const s = sim.current;
    const f = frame.current;
    if (modeKey(s) !== tween.current.key) startMove(camera, controls);

    const { focus, pos, target } = scratch.current;
    if (s.view === "observe") {
      // On the Earth's surface at the point facing the Moon, just above the air, looking at the Moon.
      const r = visualScale(s.bodySize).earthRadius;
      pos.subVectors(f.moon, f.earth).normalize().multiplyScalar(r * 1.16).add(f.earth);
      target.copy(f.moon);
    } else {
      focus.copy(focusesEarth(s) ? f.earth : f.sun);
      target.copy(focus).add(pan.current);
      pos.copy(target).add(offset.current);
    }

    const tw = tween.current;
    if (tw.t < 1) {
      tw.t = Math.min(1, tw.t + dt / Math.max(transitionSeconds(s), 1e-3));
      const e = ease(tw.t);
      camera.position.lerpVectors(tw.fromPos, pos, e);
      controls.target.lerpVectors(tw.fromTarget, target, e);
      camera.up.set(0, 1, 0);
      camera.lookAt(controls.target);
      controls.enabled = false;
      return;
    }

    if (s.view === "observe") {
      controls.enabled = false;
      camera.position.copy(pos);
      controls.target.copy(target);
      camera.up.set(0, 1, 0);
      camera.lookAt(target);
      return;
    }

    controls.enabled = true;
    controls.target.copy(target);
    camera.position.copy(pos);
    controls.update(dt);
    offset.current.subVectors(camera.position, controls.target);
    pan.current.subVectors(controls.target, focus);
  });

  return null;
}
