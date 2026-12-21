// Nebula photo loading the sky scenes share (web and app).
import * as THREE from "three";

export type NebulaLoadState = "idle" | "loading" | "ready";

/**
 * How many photographs may be in the air at once.
 *
 * The point of loading these lazily is that the reader waits for the few
 * images actually in front of them, not for the catalogue. Without a cap,
 * one press of zoom-in can put every image that clears
 * {@link nebulaReveal} into flight in a single frame — which is the whole
 * download again, just started later. Three at a time keeps the ones in
 * the centre of the view arriving in seconds, and the rest queue behind
 * them: an entry that is turned away here stays `idle`, so the next frame
 * asks again and it starts as soon as a slot frees.
 */
const NEBULA_MAX_CONCURRENT_LOADS = 3;

let nebulaLoadsInFlight = 0;

/** Start a nebula photo download if a slot is free; `manager` keeps it off the default loading overlay. */
export function loadNebulaTexture(
  entry: { url: string; material: THREE.SpriteMaterial; loadState: NebulaLoadState },
  manager?: THREE.LoadingManager,
) {
  if (entry.loadState !== "idle") return;
  if (nebulaLoadsInFlight >= NEBULA_MAX_CONCURRENT_LOADS) return;
  entry.loadState = "loading";
  nebulaLoadsInFlight += 1;
  new THREE.TextureLoader(manager).load(
    entry.url,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      entry.material.map = tex;
      entry.material.needsUpdate = true;
      entry.loadState = "ready";
      nebulaLoadsInFlight = Math.max(0, nebulaLoadsInFlight - 1);
    },
    undefined,
    () => {
      /* Left at "loading" on purpose: a failed image is simply never
         drawn, rather than retried on every frame it happens to be in
         view. The slot is still given back, or a handful of broken files
         would eventually stall every later load. */
      nebulaLoadsInFlight = Math.max(0, nebulaLoadsInFlight - 1);
    },
  );
}

/** Angular glow of a background star, by magnitude. */
export function starGlowDeg(mag: number): number {
  return 0.3 * Math.pow(10, -Math.max(mag, -1.5) / 6);
}

/** Label size of a Vedic constellation star, by magnitude. */
export function vedicStarSize(mag: number): number {
  return Math.max(7, Math.min(20, 13.5 - mag * 1.7));
}
