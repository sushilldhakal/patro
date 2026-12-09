/**
 * Small helpers the celestial-sphere scenes share: which parts a page shows,
 * points along curves, in-place line updates, and owned GPU resources.
 */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Line2 } from "three/examples/jsm/lines/Line2.js";
import type { Vec3 } from "@vedic-patro/domain/learn/celestial-sphere";
import type { SphereLayerKey, SphereSim } from "./sphere-sim";

const TAU = Math.PI * 2;

/** Is a part drawn: its stage is current and (if it has one) its layer switch is on. */
export const shows = (s: SphereSim, part: string, layer?: SphereLayerKey) =>
  (s.book.stagesOf[part] ?? []).includes(s.stage) && (layer ? s.layers[layer] : true);

/* ── Geometry helpers ──────────────────────────────────────────────── */

export const flat = (pts: Vec3[], r = 1) => pts.flatMap(([x, y, z]) => [x * r, y * r, z * r]);

/** Points along a parameterised curve. */
export function sample(n: number, f: (t: number) => Vec3, r = 1): number[] {
  const out: Vec3[] = [];
  for (let i = 0; i <= n; i++) out.push(f(i / n));
  return flat(out, r);
}

export const circleXY = (r: number, n = 192) => sample(n, (t) => [Math.cos(t * TAU), Math.sin(t * TAU), 0], r);

/**
 * Rewrites a line's points in place (same point count), so a line that moves
 * every drag or frame reuses its GPU buffer instead of leaking a new one.
 */
export function setLine(lines: Line2[], pts: number[]) {
  const segs = pts.length / 3 - 1;
  for (const l of lines) {
    const attr = l.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute | undefined;
    const arr = attr?.data.array as Float32Array | undefined;
    if (!attr || !arr || arr.length !== segs * 6) {
      l.geometry.setPositions(pts);
      continue;
    }
    for (let i = 0; i < segs; i++) for (let k = 0; k < 6; k++) arr[i * 6 + k] = pts[i * 3 + k]!;
    attr.data.needsUpdate = true;
  }
}

/** Zeroed points for a line that is filled in later through {@link setLine}. */
export const blank = (segments: number) => new Array<number>((segments + 1) * 3).fill(0);

export function useDisposable<T extends { dispose: () => void }>(make: () => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(() => make(), []);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

export function glowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "white");
  grad.addColorStop(0.25, "rgba(255,255,255,0.45)"); // design-ok: alpha ramp of a mask, tinted by the sprite colour
  grad.addColorStop(1, "rgba(255,255,255,0)"); // design-ok
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

