/**
 * The lab's live state, held in one mutable object so the render loop can read
 * and advance it every frame without React re-rendering anything. React owns
 * only the controls; they write here, and readouts poll from here.
 */
import * as THREE from "three";
import { labStateAt, type Frame, type LabState, type Vec3 } from "@vedic-patro/domain/learn/moon-lab";
import { NO_LAYERS, type LabLayers, type LabPreset, type LabStep } from "@vedic-patro/domain/learn/lab-scenes";

export type LabView = "overview" | "observe";

export type LabSim = {
  /** Simulation day (day 0 is a new moon); independent of wall-clock time. */
  day: number;
  playing: boolean;
  /** Simulated days per real second; negative runs time backwards. */
  speed: number;
  frame: Frame;
  /** 0 = Sun at the origin, 1 = Earth at the origin; eased toward `frame`. */
  blend: number;
  view: LabView;
  followEarth: boolean;
  orbits: boolean;
  labels: boolean;
  tilt: boolean;
  stars: boolean;
  bodySize: number;
  reducedMotion: boolean;
  /** Belts, sightlines and the tithi arc a page step asks for. */
  layers: LabLayers;
  /** Camera preset of the current page step; null for the free lab's own poses. */
  cameraPreset: LabPreset | null;
  /** Bumped to make the camera glide to the current preset again. */
  cameraToken: number;
  /** Pending zoom from the +/− buttons, as a distance factor; the camera consumes it. */
  zoomRequest: number;
  /** A page step playing: time follows its walks until it ends or the reader takes over. */
  script: LabScript | null;
};

export type LabScript = {
  active: boolean;
  elapsed: number;
  startDay: number;
  walks: LabStep["walks"];
  /** Seconds after which the step is done and the reader has the controls. */
  end: number;
};

export function newLabSim(reducedMotion: boolean): LabSim {
  return {
    day: 0,
    playing: !reducedMotion,
    speed: 1,
    frame: "helio",
    blend: 0,
    view: "overview",
    followEarth: false,
    orbits: true,
    labels: true,
    tilt: true,
    stars: true,
    bodySize: 1,
    reducedMotion,
    layers: NO_LAYERS,
    cameraPreset: null,
    cameraToken: 0,
    zoomRequest: 1,
    script: null,
  };
}

/** Ecliptic (x to the equinox, z to the north pole) → three.js (y up). */
export const toThree = (v: Vec3, out = new THREE.Vector3()) => out.set(v.x, v.z, -v.y);

/** Recomputed once per frame by the scene and shared with every reader in it. */
export type LabFrame = { state: LabState; sun: THREE.Vector3; earth: THREE.Vector3; moon: THREE.Vector3 };

export const emptyLabFrame = (): LabFrame => ({
  state: labStateAt(0),
  sun: new THREE.Vector3(),
  earth: new THREE.Vector3(),
  moon: new THREE.Vector3(),
});

/** Lazy: fetched only when the lab mounts, and cached by the loader after that. */
export const LAB_TEXTURES = ["sun", "earth", "earthclouds", "moon"].map((k) => `${import.meta.env.BASE_URL}sky3d/${k}.jpg`);

/** Seconds a frame or camera change takes to settle (0 under reduced motion). */
export const transitionSeconds = (sim: LabSim) => (sim.reducedMotion ? 0 : 1.4);

/** Where each page-step preset puts the frame and the camera (offset from the focus, before the aspect fit). */
export const LAB_PRESETS: Record<LabPreset, { frame: Frame; offset: [number, number, number] }> = {
  orbit: { frame: "helio", offset: [0, 92, 128] },
  belt: { frame: "helio", offset: [0, 235, 120] },
  sky: { frame: "geo", offset: [0, 235, 120] },
  moon: { frame: "geo", offset: [0, 25, 10] },
  moonSky: { frame: "geo", offset: [0, 235, 120] },
  earth: { frame: "geo", offset: [3, 2.6, 6.8] },
  edge: { frame: "helio", offset: [0, 26, 152] },
};

/** The day a running script puts the clock on, `elapsed` seconds into its step. */
export function scriptDay(sc: LabScript): number {
  let d = sc.startDay;
  for (const w of sc.walks) {
    if (sc.elapsed <= w.from) break;
    const k = Math.min(1, (sc.elapsed - w.from) / Math.max(w.to - w.from, 1e-3));
    d += (w.toDay - d) * k;
    if (k < 1) break;
  }
  return d;
}
