/**
 * /learn/what-is-panchang: the five limbs on one page — what a panchanga is,
 * then tithi (with paksha, new and full moon, repeats and skips), nakshatra,
 * yoga, karana and vāra — beside one shared scene (../sankranti/SankrantiBody
 * SankPage with ./LunarParts) that shows each limb in turn: the tithi dial and
 * the Sun–Moon arc, the karana half-segments, the nakshatra dial, the yoga dial
 * (the Sun's and Moon's longitudes added) and, for the vāra, the Earth turning
 * at an hour a second. Numbers from @vedic-patro/domain/learn/lunar-lab.
 */
import { useMemo, type ReactNode } from "react";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { panchangaAt } from "@vedic-patro/domain/learn/lunar-lab";
import { LUNAR_UI as L, PANCHANGA_INTRO, PANCHANGA_LOOK } from "@vedic-patro/domain/learn/lunar-lab-copy";
import { nepalTzMin } from "@vedic-patro/domain/learn/sankranti-lab";
import { HORA_PLANETS, KARANA_NAMES, KARANA_NAMES_NE, NAKSHATRA_NAMES, NAKSHATRA_NAMES_NE, TITHI_NAMES, TITHI_NAMES_NE, VAARA_ENGLISH, VAARA_NAMES_NE, YOGA_NAMES, YOGA_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { karanaNameIndex } from "@vedic-patro/domain/learn/lunar-lab";
import { Read } from "../celestial-sphere/CelestialSphereBody";
import type { SphereBook } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { usePoll } from "../celestial-sphere/use-sphere";
import type { LabelFn } from "../celestial-sphere/SphereViewport";
import { fmtNpt, safe } from "@vedic-patro/ui/sphere3d/sim/sank-format";
import { WhenControls } from "../sankranti/SankWidgets";
import { SankPage, type LessonKit, type SankLesson } from "../sankranti/SankrantiBody";
import { KeyTithis, LunarLabels, TithiLengths, TithiNowCard, TithiStrip } from "./LunarMonthBody";
import { LunarParts } from "@vedic-patro/ui/sphere3d/LunarParts";
import { PanchangaNow } from "./ScenePage";
import { LUNAR_COLORS as LC } from "@vedic-patro/ui/sphere3d/sim/lunar-sim";

type Limb = "all" | "tithi" | "nak" | "yoga" | "karana" | "vara";
const LIMB_OF_PART: Record<string, Limb> = {
  "what-is-panchang": "all",
  "five-limbs-together": "all",
  tithi: "tithi",
  "tithi-not-24-hours": "tithi",
  "shukla-krishna-paksha": "tithi",
  "amavasya-purnima": "tithi",
  "tithi-vriddhi-kshaya": "tithi",
  nakshatra: "nak",
  yoga: "yoga",
  karana: "karana",
  vara: "vara",
};
const POSE: Record<Limb, [number, number, number]> = { all: [0, 15, 13], tithi: [0, 9, 8.5], karana: [0, 8, 7.5], nak: [0, 11.5, 10], yoga: [0, 14, 12], vara: [0, 5.5, 7] };

/** Stage → limb and the part it opens, numbered the way the page numbers its sections (one stage per article section). */
function stagesOf(page: MergedPage) {
  const out: { stage: number; limb: Limb; part: string; first: boolean }[] = [];
  for (const p of page.parts) {
    const a = DATA_ARTICLES[p.slug];
    if (!a) continue;
    a.sections.forEach((_, i) => out.push({ stage: out.length + 1, limb: LIMB_OF_PART[p.slug] ?? "all", part: p.slug, first: i === 0 }));
  }
  return out;
}

function lessonFor(page: MergedPage): SankLesson {
  const st = stagesOf(page);
  const where = (...limbs: Limb[]) => st.filter((x) => limbs.includes(x.limb)).map((x) => x.stage);
  const all = st.map((x) => x.stage);
  const book: SphereBook = {
    stagesOf: {
      ySun: all,
      yOrbit: all,
      lOrbit: where("all", "tithi", "nak", "yoga", "karana"),
      lRays: where("all", "tithi", "nak", "yoga", "karana"),
      lTithi: where("all", "tithi", "karana"),
      lArc: where("all", "tithi"),
      lNak: where("all", "nak"),
      lYoga: where("all", "yoga"),
      lKarana: where("karana"),
    },
    poses: Object.fromEntries(all.map((k) => [k, [0, 26, 20]])) as Record<number, [number, number, number]>,
    spacePoses: Object.fromEntries(st.map((x) => [x.stage, POSE[x.limb]])) as Record<number, [number, number, number]>,
  };
  const Controls = ({ stage, k }: { stage: number; k: LessonKit }) => {
    const x = st[stage - 1];
    if (!x) return null;
    const when = <WhenControls simRef={k.simRef} playing={k.playing} onPlay={() => k.setPlaying(!k.simRef.current.playing)} onChange={k.refresh} {...k.base} />;
    let card: ReactNode = <PanchangaNow k={k} />;
    if (x.limb === "tithi") card = x.part === "amavasya-purnima" && x.first ? <KeyTithis k={k} /> : x.part === "tithi-vriddhi-kshaya" && x.first ? <TithiLengths k={k} /> : <TithiNowCard k={k} />;
    if (x.limb === "vara") card = <VaraNow k={k} />;
    return (
      <>
        {when}
        {card}
      </>
    );
  };
  return {
    book,
    stageRashi: {},
    stageOffsets: {},
    both: [],
    intro: PANCHANGA_INTRO,
    titles: {},
    look: Object.fromEntries(st.map((x) => [x.stage, PANCHANGA_LOOK[x.limb]])),
    sectionOf: () => 1,
    Controls,
    ride: all,
    noScales: true,
    stageSpeed: Object.fromEntries(st.map((x) => [x.stage, x.limb === "vara" ? 3600 : 86400])),
    Space: LunarParts,
    Labels: PanchangaLabels,
    Hud: PanchangaHud,
    Top: TithiStrip,
  };
}

export function PanchangaBody({ page }: { page: MergedPage }) {
  const lesson = useMemo(() => lessonFor(page), [page]);
  return <SankPage page={page} lesson={lesson} />;
}

const useMinute = (k: LessonKit) => usePoll(() => Math.floor(k.simRef.current.timeMs / 60000) * 60000);

/** The weekday of the Nepal-time date and its lord (the vāra itself turns at sunrise). */
function VaraNow({ k }: { k: LessonKit }) {
  const { pick, ne } = k.base;
  const ms = useMinute(k);
  const day = new Date(ms + nepalTzMin(ms) * 60000).getUTCDay();
  const lord = HORA_PLANETS[day]!;
  return (
    <div className="space-y-2">
      <div className={S.readGrid}>
        <Read label={pick(L.vara)} value={ne ? VAARA_NAMES_NE[day]! : VAARA_ENGLISH[day]!} />
        <Read label={pick(L.dayLord)} value={ne ? lord[1] : lord[2]} />
      </div>
      <p className={S.readLabel}>{pick(L.varaNote)}</p>
    </div>
  );
}

function PanchangaHud({ k }: { k: LessonKit }) {
  const { pick, digits, ne } = k.base;
  const ms = useMinute(k);
  const p = useMemo(() => safe(() => panchangaAt(ms)), [ms]);
  if (!p) return null;
  const t = p.tithi;
  const day = new Date(ms + nepalTzMin(ms) * 60000).getUTCDay();
  const cells: [string, string, string][] = [
    [pick(L.tithi), t.index === 29 ? pick(L.amavasya) : (ne ? TITHI_NAMES_NE : TITHI_NAMES)[t.index % 15]!, LC.tithi],
    [pick(L.nakshatra), (ne ? NAKSHATRA_NAMES_NE : NAKSHATRA_NAMES)[p.nakshatra.index]!, LC.nak],
    [pick(L.yoga), (ne ? YOGA_NAMES_NE : YOGA_NAMES)[p.yoga.index]!, LC.yoga],
    [pick(L.karana), (ne ? KARANA_NAMES_NE : KARANA_NAMES)[karanaNameIndex(p.karana.index)]!, LC.karana],
  ];
  return (
    <div className={S.hud} aria-live="off">
      <div className={S.hudTitle}>
        {fmtNpt(ms, ne, digits)} · {ne ? VAARA_NAMES_NE[day] : VAARA_ENGLISH[day]}
      </div>
      <div className={S.hudRow}>
        {cells.map(([label, value, color]) => (
          <div key={label}>
            <div className={S.hudLabel} style={{ color }}>
              {label}
            </div>
            <div className={S.hudValue}>{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PanchangaLabels({ label, k }: { label: LabelFn; k: LessonKit }) {
  const { pick, ne } = k.base;
  const ms = useMinute(k);
  const p = useMemo(() => safe(() => panchangaAt(ms)), [ms]);
  return (
    <>
      <LunarLabels label={label} k={k} />
      {Array.from({ length: 27 }, (_, i) => label(`l-yoga-${i}`, (ne ? YOGA_NAMES_NE : YOGA_NAMES)[i]!, LC.yoga, { layer: "zodiacBelt" }))}
      {p ? label("l-yoga-sum", `${pick(L.yogaSum)} · ${(ne ? YOGA_NAMES_NE : YOGA_NAMES)[p.yoga.index]}`, LC.yoga, { strong: true, dim: false }) : null}
      {p ? label("l-karana", (ne ? KARANA_NAMES_NE : KARANA_NAMES)[karanaNameIndex(p.karana.index)]!, LC.karana, { strong: true, dim: false }) : null}
    </>
  );
}
