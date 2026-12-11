/**
 * Every other Learn page with a lab (tithi, nakshatra, panchanga, eclipses,
 * hora, time scales, calendars …): its own sections beside the shared
 * Sun-centred scene of the pages above (../sankranti/SankrantiBody SankPage),
 * the view following the section being read.
 *
 * Two kinds: "lunar" pages add the Moon, the Sun–Moon angle and the tithi and
 * nakshatra dials riding with the Earth (./LunarParts) and live panchanga
 * cards; "solar" pages keep the Sun among the sidereal rashis with the current
 * sankranti card. Every number is computed in @vedic-patro/domain.
 */
import { useMemo } from "react";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { panchangaAt, karanaNameIndex } from "@vedic-patro/domain/learn/lunar-lab";
import { LUNAR_UI as L, SCENE_INTRO, SCENE_LOOK } from "@vedic-patro/domain/learn/lunar-lab-copy";
import { KARANA_NAMES, KARANA_NAMES_NE, NAKSHATRA_NAMES, NAKSHATRA_NAMES_NE, TITHI_NAMES, TITHI_NAMES_NE, YOGA_NAMES, YOGA_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import { Read } from "../celestial-sphere/CelestialSphereBody";
import type { SphereBook } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { usePoll } from "../celestial-sphere/use-sphere";
import { fmtNpt, safe } from "@vedic-patro/ui/sphere3d/sim/sank-format";
import { SankrantiInfo, WhenControls } from "../sankranti/SankWidgets";
import { SankPage, type LessonKit, type SankLesson } from "../sankranti/SankrantiBody";
import { KeyTithis, LunarHud, LunarLabels, MonthNames, TithiStrip } from "./LunarMonthBody";
import { LunarParts } from "@vedic-patro/ui/sphere3d/LunarParts";
import type { SceneKind } from "@vedic-patro/ui/sphere3d/sim/scene-pages";

export type { SceneKind };

const STAGES = Array.from({ length: 40 }, (_, i) => i + 1);
const pose = (p: [number, number, number]) => Object.fromEntries(STAGES.map((k) => [k, p])) as Record<number, [number, number, number]>;

const LUNAR_BOOK: SphereBook = {
  stagesOf: { ySun: STAGES, yOrbit: STAGES, lOrbit: STAGES, lRays: STAGES, lTithi: STAGES, lArc: STAGES, lNak: STAGES },
  poses: pose([0, 26, 20]),
  spacePoses: pose([0, 11.5, 10]),
};
const SOLAR_BOOK: SphereBook = {
  stagesOf: { ySun: STAGES, yOrbit: STAGES, ySight: STAGES, sSid: STAGES, sSel: STAGES, sProgress: STAGES },
  poses: pose([0, 25, 19]),
  spacePoses: pose([0, 25, 19]),
};

const LESSONS: Record<SceneKind, SankLesson> = {
  lunar: {
    book: LUNAR_BOOK,
    stageRashi: {},
    stageOffsets: {},
    both: [],
    intro: SCENE_INTRO.lunar,
    titles: {},
    look: {},
    lookAll: SCENE_LOOK.lunar,
    sectionOf: () => 1,
    Controls: LunarControls,
    ride: STAGES,
    noScales: true,
    Space: LunarParts,
    Labels: LunarLabels,
    Hud: LunarHud,
    Top: TithiStrip,
  },
  solar: {
    book: SOLAR_BOOK,
    stageRashi: {},
    stageOffsets: {},
    both: [],
    intro: SCENE_INTRO.solar,
    titles: {},
    look: {},
    lookAll: SCENE_LOOK.solar,
    sectionOf: () => 1,
    Controls: SolarControls,
  },
};

export function ScenePage({ slug, merged, kind }: { slug: string; merged?: MergedPage; kind: SceneKind }) {
  const page = useMemo<MergedPage>(() => merged ?? { slug, parts: [{ slug, title: { ne: "", en: "" } }] }, [merged, slug]);
  return DATA_ARTICLES[page.parts[0]!.slug] ? <SankPage page={page} lesson={LESSONS[kind]} /> : null;
}

const When = ({ k }: { k: LessonKit }) => <WhenControls simRef={k.simRef} playing={k.playing} onPlay={() => k.setPlaying(!k.simRef.current.playing)} onChange={k.refresh} {...k.base} />;

/** Lunar pages: the clock, the five limbs now; the key tithis and month names after the first lesson. */
function LunarControls({ stage, k }: { stage: number; k: LessonKit }) {
  return (
    <>
      <When k={k} />
      <PanchangaNow k={k} />
      {stage === 2 ? <KeyTithis k={k} /> : null}
      {stage === 3 ? <MonthNames k={k} /> : null}
    </>
  );
}

/** Solar pages: the clock and the solar month the Sun is in, with its sankranti. */
function SolarControls({ k }: { stage: number; k: LessonKit }) {
  return (
    <>
      <When k={k} />
      <SankrantiInfo simRef={k.simRef} sk={k.skRef} onJump={k.jumpTo} {...k.base} />
    </>
  );
}

/** Tithi, nakshatra (and pada), yoga and karana at the scene's time, each with when it ends. */
export function PanchangaNow({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const ms = usePoll(() => Math.floor(k.simRef.current.timeMs / 60000) * 60000);
  const p = useMemo(() => safe(() => panchangaAt(ms)), [ms]);
  if (!p) return null;
  const until = (end: number) => `${fmtNpt(end, ne, digits)} ${pick(L.until)}`;
  const t = p.tithi;
  const tithi = t.index === 29 ? pick(L.amavasya) : (ne ? TITHI_NAMES_NE : TITHI_NAMES)[t.index % 15]!;
  return (
    <div className="space-y-2">
      <div className={S.readLabel}>{pick(L.panchangaNow)}</div>
      <div className={S.readGrid}>
        <Read label={`${pick(L.tithi)} · ${pick(t.index < 15 ? L.shukla : L.krishna)}`} value={tithi} />
        <Read label={pick(L.ends)} value={until(t.endMs)} />
        <Read label={`${pick(L.nakshatra)} · ${pick(L.pada)} ${digits(p.nakshatra.pada)}`} value={(ne ? NAKSHATRA_NAMES_NE : NAKSHATRA_NAMES)[p.nakshatra.index]!} />
        <Read label={pick(L.ends)} value={until(p.nakshatra.endMs)} />
        <Read label={pick(L.yoga)} value={(ne ? YOGA_NAMES_NE : YOGA_NAMES)[p.yoga.index]!} />
        <Read label={pick(L.ends)} value={until(p.yoga.endMs)} />
        <Read label={pick(L.karana)} value={(ne ? KARANA_NAMES_NE : KARANA_NAMES)[karanaNameIndex(p.karana.index)]!} />
        <Read label={pick(L.ends)} value={until(p.karana.endMs)} />
      </div>
    </div>
  );
}
