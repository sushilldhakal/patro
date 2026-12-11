/**
 * Which Learn pages the app teaches beside a 3D scene, and the screen for
 * each. The same pages as the website's (its `learn-topics` and
 * `LearnArticle`); `SCENE_PAGES` is the one list both apps read.
 */
import type { ReactNode } from "react";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { SCENE_PAGES } from "@vedic-patro/ui/sphere3d/sim/scene-pages";
import { LunarMonthScreen, PanchangaScreen, SceneLessonScreen } from "./lunar-lessons";
import { SankrantiYearScreen } from "./sankranti-lessons";
import { CelestialSphereScreen } from "./celestial-lessons";
import { SkyRotationScreen } from "./rotation-lessons";
import { SeasonsScreen } from "./seasons-lessons";
import { SolarYearScreen } from "./solar-lessons";
import { AyanamshaScreen } from "./ayanamsha-lessons";
import { RashiScreen } from "./rashi-lessons";

type Screen = (p: { header?: ReactNode; footer?: ReactNode }) => ReactNode;

/** The 3D screen for a page, or null for a page that reads as a plain article. */
export function sphereScreenFor(slug: string, merged: MergedPage | undefined): Screen | null {
  if (merged && slug === "celestial-sphere") return ({ header, footer }) => <CelestialSphereScreen page={merged} header={header} footer={footer} />;
  if (merged && slug === "earth-rotation-day") return ({ header, footer }) => <SkyRotationScreen page={merged} header={header} footer={footer} />;
  if (merged && slug === "why-seasons") return ({ header, footer }) => <SeasonsScreen page={merged} header={header} footer={footer} />;
  if (merged && slug === "sayana-nirayana-year") return ({ header, footer }) => <SolarYearScreen page={merged} header={header} footer={footer} />;
  if (merged && slug === "sidereal-vs-tropical") return ({ header, footer }) => <AyanamshaScreen page={merged} header={header} footer={footer} />;
  if (slug === "rashi") return ({ header, footer }) => <RashiScreen header={header} footer={footer} />;
  if (merged && slug === "sankranti") return ({ header, footer }) => <SankrantiYearScreen page={merged} header={header} footer={footer} />;
  if (merged && slug === "lunar-month") return ({ header, footer }) => <LunarMonthScreen page={merged} header={header} footer={footer} />;
  if (merged && slug === "what-is-panchang") return ({ header, footer }) => <PanchangaScreen page={merged} header={header} footer={footer} />;
  const kind = SCENE_PAGES[slug];
  if (kind) return ({ header, footer }) => <SceneLessonScreen slug={slug} merged={merged} kind={kind} header={header} footer={footer} />;
  return null;
}
