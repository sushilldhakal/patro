/**
 * The lab's 3D scene. One driver advances simulation time and computes the
 * frame from the shared model; every body, line, label and the camera read
 * that one frame, so all views agree by construction.
 */
import { useRef, type MutableRefObject } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { frameOrigin, labStateAt, toVisual, visualScale } from "@vedic-patro/domain/learn/moon-lab";
import { LabEarth, LabMoon, LabStars, LabSun } from "./LabBodies";
import { LabOrbitPaths } from "./LabOrbitPaths";
import { LabCamera } from "./LabCamera";
import { LAB_TEXTURES, scriptDay, toThree, transitionSeconds, type LabFrame, type LabSim } from "./lab-sim";
import { LabBelts } from "./LabBelts";


/** DOM elements the scene moves every frame (labels ride over the canvas as real type). */
export type LabOverlay = {
  sun: HTMLElement | null;
  earth: HTMLElement | null;
  moon: HTMLElement | null;
  sunPointer: HTMLElement | null;
  sunArrow: HTMLElement | null;
  /** Arrow beside the Moon's disc showing where its light comes from. */
  sunlight: HTMLElement | null;
};

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Simulation controller: advances the clock by real frame time and recomputes the frame. */
function LabDriver({ sim, frame }: { sim: MutableRefObject<LabSim>; frame: MutableRefObject<LabFrame> }) {
  useFrame((_, rawDt) => {
    // A tab that was hidden returns with a huge delta; cap it so the sky does not leap.
    const dt = Math.min(rawDt, 0.1);
    const sc = sim.current.script;
    if (sc?.active) {
      // A page step drives the clock along its walks; afterwards the reader has it.
      sc.elapsed += dt;
      sim.current.day = scriptDay(sc);
      if (sc.elapsed >= sc.end) sc.active = false;
    } else if (sim.current.playing) sim.current.day += sim.current.speed * dt;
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

    // Sunlight beside the Moon, in screen space so it never lies across the disc.
    const light = o.sunlight;
    if (light) {
      const sep = f.state.separation;
      const on = s.view === "observe" && sep > 25 && sep < 155;
      light.style.opacity = on ? "1" : "0";
      if (on) {
        v.copy(f.moon).project(camera);
        const mx = ((v.x + 1) / 2) * size.width;
        const my = ((1 - v.y) / 2) * size.height;
        v.copy(f.moon).addScaledVector(up, scale.moonRadius).project(camera);
        const rPx = Math.abs(((1 - v.y) / 2) * size.height - my);
        v.copy(f.sun).project(camera);
        const flip = v.z > 1 ? -1 : 1;
        const sx = ((flip * v.x + 1) / 2) * size.width - mx;
        const sy = ((1 - flip * v.y) / 2) * size.height - my;
        const a = Math.atan2(sy, sx);
        const dist = rPx + 46;
        light.style.transform = `translate(${mx + Math.cos(a) * dist}px, ${my + Math.sin(a) * dist}px) translate(-50%, -50%) rotate(${a + Math.PI}rad)`;
      }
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
  rashiNames,
  nakshatraNames,
}: {
  sim: MutableRefObject<LabSim>;
  frame: MutableRefObject<LabFrame>;
  overlay: MutableRefObject<LabOverlay>;
  resetToken: number;
  rashiNames: readonly string[];
  nakshatraNames: readonly string[];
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
      <LabBelts frame={frame} sim={sim} rashiNames={rashiNames} nakshatraNames={nakshatraNames} />
      <LabCamera frame={frame} sim={sim} resetToken={resetToken} />
      <LabLabels frame={frame} sim={sim} overlay={overlay} />
    </>
  );
}
