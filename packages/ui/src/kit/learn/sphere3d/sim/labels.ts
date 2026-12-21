/**
 * The names and toolbar choices both Learn 3D shells (website `SphereViewport`,
 * app `SphereStage`) draw over the shared scene: one list, so the two cannot drift.
 */
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import { SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { SPHERE_COLORS, type SphereLayerKey } from "./sphere-sim";

// U+FE0E asks for the text glyph, not the emoji picture.
export const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"].map((g) => `${g}︎`);

export const SPHERE_SPEEDS: { value: number; label: Bi }[] = [
  { value: 1, label: SPHERE_UI.speedReal },
  { value: 60, label: SPHERE_UI.speedMinute },
  { value: 600, label: SPHERE_UI.speedTen },
  { value: 3600, label: SPHERE_UI.speedHour },
  { value: 14400, label: SPHERE_UI.speedFour },
  { value: 432000, label: SPHERE_UI.speedWeek },
];

export const SPHERE_LAYER_KEYS: { key: SphereLayerKey; label: Bi }[] = [
  { key: "earthEquator", label: SPHERE_UI.earthEquator },
  { key: "celestialEquator", label: SPHERE_UI.celestialEquator },
  { key: "axis", label: SPHERE_UI.axis },
  { key: "poles", label: SPHERE_UI.poles },
  { key: "planes", label: SPHERE_UI.planes },
  { key: "ecliptic", label: SPHERE_UI.ecliptic },
  { key: "grid", label: SPHERE_UI.grid },
  { key: "earthGrid", label: SPHERE_UI.earthGrid },
  { key: "horizon", label: SPHERE_UI.horizon },
  { key: "labels", label: SPHERE_UI.labels },
  { key: "starNames", label: SPHERE_UI.starNames },
];

export type LabelOpts = { layer?: SphereLayerKey; strong?: boolean; dim?: boolean; lift?: boolean };

const C = SPHERE_COLORS;
/** The scene's fixed names: id (the scene places it by this; its text is `SPHERE_UI[id]`), colour, options. The lagna label carries a live readout, so each shell draws it. */
export const SPHERE_LABELS: [id: keyof typeof SPHERE_UI, color: string, opts?: LabelOpts][] = [
  ["ncp", C.axis],
  ["scp", C.axis],
  ["axis", C.axis],
  ["zenith", C.horizon, { strong: true }],
  ["nadir", C.horizon],
  ["north", C.horizon, { strong: true }],
  ["east", C.lagna, { strong: true }],
  ["south", C.horizon, { strong: true }],
  ["west", C.horizon, { strong: true }],
  ["horizon", C.horizon],
  ["meridian", C.meridian],
  ["observer", C.horizon, { strong: true }],
  ["celestialEquator", C.celestialEquator],
  ["earthEquator", C.earthEquator],
  ["primeMeridian", C.marker],
  ["ecliptic", C.ecliptic],
  ["vernal", C.celestialEquator, { strong: true }],
  ["autumnal", C.celestialEquator],
  ["summer", C.ecliptic],
  ["winter", C.ecliptic],
  ["tilt", C.sun, { strong: true, dim: false }],
  ["nep", C.ecliptic],
  ["sep", C.ecliptic],
  ["sun", C.sun, { strong: true }],
  ["marker", C.marker, { strong: true, dim: false, lift: true }],
];
