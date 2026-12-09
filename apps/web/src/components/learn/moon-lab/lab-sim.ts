/**
 * The lab's live state, held in one mutable object so the render loop can read
 * and advance it every frame without React re-rendering anything. React owns
 * only the controls; they write here, and readouts poll from here.
 */
import * as THREE from "three";
import { labStateAt, type Frame, type LabState, type Vec3 } from "@vedic-patro/domain/learn/moon-lab";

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
