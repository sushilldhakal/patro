/**
 * A short way to write a page's guided tour.
 *
 * Every Learn page has one tour on the shared scene. A tour is a few scenes;
 * a scene is a camera and a set of layers, the motion that plays in it, and
 * the narration lines read under it. The lines are timed one after another,
 * so a scene is written as what it says rather than as a list of timestamps,
 * and its keys are made from the page and scene ids.
 *
 * The narration is what makes a silent tour teach: only the day tour has a
 * recorded voice.
 */

import { cam, chapterState, kf, type Captions, type Chapter, type ChapterSimState } from "./chapter-kit";

type Bi = { ne: string; en: string };
type State = Partial<ChapterSimState>;

/* A twelve-day toy year: a real 365-day year turns the globe into a flicker. */
export const SOLAR_DAYS = 12;
const E = 0.0167;
export const TILT = 23.439;

/** Sidereal months in a year, and the year-fractions of the two months. */
const MOON_LAPS = 365.256363 / 27.321661;
export const SIDEREAL = 1 / MOON_LAPS;
export const SYNODIC = 1 / (MOON_LAPS - 1);
/** The first new moon of the scene's year (see `MOON_ANCHOR_FROM_MESHA` in the scenes). */
export const NEW_MOON = (1 - 189.25 / 360) / (MOON_LAPS - 1);
/** One rashi, as a fraction of the lap. Orbital position 0 is the start of मेष. */
export const SIGN = 1 / 12;
/** One nakshatra, as a fraction of the lap. */
export const NAKSHATRA = 1 / 27;

const QUIET: State = {
  solarDaysPerYear: SOLAR_DAYS,
  eccentricity: E,
  tiltDeg: TILT,
  primeMeridian: false,
  solarClock: false,
  meanClock: false,
  siderealClock: false,
};

/** The cameras the tours are told from. */
export const VIEW = {
  /** Above the Sun: the Earth's whole path. */
  orbit: { cameraTarget: "meanSun", planetOrbit: true, trueSun: true, ...cam(0, 40, 8, 26) },
  /** Above the Sun with the rashi belt round it. */
  belt: { cameraTarget: "meanSun", planetOrbit: true, trueSun: true, rashiBelt: true, sightline: true, hud: true, ...cam(0, 46, 14, 12) },
  /** On the Earth: the belt is the sky, the line through the Sun names the rashi. */
  sky: { cameraTarget: "planet", planetOrbit: false, trueSun: true, rashiBelt: true, sightline: true, hud: true, ...cam(0, 24, 20, 13) },
  /** The Earth, the Moon and the Sun together. */
  moon: { cameraTarget: "planet", planetOrbit: false, trueSun: true, moon: true, sightline: true, moonSightline: true, moonHud: true, moonPhases: true, ...cam(0, 60, 0.5, 32) },
  /** The Moon against the nakshatra belt, seen from the Earth. */
  moonSky: { cameraTarget: "planet", planetOrbit: false, trueSun: true, moon: true, nakshatraBelt: true, moonSightline: true, hud: true, ...cam(0, 24, 20, 13) },
  /** Close on the turning Earth. */
  earth: { cameraTarget: "planet", planetOrbit: false, trueSun: true, axis: true, primeMeridian: true, ...cam(6, 24, 16, 55) },
  /** Low across the orbit, so the Sun's climb north and south shows. */
  edge: { cameraTarget: "meanSun", planetOrbit: true, trueSun: true, axis: true, sightline: true, ...cam(0, 22, 24, 34) },
} satisfies Record<string, State>;

export type Scene = {
  id: string;
  title: Bi;
  /** Heading the scene is listed under in the chapter menu. */
  part?: Bi;
  view: State;
  /** Where the year stands when the scene opens. */
  at?: number;
  /** Read one after another; each stays up for `gap` seconds. */
  lines: Bi[];
  gap?: number;
  /** `[toPosition, fromSecond, toSecond]` — the Earth walks its orbit. */
  walk?: [number, number, number][];
  /** `[secondsIn, state]` — layers, cameras, overlays switched mid-scene. */
  set?: [number, State][];
  /** `[secondsIn, state, overSeconds]` — an eased camera move. */
  glide?: [number, State, number][];
};

export type Tour = {
  chapters: Chapter[];
  captions: Captions;
  titleKey: string;
  subtitleKey: string;
  /** The scenes as written, for players that read them directly (the website's 3D lab). */
  scenes: Scene[];
}

const s = (n: number) => `${n}s`;

/** Build a page's tour from its scenes. Keys are `<page>.<scene>.*`. */
export function tour(page: string, title: Bi, subtitle: Bi, scenes: Scene[]): Tour {
  const captions: Captions = { [`${page}.title`]: title, [`${page}.subtitle`]: subtitle };
  const chapters = scenes.map((scene): Chapter => {
    const key = `${page}.${scene.id}`;
    captions[`${key}.title`] = scene.title;
    if (scene.part) captions[`${key}.part`] = scene.part;
    const gap = scene.gap ?? 8;
    const frames = [kf({ orbitalPosition: scene.at ?? 0 }, { at: 1, duration: 1 })];
    scene.lines.forEach((line, i) => {
      captions[`${key}.${i + 1}`] = line;
      frames.push(kf({ caption: `${key}.${i + 1}` }, { at: i === 0 ? 1 : s(1 + i * gap), duration: 1 }));
    });
    for (const [to, from, until] of scene.walk ?? []) {
      frames.push(kf({ orbitalPosition: to }, { at: s(until), from: s(from), ease: "linear" }));
    }
    for (const [when, state] of scene.set ?? []) frames.push(kf(state, { at: s(Math.max(when, 1)), duration: 1 }));
    for (const [when, state, over] of scene.glide ?? []) {
      frames.push(kf(state, { at: s(when + over), from: s(when), ease: "quadInOut" }));
    }
    const end = 1 + scene.lines.length * gap;
    frames.push(kf({ handsOff: true }, { at: s(end), duration: 1 }));
    return {
      id: scene.id,
      titleKey: `${key}.title`,
      partKey: scene.part ? `${key}.part` : undefined,
      defaults: chapterState({ ...QUIET, ...scene.view, orbitalPosition: scene.at ?? 0 }),
      frames,
    };
  });
  return { chapters, captions, titleKey: `${page}.title`, subtitleKey: `${page}.subtitle`, scenes };
}

/**
 * Where the Moon is in its month at a point of the toy year, as a fraction:
 * 0 new moon, 0.5 full moon, back to 1. Uses the scene's own anchor, so it
 * agrees with where the Moon is drawn.
 */
export function moonPhaseAt(orbitalPosition: number): number {
  const p = (orbitalPosition - NEW_MOON) / SYNODIC;
  return p - Math.floor(p);
}

/**
 * The lit part of the Moon as an SVG path, seen from the Earth (northern
 * sky: it fills from the right while waxing). Centre `c`, radius `r`.
 */
export function moonLitPath(phase: number, c: number, r: number): string {
  const waxing = phase < 0.5;
  const k = Math.cos(2 * Math.PI * phase); // 1 at new, -1 at full
  const rx = Math.abs(k) * r;
  const side = waxing ? 1 : 0; // which half the bright limb is on
  /* Crescent: the terminator bows towards the lit limb; gibbous: away. */
  const crescent = k > 0;
  const limb = `M ${c} ${c - r} A ${r} ${r} 0 0 ${side} ${c} ${c + r}`;
  const term = `A ${rx} ${r} 0 0 ${crescent ? 1 - side : side} ${c} ${c - r}`;
  return `${limb} ${term} Z`;
}
