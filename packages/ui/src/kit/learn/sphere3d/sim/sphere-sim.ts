/**
 * The celestial-sphere page's live state: one mutable object the render loop
 * reads and advances every frame, so playing the sky never re-renders React.
 * The page's controls write here; its readouts poll from here.
 */
import type * as THREE from "three";
import { illustration } from "@vedic-patro/design-tokens";
import type { SphereStage } from "@vedic-patro/domain/learn/celestial-sphere-copy";

export type SphereLayerKey =
  | "earthEquator"
  | "celestialEquator"
  | "axis"
  | "poles"
  | "planes"
  | "ecliptic"
  | "grid"
  | "earthGrid"
  | "horizon"
  | "labels"
  | "starNames"
  | "constellations"
  | "zodiacBelt"
  | "trails"
  | "orbits"
  | "seasons"
  | "sunlight"
  | "terminator"
  | "equinox"
  | "stellar";

/**
 * What one page draws: which stages show each part of the shared model, and
 * where the camera stands for each stage (three.js coordinates).
 */
export type SphereBook = {
  stagesOf: Record<string, readonly number[]>;
  poses: Record<number, [number, number, number]>;
  /** Camera per stage while the page's own space scene is shown (relative to `focus`). */
  spacePoses?: Record<number, [number, number, number]>;
};

export type SphereSim = {
  book: SphereBook;
  stage: number;
  /** Simulated instant, UTC ms. */
  timeMs: number;
  playing: boolean;
  /** Simulated seconds per real second. */
  speed: number;
  lat: number;
  /** East-positive. */
  lon: number;
  /** Minutes east of UTC, for the clock the reader sees. */
  tzMin: number;
  /** "stars": the stars hold still and the Earth turns; "ground": the Earth holds still and the sky turns. */
  view: "stars" | "ground";
  coord: "equatorial" | "ecliptic";
  zodiac: "tropical" | "sidereal";
  layers: Record<SphereLayerKey, boolean>;
  /** The draggable marker, RA/Dec in deg (fixed to the stars). */
  marker: { ra: number; dec: number };
  /** Bumped whenever the marker moves, so the arcs rebuild only then. */
  markerVersion: number;
  dragging: boolean;
  reducedMotion: boolean;
  /** Bumped to make the camera glide to the current stage's pose. */
  cameraToken: number;
  /** Pending zoom from the +/− buttons, as a distance factor. */
  zoomRequest: number;
  /** The page's own world-space scene (the Sun-centred orbit) in place of the sphere. */
  space: boolean;
  /** What the camera looks at and follows, world coordinates. */
  focus: [number, number, number];
  /** Turn of the camera about the world's up axis, rad: the camera circles with it (to ride along with the orbiting Earth). */
  heading: number;
};

/** Kathmandu, and Nepal's UTC+5:45. */
export const HOME = { lat: 27.7172, lon: 85.324, tzMin: 345 };

/** Simulated seconds per real second that each stage opens with. */
export const STAGE_SPEED: Record<SphereStage, number> = { 1: 3600, 2: 3600, 3: 432000, 4: 3600, 5: 3600, 6: 600 };

export function newSphereSim(reducedMotion: boolean, book: SphereBook = CELESTIAL_BOOK): SphereSim {
  return {
    book,
    stage: 1,
    timeMs: Date.now(),
    playing: !reducedMotion,
    speed: STAGE_SPEED[1],
    ...HOME,
    view: "ground",
    coord: "equatorial",
    zodiac: "sidereal",
    layers: {
      earthEquator: true,
      celestialEquator: true,
      axis: true,
      poles: true,
      planes: true,
      ecliptic: true,
      grid: true,
      earthGrid: true,
      horizon: true,
      labels: true,
      starNames: true,
      constellations: true,
      zodiacBelt: true,
      trails: true,
      orbits: false,
      seasons: true,
      sunlight: true,
      terminator: true,
      equinox: true,
      stellar: true,
    },
    marker: { ra: 330, dec: 22 },
    markerVersion: 0,
    dragging: false,
    reducedMotion,
    cameraToken: 0,
    zoomRequest: 1,
    space: false,
    focus: [0, 0, 0],
    heading: 0,
  };
}

/** Which stages draw each part of the model; a layer switch can still hide it. */
export const STAGES_OF: Record<string, readonly SphereStage[]> = {
  horizon: [1, 6],
  observer: [1, 6],
  poles: [1, 2, 3, 4, 5, 6],
  axis: [2, 3, 4, 5, 6],
  earthEquator: [2, 3, 4],
  celestialEquator: [2, 3, 4, 5, 6],
  eqPlane: [2, 3],
  ecliptic: [3, 4, 5, 6],
  eclPlane: [3],
  eclPoints: [3, 4, 5, 6],
  sun: [3, 6],
  tilt: [3, 5],
  grid: [4, 5],
  earthGrid: [4],
  marker: [4, 5],
  brightStars: [2, 4, 5],
  zodiac: [6],
  meridian: [6],
  lagna: [6],
};

/** The celestial-sphere page's book. */
export const CELESTIAL_BOOK: SphereBook = {
  stagesOf: STAGES_OF,
  poses: {
    // Ground view (zenith up, east +x, south +z): from the south, a little above the horizon.
    1: [7, 5.5, 15],
    2: [14, 3.2, 9],
    3: [7, 10, 13.5],
    4: [12, 5, 11],
    5: [12, 5, 11],
    // Ground view: from the south-south-east and above, so the eastern horizon (where the lagna rises) is in front, right of the Earth.
    6: [5.5, 7, 15],
  },
};

/** Per-frame astronomy the scene's parts share (computed once by the driver). */
export type SphereFrame = {
  gmst: number;
  lst: number;
  eps: number;
  sunLon: number;
  ayanamsha: number;
  asc: number | null;
};

/**
 * Where a label is drawn: each app's text node behind one small interface
 * (a DOM element on the website, a native view in the app). The scene calls
 * `place` every frame with the label's opacity and its anchor in canvas pixels.
 */
export type LabelSink = {
  /** The layer switch that hides it (besides the master "labels" switch). */
  layer?: SphereLayerKey;
  /** Stays bright on the sphere's far side. */
  noDim?: boolean;
  /** Sits above its point instead of centred on it. */
  lift?: boolean;
  place: (alpha: number, x: number, y: number) => void;
};

/** Label anchors and where each is drawn, joined by id; the scene moves each label every frame. */
export type LabelRegistry = Map<string, { obj?: THREE.Object3D | null; el?: LabelSink | null }>;

/** Radius of the celestial sphere in scene units (the Earth's radius is 1). */
export const R = 6;

/** A point on a sphere of radius `r` from ecliptic longitude/latitude in degrees. */
export const ecl = (lon: number, lat: number, r = R): [number, number, number] => {
  const d = Math.PI / 180;
  return [Math.cos(lat * d) * Math.cos(lon * d) * r, Math.cos(lat * d) * Math.sin(lon * d) * r, Math.sin(lat * d) * r];
};

export const SPHERE_COLORS = {
  celestialEquator: illustration.sky68,
  ecliptic: illustration.amber70,
  earthEquator: illustration.green66,
  horizon: illustration.orange53c,
  meridian: illustration.green70,
  grid: illustration.sky67,
  axis: illustration.sky91,
  marker: illustration.pink70,
  lagna: illustration.red71,
  zodiacA: illustration.amber70,
  zodiacB: illustration.teal55,
  sun: illustration.amber92,
};
