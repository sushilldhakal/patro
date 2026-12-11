/**
 * How the reader turns and zooms the 3D view. The scene's camera rig only
 * needs this much of three's OrbitControls; the website uses OrbitControls
 * itself (mouse, wheel, touch on a DOM canvas), the app a touch controller
 * of its own (a native view has no DOM events for OrbitControls to read).
 */
import { createContext, useContext } from "react";
import type * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type SphereControls = {
  /** What the camera circles and looks at. */
  target: THREE.Vector3;
  enabled: boolean;
  minDistance: number;
  maxDistance: number;
  /** Applies the reader's pending turn and zoom to the camera; called every frame. */
  update: () => void;
  dispose: () => void;
  /** `start`: the reader began a drag (the rig stops its own camera glide). */
  onStart: (fn: () => void) => () => void;
};

export type MakeSphereControls = (camera: THREE.Camera, gl: THREE.WebGLRenderer) => SphereControls;

/** OrbitControls on the renderer's DOM canvas, tuned as the Learn scenes want it. */
export const orbitControls: MakeSphereControls = (camera, gl) => {
  const c = new OrbitControls(camera, gl.domElement);
  c.enableDamping = true;
  c.dampingFactor = 0.08;
  c.rotateSpeed = 0.7;
  c.zoomSpeed = 0.8;
  return {
    target: c.target,
    get enabled() {
      return c.enabled;
    },
    set enabled(v: boolean) {
      c.enabled = v;
    },
    get minDistance() {
      return c.minDistance;
    },
    set minDistance(v: number) {
      c.minDistance = v;
    },
    get maxDistance() {
      return c.maxDistance;
    },
    set maxDistance(v: number) {
      c.maxDistance = v;
    },
    update: () => void c.update(),
    dispose: () => c.dispose(),
    onStart: (fn) => {
      c.addEventListener("start", fn);
      return () => c.removeEventListener("start", fn);
    },
  };
};

const ControlsContext = createContext<MakeSphereControls>(orbitControls);
/** The app passes its touch controller here (inside the Canvas); the website needs nothing. */
export const SphereControlsProvider = ControlsContext.Provider;
export const useSphereControlsFactory = () => useContext(ControlsContext);
