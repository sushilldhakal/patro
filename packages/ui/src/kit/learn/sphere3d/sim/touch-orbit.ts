/**
 * A camera controller with the website's OrbitControls contract (turn about a
 * target, pinch to zoom, damped) for views with no DOM pointer events: the app
 * feeds it from a `PanResponder` (apps/mobile/components/learn/sphere/touch-orbit.ts).
 *
 * The scene's camera rig moves the camera and the target itself (stage poses,
 * riding with the orbiting Earth); like OrbitControls, `update` re-reads the
 * camera's offset from the target every frame and applies only the reader's
 * pending turn and zoom on top of it.
 */
import * as THREE from "three";
import type { SphereControls } from "./controls";

const DAMPING = 0.08;
/** Radians of turn per pixel dragged, for a view this many pixels tall (OrbitControls' 2π/height × rotateSpeed 0.7). */
const turnPerPx = (height: number) => ((2 * Math.PI) / Math.max(1, height)) * 0.7;
const EPS = 1e-6;

export class TouchOrbit implements SphereControls {
  target = new THREE.Vector3();
  enabled = true;
  minDistance = 0;
  maxDistance = Infinity;
  private dTheta = 0;
  private dPhi = 0;
  private scale = 1;
  private readonly offset = new THREE.Vector3();
  private readonly spherical = new THREE.Spherical();
  private readonly starts = new Set<() => void>();

  constructor(private readonly camera: THREE.Camera) {}

  /** A finger went down on the view. */
  begin() {
    if (!this.enabled) return;
    for (const f of this.starts) f();
  }

  /** A drag of (dx, dy) pixels on a view `height` pixels tall. */
  turn(dx: number, dy: number, height: number) {
    if (!this.enabled) return;
    const k = turnPerPx(height);
    this.dTheta -= dx * k;
    this.dPhi -= dy * k;
  }

  /** Multiply the distance to the target (below 1 moves in). */
  zoom(factor: number) {
    if (!this.enabled || !Number.isFinite(factor) || factor <= 0) return;
    this.scale *= factor;
  }

  update() {
    const o = this.offset.copy(this.camera.position).sub(this.target);
    const s = this.spherical.setFromVector3(o);
    s.theta += this.dTheta * DAMPING;
    s.phi = THREE.MathUtils.clamp(s.phi + this.dPhi * DAMPING, EPS, Math.PI - EPS);
    s.radius = THREE.MathUtils.clamp(s.radius * this.scale, this.minDistance, this.maxDistance);
    this.dTheta *= 1 - DAMPING;
    this.dPhi *= 1 - DAMPING;
    this.scale = 1;
    o.setFromSpherical(s);
    this.camera.position.copy(this.target).add(o);
    this.camera.lookAt(this.target);
  }

  dispose() {
    this.starts.clear();
  }

  onStart(fn: () => void) {
    this.starts.add(fn);
    return () => {
      this.starts.delete(fn);
    };
  }
}
