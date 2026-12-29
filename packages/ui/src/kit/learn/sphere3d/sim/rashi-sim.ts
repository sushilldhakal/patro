/**
 * The rashi page's state beyond the shared sphere sim: the selected rashi,
 * which layers of the zodiac band show, the reference frame's ayanamsha
 * convention, the active grouping, and the lesson's use demo. One mutable
 * object the scene reads every frame; the lessons write to it and poll it.
 */
import { illustration } from "@vedic-patro/design-tokens";
import { GRAHA_COLOR } from "@vedic-patro/domain/astronomy/sky3d/geocentric-model";
import { SKY_CULTURE_FIGURES } from "@vedic-patro/domain/astronomy/sky3d/sky-culture";
import { RASHIS, ayanamshaOf, rashiIndex, rashiRange, rashisOfElement, rashisOfLord, rashisOfQuality, type DrikAyanamsha, type Element, type Lord, type Quality } from "@vedic-patro/domain/learn/rashi-zodiac";
import type { RashiStage, RashiUse } from "@vedic-patro/domain/learn/rashi-zodiac-copy";
import { eclipticVec, obliquityAt, wrap360 } from "@vedic-patro/domain/learn/celestial-sphere";
import type { SphereBook, SphereSim } from "./sphere-sim";

/** The twelve zodiac star figures (the sky culture's names for Sagittarius and Capricornus are Bow and Crocodile). */
const FIGURE_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpius", "Bow", "Crocodile", "Aquarius", "Pisces"];
export const ZODIAC_FIGURES = SKY_CULTURE_FIGURES.filter((f) => FIGURE_NAMES.includes(f.en));

export const ELEMENT_COLOR: Record<Element, string> = { agni: illustration.red71, prithvi: illustration.green70, vayu: illustration.sky68, jala: illustration.teal55 };
export const QUALITY_COLOR: Record<Quality, string> = { chara: illustration.pink70, sthira: illustration.amber70, dvisvabhava: illustration.sky68 };
export const LORD_COLOR = (l: Lord) => GRAHA_COLOR[l];
export const CONS_COLOR = illustration.pink70;

export type Grouping = { kind: "none" } | { kind: "quality"; q: Quality } | { kind: "element"; e: Element } | { kind: "lord"; l: Lord };
export type BandLayer = "signs" | "constellations" | "both";
/** How the slices are coloured: alternating, or by a classification. */
export type ColorBy = "alt" | "quality" | "element" | "lord";

export type RashiState = {
  selected: number | null;
  band: BandLayer;
  ayanMode: DrikAyanamsha;
  grouping: Grouping;
  colorBy: ColorBy;
  use: RashiUse;
  /** Lesson 1: the time the slices started drawing in (performance.now ms), or null when they are all drawn. */
  revealFrom: number | null;
  /** Lesson 1: only the bare circle. */
  bare: boolean;
};

export const newRashiState = (): RashiState => ({
  selected: null,
  band: "signs",
  ayanMode: "lahiri",
  grouping: { kind: "none" },
  colorBy: "alt",
  use: "coord",
  revealFrom: null,
  bare: false,
});

/** The rashis the current grouping lights (all twelve when there is none). */
export function groupMembers(g: Grouping): number[] {
  if (g.kind === "quality") return rashisOfQuality(g.q);
  if (g.kind === "element") return rashisOfElement(g.e);
  if (g.kind === "lord") return rashisOfLord(g.l);
  return RASHIS.map((r) => r.index);
}

export function sliceColor(k: number, by: ColorBy, A: string, B: string): string {
  const r = RASHIS[k]!;
  if (by === "quality") return QUALITY_COLOR[r.quality];
  if (by === "element") return ELEMENT_COLOR[r.element];
  if (by === "lord") return LORD_COLOR(r.lord);
  return k % 2 ? B : A;
}

/** What each lesson colours by when it opens. */
export const STAGE_COLOR_BY: Record<RashiStage, ColorBy> = { 1: "alt", 2: "alt", 3: "alt", 4: "alt", 5: "quality", 6: "lord", 7: "alt" };

/** Simulated seconds per real second each lesson opens with (lesson 4 walks the Sun ten days a second). */
export const RASHI_STAGE_SPEED: Record<RashiStage, number> = { 1: 1800, 2: 1800, 3: 1800, 4: 864000, 5: 1800, 6: 1800, 7: 1800 };

const ALL = [1, 2, 3, 4, 5, 6, 7];

export const RASHI_BOOK: SphereBook = {
  stagesOf: {
    poles: ALL,
    axis: ALL,
    ecliptic: ALL,
    eclPoints: [2, 4],
    sun: [2, 3, 4],
    // This page's own parts.
    signs: ALL,
    degrees: [1, 3, 4],
    constellations: [2],
    ayanArc: [2, 4],
    coordArc: [3],
    grahas: [3],
    sankranti: [4],
    lords: [6],
  },
  // Stars view (celestial north up): above the ecliptic, a little to the side, so the whole wheel reads as a tilted ring.
  poses: { 1: [3, 8, 14.5], 2: [2, 9, 14], 3: [3, 8, 14.5], 4: [2, 9, 14], 5: [3, 8, 14.5], 6: [3, 8, 14.5], 7: [3, 8, 14.5] },
};

/**
 * A camera pose (stars view, three.js coordinates) facing a tropical
 * ecliptic longitude: the stars view turns the equatorial frame so its pole
 * is up (x, y, z) → (x, z, −y). Stands outside and above the wheel there.
 */
export function poseToward(tropicalLon: number, date: Date): [number, number, number] {
  const [x, y, z] = eclipticVec(tropicalLon, 0, obliquityAt(date));
  const d = [x, z, -y];
  return [d[0]! * 11, d[1]! * 11 + 7, d[2]! * 11];
}

/* ── The ayanamsha of the chosen convention, cached per simulated day ── */

const ayanCache = { key: "", value: 24 };
export function liveAyanamsha(mode: DrikAyanamsha, ms: number): number {
  const key = `${mode}:${Math.floor(ms / 86400000)}`;
  if (ayanCache.key !== key) {
    ayanCache.key = key;
    ayanCache.value = ayanamshaOf(mode, new Date(ms));
  }
  return ayanCache.value;
}

/** Where the reader's frame puts 0°, as a tropical longitude. */
export const frameZero = (s: SphereSim, r: RashiState) => (s.zodiac === "sidereal" ? liveAyanamsha(r.ayanMode, s.timeMs) : 0);

/** The rashi the Sun is in, in the reader's frame. */
export const sunRashiNow = (s: SphereSim, r: RashiState, sunLon: number) => rashiIndex(sunLon - frameZero(s, r));


export const spanWidth = (s: { from: number; to: number }) => wrap360(s.to - s.from);

export const rangeText = (k: number, digits: (v: string) => string) => {
  const { from, to } = rashiRange(k);
  return digits(`${from}°–${to}°`);
};
