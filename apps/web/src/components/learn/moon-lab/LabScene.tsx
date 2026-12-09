/**
 * The lab's 3D scene. One driver advances simulation time and computes the
 * frame from the shared model; every body, line, label and the camera read
 * that one frame, so all views agree by construction.
 */
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { frameOrigin, labStateAt, toVisual, visualScale } from "@vedic-patro/domain/learn/moon-lab";
import { illustration } from "@vedic-patro/design-tokens";
import { LabEarth, LabMoon, LabStars, LabSun } from "./LabBodies";
import { LabOrbitPaths } from "./LabOrbitPaths";
import { LabCamera } from "./LabCamera";
import { LAB_TEXTURES, toThree, transitionSeconds, type LabFrame, type LabSim } from "./lab-sim";


/** DOM elements the scene moves every frame (labels ride over the canvas as real type). */
export type LabOverlay = {
  sun: HTMLElement | null;
  earth: HTMLElement | null;
  moon: HTMLElement | null;
  sunPointer: HTMLElement | null;
  sunArrow: HTMLElement | null;
};

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Simulation controller: advances the clock by real frame time and recomputes the frame. */
function LabDriver({ sim, frame }: { sim: MutableRefObject<LabSim>; frame: MutableRefObject<LabFrame> }) {
  useFrame((_, rawDt) => {
    // A tab that was hidden returns with a huge delta; cap it so the sky does not leap.
    const dt = Math.min(rawDt, 0.1);
    if (sim.current.playing) sim.current.day += sim.current.speed * dt;
    const goal = sim.current.frame === "geo" ? 1 : 0;
    const T = transitionSeconds(sim.current);
    const b = sim.current.blend;
    sim.current.blend = T === 0 ? goal : goal > b ? Math.min(goal, b + dt / T) : Math.max(goal, b - dt / T);

    const state = labStateAt(sim.current.day);
    const scale = visualScale(sim.current.bodySize);
    const origin = frameOrigin(state, smooth(sim.current.blend));
    frame.current.state = state;
    toThree(toVisual(state, "sun", scale, origin), frame.current.sun);
    toThree(toVisual(state, "earth", scale, origin), frame.current.earth);
    toThree(toVisual(state, "moon", scale, origin), frame.current.moon);
  }, -1);
  return null;
}

/** In observation mode, an arrow beside the Moon showing which way sunlight travels. */
function LabSunlight({ sim, frame }: { sim: MutableRefObject<LabSim>; frame: MutableRefObject<LabFrame> }) {
  const arrow = useMemo(() => new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, illustration.amber70, 0.25, 0.14), []);
  useEffect(() => () => arrow.dispose(), [arrow]);
  const ref = useRef<THREE.ArrowHelper>(null);
  const dirRef = useRef(new THREE.Vector3());
  useFrame(() => {
    const s = sim.current;
    const f = frame.current;
    const a = ref.current;
    if (!a) return;
    a.visible = s.view === "observe";
    if (!a.visible) return;
    const r = visualScale(s.bodySize).moonRadius;
    const dir = dirRef.current.subVectors(f.moon, f.sun).normalize();
    // Start upstream of the Moon so the head stops at its sunlit limb.
    a.position.copy(f.moon).addScaledVector(dir, -r * 5.4);
    a.setDirection(dir);
    a.setLength(r * 3.6, r * 0.6, r * 0.35);
  });
  return <primitive ref={ref} object={arrow} />;
}

/** Projects each body to the screen and moves its label; points to the Sun when it is out of view. */
function LabLabels({
  sim,
  frame,
  overlay,
}: {
  sim: MutableRefObject<LabSim>;
  frame: MutableRefObject<LabFrame>;
  overlay: MutableRefObject<LabOverlay>;
}) {
  const vRef = useRef(new THREE.Vector3());
  const upRef = useRef(new THREE.Vector3());
  useFrame(({ camera, size }) => {
    const s = sim.current;
    const f = frame.current;
    const o = overlay.current;
    const v = vRef.current;
    const up = upRef.current;
    const scale = visualScale(s.bodySize);
    const bodies = [
      ["sun", f.sun, scale.sunRadius],
      ["earth", f.earth, scale.earthRadius],
      ["moon", f.moon, scale.moonRadius],
    ] as const;
    // Screen-up in world space, so each label sits just above its body's top edge.
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const [key, pos, radius] of bodies) {
      const el = o[key];
      if (!el) continue;
      v.copy(pos).addScaledVector(up, radius * 1.15).project(camera);
      const show = s.labels && !(key === "earth" && s.view === "observe") && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      el.style.opacity = show ? "1" : "0";
      if (show) el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -120%)`;
    }

    const ptr = o.sunPointer;
    if (!ptr) return;
    v.copy(f.sun).project(camera);
    const behind = v.z > 1;
    const x = behind ? -v.x : v.x;
    const y = behind ? -v.y : v.y;
    const inView = !behind && Math.abs(x) < 0.92 && Math.abs(y) < 0.92;
    const showPtr = s.view === "observe" && !inView;
    ptr.style.opacity = showPtr ? "1" : "0";
    if (!showPtr) return;
    const k = 0.84 / Math.max(Math.abs(x), Math.abs(y), 1e-6);
    ptr.style.transform = `translate(${((x * k + 1) / 2) * size.width}px, ${((1 - y * k) / 2) * size.height}px) translate(-50%, -50%)`;
    if (overlay.current.sunArrow) overlay.current.sunArrow.style.transform = `rotate(${Math.atan2(-y, x)}rad)`;
  });
  return null;
}

export default function LabScene({
  sim,
  frame,
  overlay,
  resetToken,
}: {
  sim: MutableRefObject<LabSim>;
  frame: MutableRefObject<LabFrame>;
  overlay: MutableRefObject<LabOverlay>;
  resetToken: number;
}) {
  const [sunMap, earthMap, cloudMap, moonMap] = useLoader(THREE.TextureLoader, LAB_TEXTURES) as THREE.Texture[];
  const textures = useRef({ sunMap, earthMap, moonMap });
  const prepared = useRef(false);
  useFrame(({ gl }) => {
    if (prepared.current) return;
    prepared.current = true;
    const a = Math.min(8, gl.capabilities.getMaxAnisotropy());
    for (const t of Object.values(textures.current)) {
      t!.colorSpace = THREE.SRGBColorSpace;
      t!.anisotropy = a;
      t!.needsUpdate = true;
    }
  }, -2);

  return (
    <>
      <LabDriver sim={sim} frame={frame} />
      {/* Faint fill so the night sides read as dark, not as holes (earthshine is about this dim). */}
      <ambientLight intensity={0.04} />
      <LabStars sim={sim} />
      <LabSun frame={frame} sim={sim} map={sunMap!} />
      <LabEarth frame={frame} sim={sim} map={earthMap!} clouds={cloudMap!} />
      <LabMoon frame={frame} sim={sim} map={moonMap!} />
      <LabOrbitPaths frame={frame} sim={sim} />
      <LabSunlight frame={frame} sim={sim} />
      <LabCamera frame={frame} sim={sim} resetToken={resetToken} />
      <LabLabels frame={frame} sim={sim} overlay={overlay} />
    </>
  );
}
