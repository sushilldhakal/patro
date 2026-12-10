/**
 * /learn/sankranti: the four chapters' own sections, each followed by a lesson
 * card, beside one shared 3D view — the solar-year page's Sun-centred scene
 * (Sun, Earth on its orbit, the sight line to where the Sun appears) with this
 * page's sidereal ring, twelve sankranti boundaries, selected month, tropical
 * ring, equinox/solstice markers and the ayanamsha arc. One sphere sim (the
 * clock), one solar-year state (the scene it borrows) and one page state
 * (system, selected sankranti) drive the view, the annual timeline and every
 * readout; the scene reads them every frame and the readouts poll them.
 */
import { lazy, Suspense, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type * as THREE from "three";
import { useLanguage } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import { tmChapterNav, tmChapterNavLabel, tmChapterTitle } from "@vedic-patro/design-tokens/classes/learn-classes";
import type { ArticleData, Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import { SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { YEAR_UI } from "@vedic-patro/domain/learn/solar-year-copy";
import { formatDms } from "@vedic-patro/domain/learn/celestial-sphere";
import { RASHIS } from "@vedic-patro/domain/learn/rashi-zodiac";
import { ayanamshaOfSystem, pairGap, sankrantiYear, siderealSun, sunState, wrap360, type SankSystem } from "@vedic-patro/domain/learn/sankranti-lab";
import { SANKRANTI_NAMES, SANK_INTRO, SANK_LOOK, SANK_SOURCES, SANK_STAGE_TITLES, SANK_UI as U, SOLAR_MONTHS, SYSTEM_NAMES } from "@vedic-patro/domain/learn/sankranti-lab-copy";
import { BAISAKH_UI } from "@vedic-patro/domain/learn/baisakh-lab-copy";
import { useLocaleDigits } from "@/i18n/digits";
import { importWithRetry } from "@/lib/lazy-route";
import { ArticleBody } from "@/lib/learn/article-render";
import type { Pick } from "../celestial-sphere/CelestialSphereBody";
import { newSphereSim, type LabelRegistry, type SphereBook, type SphereFrame, type SphereLayerKey } from "../celestial-sphere/sphere-sim";
import { uiOf, usePoll, useScrollStage, type SphereUi } from "../celestial-sphere/use-sphere";
import type { LabelFn } from "../celestial-sphere/SphereViewport";
import { YearParts } from "../solar-year/YearParts";
import { newYearState, type YearState } from "../solar-year/year-sim";
import { SankParts } from "./SankParts";
import { SANK_BOOK, SANK_COLORS as C, SANK_SPEEDS, STAGE_OFFSETS, STAGE_RASHI, newSankState, type SankState } from "./sank-sim";
import {
  AngularRuler,
  AnnualTimeline,
  DayTimeline,
  FourEvents,
  MonthTimeline,
  PairCompare,
  SankrantiChips,
  SankrantiInfo,
  SeasonStrip,
  SystemPick,
  WhenControls,
  type TimelineEvent,
} from "./SankWidgets";
import { fmtNpt, rashiLabel, safe, solarYearOf } from "./sank-format";

const Viewport = lazy(() => importWithRetry(() => import("../celestial-sphere/SphereViewport")));
const noopSubscribe = () => () => {};
const MIN = 60000;

type Section = { slug: string; part: number; stage: number; article: ArticleData; offset: number };

/** What the shared kit hands a page's lesson controls. */
export type LessonKit = {
  simRef: SimRef;
  skRef: SkRef;
  sk: SankState;
  playing: boolean;
  base: Base;
  setSk: (patch: Partial<SankState>) => void;
  setPlaying: (on: boolean) => void;
  refresh: () => void;
  jumpTo: (ms: number) => void;
  toYear: (y: number) => void;
  toYearOf: (rashi: number, y: number) => void;
};

/** One page built on this scene: its stage tables, words and per-lesson controls. */
export type SankLesson = {
  book: SphereBook;
  /** The sankranti each lesson is about (absent: keep the current one). */
  stageRashi: Partial<Record<number, number>>;
  /** Where each lesson draws the ayanamsha arc. */
  stageOffsets: Partial<Record<number, number[]>>;
  /** Lessons that open with both rings. */
  both: readonly number[];
  intro: Bi;
  /** Stage titles (absent: the section's own title). */
  titles: Record<number, Bi>;
  look: Record<number, Bi[]>;
  /** What is in the scene, for lessons without their own `look`. */
  lookAll?: Bi[];
  sources?: Bi[];
  /** The lesson a timeline event scrolls to. */
  sectionOf: (e: TimelineEvent) => number;
  Controls: (props: { stage: number; k: LessonKit }) => ReactNode;
  /** No sidereal/tropical switch over the canvas (the page draws neither ring). */
  noScales?: boolean;
  /** Clock speed (simulated seconds per second) a lesson sets on entry. */
  stageSpeed?: Partial<Record<number, number>>;
  /** Lessons where the camera rides beside the Earth. */
  ride?: readonly number[];
  /** The page's own parts over the shared scene, its labels, its readout over the canvas and the strip above the lessons (instead of the solar ones). */
  Space?: (p: { sim: SimRef; registry: LabelRegistry; glow: THREE.Texture }) => ReactNode;
  Labels?: (p: { label: LabelFn; k: LessonKit }) => ReactNode;
  Hud?: (p: { k: LessonKit }) => ReactNode;
  Top?: (p: { k: LessonKit }) => ReactNode;
};

function sectionsOf(page: MergedPage): Section[] {
  const out: Section[] = [];
  page.parts.forEach((p, part) => {
    const a = DATA_ARTICLES[p.slug];
    if (!a) return;
    a.sections.forEach((sec, i) => {
      out.push({ slug: `${p.slug}-${i + 1}`, part, stage: out.length + 1, offset: i, article: { ...a, sections: [sec] } as ArticleData });
    });
  });
  return out;
}

const LAYERS: { key: SphereLayerKey; label: Bi }[] = [
  { key: "labels", label: SPHERE_UI.labels },
  { key: "zodiacBelt", label: U.rashiNames },
  { key: "grid", label: U.degreeLabels },
  { key: "seasons", label: U.equinoxSolstice },
  { key: "stellar", label: U.siderealRing },
  { key: "equinox", label: U.tropicalRing },
  { key: "trails", label: U.ayanaArc },
];
type Scales = "both" | "tropical" | "sidereal";
const SCALE_OPTIONS: { v: Scales; label: Bi }[] = [
  { v: "sidereal", label: U.nirayana },
  { v: "both", label: U.both },
  { v: "tropical", label: U.sayana },
];
/** The section a timeline event belongs to: Mesha/equinox → lesson 3/5, Karka/June → 6, Makara/December → 9/10, the rest → the twelve. */
const SECTION_OF_RASHI: Record<number, number> = { 0: 3, 3: 6, 9: 9 };
const SECTION_OF_SEASON: Record<number, number> = { 0: 5, 1: 6, 2: 2, 3: 10 };

const hasWebgl = () => {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
};

export function SankrantiBody({ page }: { page: MergedPage }) {
  return <SankPage page={page} lesson={SANK_LESSON} />;
}

export function SankPage({ page, lesson }: { page: MergedPage; lesson: SankLesson }) {
  const lang = useLanguage();
  const ne = lang === "ne";
  const pick: Pick = (v) => (ne ? v.ne : v.en);
  const digits = useLocaleDigits();
  const sections = useMemo(() => sectionsOf(page), [page]);
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true, []);
  const [initial] = useState(() => {
    const s = Object.assign(newSphereSim(reducedMotion, lesson.book), { view: "stars" as const, zodiac: "sidereal" as const, playing: false, speed: 86400, space: true });
    s.layers = { ...s.layers, equinox: false, stellar: true, seasons: true, trails: true, zodiacBelt: true, grid: false, labels: true };
    return s;
  });
  const simRef = useRef(initial);
  const year = useRef<YearState>({ ...newYearState(initial.timeMs), follow: lesson.ride?.includes(initial.stage) ?? false });
  const [initialSk] = useState(() => newSankState(safe(() => sunState(initial.timeMs, "lahiri").rashi) ?? 0));
  const skRef = useRef<SankState>(initialSk);
  const frame = useRef<SphereFrame>({ gmst: 0, lst: 0, eps: 23.44, sunLon: 0, ayanamsha: 24, asc: null });
  const registry = useMemo<LabelRegistry>(() => new Map(), []);
  const [ui, setUi] = useState<SphereUi>(() => uiOf(initial));
  const set = (patch: Partial<SphereUi>) => {
    Object.assign(simRef.current, patch);
    setUi(uiOf(simRef.current));
  };
  const [sk, setSkState] = useState<SankState>(initialSk);
  const setSk = (patch: Partial<SankState>) => {
    Object.assign(skRef.current, patch);
    setSkState({ ...skRef.current });
  };
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const webgl = useMemo(() => (mounted ? hasWebgl() : true), [mounted]);
  const scales: Scales = ui.layers.equinox && ui.layers.stellar ? "both" : ui.layers.equinox ? "tropical" : "sidereal";
  const setScales = (v: Scales) => set({ layers: { ...simRef.current.layers, equinox: v !== "sidereal", stellar: v !== "tropical" } });
  const refresh = () => setUi(uiOf(simRef.current));

  const enterStage = (stage: number) => {
    const s = simRef.current;
    if (s.stage === stage) return;
    const rashi = lesson.stageRashi[stage];
    Object.assign(skRef.current, { offsets: lesson.stageOffsets[stage] ?? [], ...(rashi === undefined ? {} : { rashi }) });
    setSkState({ ...skRef.current });
    const both = lesson.both.includes(stage);
    year.current.follow = lesson.ride?.includes(stage) ?? false;
    const speed = lesson.stageSpeed?.[stage];
    if (speed !== undefined) s.speed = speed;
    Object.assign(s, { stage, space: true, cameraToken: s.cameraToken + 1, layers: { ...s.layers, equinox: both, stellar: true } });
    setUi(uiOf(s));
  };
  const { textCol, bar } = useScrollStage(sections, enterStage);
  const scrollToStage = (stage: number) => document.getElementById(sections[stage - 1]?.slug ?? "")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  const reset = () => {
    const s = simRef.current;
    Object.assign(s, { timeMs: Date.now(), playing: false, cameraToken: s.cameraToken + 1 });
    s.layers = { ...s.layers, labels: true, zodiacBelt: true, seasons: true, trails: true, stellar: true, equinox: lesson.both.includes(s.stage) };
    setUi(uiOf(s));
  };
  /** Move the shared clock just past an instant (so the Sun reads inside the month it opens). */
  const jumpTo = (ms: number) => {
    Object.assign(simRef.current, { timeMs: ms + MIN, playing: false });
    refresh();
  };
  /** Same event, another year: the selected sankranti of that solar year. */
  const toYear = (y: number) => {
    const s = safe(() => sankrantiYear(y, skRef.current.sys)[skRef.current.rashi]!.ms);
    if (s !== null) jumpTo(s);
  };
  const toYearOf = (rashi: number, y: number) => {
    setSk({ rashi });
    toYear(y);
  };
  const onEvent = (e: TimelineEvent) => {
    jumpTo(e.ms);
    if (e.kind === "sankranti") setSk({ rashi: e.rashi });
    scrollToStage(lesson.sectionOf(e));
  };

  const base = { pick, digits, ne };
  const kit: LessonKit = { simRef, skRef, sk, playing: ui.playing, base, setSk, setPlaying: (on) => set({ playing: on }), refresh, jumpTo, toYear, toYearOf };

  const space = (glow: THREE.Texture) => (
    <>
      <YearParts sim={simRef} year={year} frame={frame} registry={registry} glow={glow} />
      <SankParts sim={simRef} sk={skRef} registry={registry} glow={glow} />
      {lesson.Space ? <lesson.Space sim={simRef} registry={registry} glow={glow} /> : null}
    </>
  );
  const labels = (label: LabelFn) => (
    <>
      <SankLabels label={label} simRef={simRef} skRef={skRef} {...base} />
      {lesson.Labels ? <lesson.Labels label={label} k={kit} /> : null}
    </>
  );
  const titles = sections.map((s) => lesson.titles[s.stage] ?? s.article.sections[0]!.title);
  const seeAlso: ArticleData = useMemo(() => {
    const own = new Set(page.parts.map((p) => p.slug));
    const slugs = [...new Set(page.parts.flatMap((p) => DATA_ARTICLES[p.slug]?.seeAlso ?? []))].filter((s) => !own.has(s));
    return { slug: page.slug, seeAlso: slugs, sections: [] } as ArticleData;
  }, [page]);

  return (
    <div className={S.layout}>
      <div className={S.stageCol}>
        <div className={S.progressTrack} aria-hidden>
          <div ref={bar} className={S.progressBar} />
        </div>
        {mounted && webgl ? (
          <Suspense fallback={<div className={S.placeholder}>…</div>}>
            <Viewport
              sim={simRef}
              frame={frame}
              registry={registry}
              ui={ui}
              set={set}
              onReset={reset}
              onStep={(d) => scrollToStage(ui.stage + d)}
              stageTitles={titles}
              layerKeys={LAYERS}
              speeds={SANK_SPEEDS}
              space={space}
              labels={labels}
              hud={lesson.Hud ? <lesson.Hud k={kit} /> : <SankHud simRef={simRef} skRef={skRef} speed={ui.playing ? ui.speed : 0} {...base} />}
              viewToggle={
                lesson.noScales ? <></> : <div className={S.toolGroup}>
                  {SCALE_OPTIONS.map((o) => (
                    <button key={o.v} type="button" aria-pressed={scales === o.v} onClick={() => setScales(o.v)} className={cn(S.toolBtn, scales === o.v ? S.toolOn : S.toolOff)}>
                      {pick(o.label)}
                    </button>
                  ))}
                </div>
              }
            />
          </Suspense>
        ) : (
          <div className={S.placeholder}>{mounted ? pick(U.noWebgl) : "…"}</div>
        )}
      </div>

      <div ref={textCol} className={S.textCol}>
        <p className={S.intro}>{pick(lesson.intro)}</p>
        {lesson.Top ? <lesson.Top k={kit} /> : <AnnualTimeline simRef={simRef} sk={skRef} onEvent={onEvent} {...base} />}
        <nav className={cn(tmChapterNav, "mt-6")} aria-label={pick(U.onPage)}>
          <span className={tmChapterNavLabel}>{pick(U.onPage)}</span>
          <ol>
            {sections.map((sec, i) => (
              <li key={sec.slug}>
                <a href={`#${sec.slug}`} aria-current={ui.stage === sec.stage ? "step" : undefined}>
                  <span>{digits(i + 1)}</span>
                  {pick(sec.article.sections[0]!.title)}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        {sections.map((sec, i) => (
          <div key={sec.slug}>
            {page.parts.length > 1 && (i === 0 || sections[i - 1]!.part !== sec.part) ? (
              <h2 id={page.parts[sec.part]!.slug} className={cn(tmChapterTitle, "mt-10 scroll-mt-24")}>
                {pick(page.parts[sec.part]!.title)}
              </h2>
            ) : null}
            <div id={sec.slug} className={cn(S.section, "scroll-mt-24")}>
              <ArticleBody article={sec.article} sectionOffset={sec.offset} hideSeeAlso />
              <div className={S.card}>
                <div className={S.cardTitle}>{pick(SPHERE_UI.inScene)}</div>
                <ul className={S.lookList}>
                  {(lesson.look[sec.stage] ?? lesson.lookAll ?? []).map((l, k) => (
                    <li key={k}>• {pick(l)}</li>
                  ))}
                </ul>
                <div className="mt-4 space-y-4">
                  <lesson.Controls stage={sec.stage} k={kit} />
                </div>
              </div>
            </div>
          </div>
        ))}
        {lesson.sources ? (
          <details className={cn(S.details, "mt-8")}>
            <summary>{pick(U.sourcesTitle)}</summary>
            <ul className={cn(S.prose, "mt-3 list-disc space-y-2 pl-5")}>
              {lesson.sources.map((s, k) => (
                <li key={k}>{pick(s)}</li>
              ))}
            </ul>
          </details>
        ) : null}
        <h2 className={cn(tmChapterTitle, "mt-10")}>{pick(U.related)}</h2>
        <ArticleBody article={seeAlso} />
      </div>
    </div>
  );
}

export type SimRef = { current: ReturnType<typeof newSphereSim> };
type SkRef = { current: SankState };
type D = (v: string | number) => string;
export type Base = { pick: Pick; digits: D; ne: boolean };

/* ── The sankranti page's lessons ──────────────────────────────────── */

function SankControls({ stage, k }: { stage: number; k: LessonKit }) {
  const { simRef, skRef, sk, base, setSk, jumpTo, toYear, toYearOf, refresh } = k;
  const { pick, ne } = base;
  const pickRashi = (r: number) => setSk({ rashi: r });
  const when = <WhenControls simRef={simRef} playing={k.playing} onPlay={() => k.setPlaying(!simRef.current.playing)} onChange={refresh} {...base} />;
  const system = <SystemPick value={sk.sys} onPick={(m: SankSystem) => setSk({ sys: m })} pick={pick} />;
  const chips = <SankrantiChips value={sk.rashi} onPick={pickRashi} pick={pick} />;
  const info = <SankrantiInfo simRef={simRef} sk={skRef} onJump={jumpTo} {...base} />;

  const controls: Record<number, ReactNode> = {
    1: (
      <>
        {when}
        {system}
        <AngularRuler simRef={simRef} sk={skRef} {...base} />
        <p className={S.readLabel}>{pick(U.speedNote)}</p>
      </>
    ),
    2: (
      <>
        {chips}
        {system}
        {info}
        <MonthTimeline simRef={simRef} sk={skRef} onPick={pickRashi} {...base} />
      </>
    ),
    3: (
      <>
        {system}
        {info}
      </>
    ),
    4: (
      <>
        {chips}
        {system}
        <DayTimeline simRef={simRef} sk={skRef} {...base} />
      </>
    ),
    5: (
      <>
        {system}
        <PairCompare lon={0} simRef={simRef} sk={skRef} onYear={(y) => toYearOf(0, y)} {...base} />
      </>
    ),
    6: (
      <>
        {system}
        <PairCompare lon={90} simRef={simRef} sk={skRef} onYear={(y) => toYearOf(3, y)} {...base} />
      </>
    ),
    7: (
      <>
        {when}
        <SeasonStrip simRef={simRef} sk={skRef} pick={pick} ne={ne} />
      </>
    ),
    8: (
      <>
        {system}
        <FourEvents simRef={simRef} sk={skRef} onYear={toYear} {...base} />
      </>
    ),
    9: (
      <>
        {system}
        <SankrantiInfo simRef={simRef} sk={skRef} onJump={jumpTo} extra={<MakaraLongitudes simRef={simRef} skRef={skRef} {...base} />} {...base} />
      </>
    ),
    10: (
      <>
        {system}
        <PairCompare lon={270} simRef={simRef} sk={skRef} onYear={(y) => toYearOf(9, y)} {...base} />
      </>
    ),
  };
  return controls[stage] ?? null;
}

const SANK_LESSON: SankLesson = {
  book: SANK_BOOK,
  stageRashi: STAGE_RASHI,
  stageOffsets: STAGE_OFFSETS,
  both: [5, 6, 8, 10],
  intro: SANK_INTRO,
  titles: SANK_STAGE_TITLES,
  look: SANK_LOOK,
  sources: SANK_SOURCES,
  sectionOf: (e) => (e.kind === "sankranti" ? (SECTION_OF_RASHI[e.rashi] ?? 2) : SECTION_OF_SEASON[e.index]!),
  Controls: SankControls,
};

/** Lesson 9: the Sun's two longitudes at the Makara ingress. */
function MakaraLongitudes({ simRef, skRef, pick, digits }: Base & { simRef: SimRef; skRef: SkRef }) {
  const snap = usePoll(
    () => ({ y: solarYearOf(simRef.current.timeMs, skRef.current.sys), sys: skRef.current.sys }),
    (a, b) => a.y === b.y && a.sys === b.sys,
  );
  const s = safe(() => sankrantiYear(snap.y, snap.sys)[9]!);
  if (!s) return null;
  return (
    <p className={S.readLabel}>
      {pick(U.tropicalLon)} {digits(formatDms(s.tropical, false))} · {pick(U.siderealLon)} {digits(formatDms(siderealSun(s.ms, snap.sys), false))} · {pick(U.ayanamsha)} {digits(formatDms(wrap360(s.tropical - 270), false))}
    </p>
  );
}

/* ── Over the canvas ───────────────────────────────────────────────── */

function SankHud({ simRef, skRef, speed, pick, digits, ne }: Base & { simRef: SimRef; skRef: SkRef; speed: number }) {
  const snap = usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / MIN) * MIN, sys: skRef.current.sys }),
    (a, b) => a.ms === b.ms && a.sys === b.sys,
  );
  const st = safe(() => sunState(snap.ms, snap.sys));
  if (!st) return null;
  return (
    <div className={S.hud} aria-live="off">
      <div className={S.hudTitle}>
        {fmtNpt(snap.ms, ne, digits)}
        {speed > 0 ? <span className="ml-2 text-[var(--tm-amber)]">×{digits(speed)}</span> : null}
      </div>
      <div className={S.hudRow}>
        <div>
          <div className={S.hudLabel} style={{ color: C.trop }}>
            {pick(U.sayana)}
          </div>
          <div className={S.hudValue}>{digits(st.tropical.toFixed(2))}°</div>
        </div>
        <div>
          <div className={S.hudLabel} style={{ color: C.sid }}>
            {pick(U.nirayana)} · {pick(SYSTEM_NAMES[snap.sys]).split(" (")[0]}
          </div>
          <div className={S.hudValue}>{digits(st.sidereal.toFixed(2))}°</div>
        </div>
        <div>
          <div className={S.hudLabel}>{pick(U.timeLeft)}</div>
          <div className={S.hudValue}>
            {digits(st.remainingDays.toFixed(1))} {pick(U.days)}
          </div>
        </div>
      </div>
    </div>
  );
}

function SankLabels({ label, simRef, skRef, pick, digits }: Base & { label: LabelFn; simRef: SimRef; skRef: SkRef }) {
  const snap = usePoll(
    () => {
      const ms = Math.floor(simRef.current.timeMs / MIN) * MIN;
      const { sys, rashi, offsets } = skRef.current;
      return { ms, sys, rashi, offsets: offsets.join(","), sid: Math.round(siderealSun(ms, sys) * 100) / 100 };
    },
    (a, b) => a.sid === b.sid && a.sys === b.sys && a.rashi === b.rashi && a.offsets === b.offsets,
  );
  const st = safe(() => sunState(snap.ms, snap.sys));
  const gaps = snap.offsets
    ? snap.offsets.split(",").map((l) => safe(() => ({ deg: ayanamshaOfSystem(snap.ms, snap.sys), days: pairGap(solarYearOf(snap.ms, snap.sys), Number(l) as 0 | 90 | 270, snap.sys).gapDays })))
    : [];
  const o = { dim: false } as const;
  const SEASONS = [U.equinox, U.juneSolstice, U.septEquinox, U.decSolstice];
  return (
    <>
      {RASHIS.map((r) => label(`s-sid-name-${r.index}`, `${r.glyph} ${pick(SOLAR_MONTHS[r.index]!)}`, C.sid, { layer: "zodiacBelt" }))}
      {RASHIS.map((r) => label(`s-trop-name-${r.index}`, `${r.glyph} ${pick(SOLAR_MONTHS[r.index]!)}`, C.trop, { layer: "zodiacBelt" }))}
      {RASHIS.map((r) => label(`s-sid-deg-${r.index}`, `${digits(r.index * 30)}°`, C.sid, { layer: "grid" }))}
      {RASHIS.map((r) => label(`s-trop-deg-${r.index}`, `${digits(r.index * 30)}°`, C.trop, { layer: "grid" }))}
      {label("s-entry", `${pick(SANKRANTI_NAMES[snap.rashi]!)} · ${digits(snap.rashi * 30)}°`, C.sun, { strong: true, ...o })}
      {label("s-exit", `${pick(SANKRANTI_NAMES[(snap.rashi + 1) % 12]!)} · ${digits(((snap.rashi + 1) % 12) * 30)}°`, C.sid, o)}
      {st ? label("s-progress", `${digits(st.degInRashi.toFixed(1))}° / ${digits(30)}°`, C.sun, { strong: true, ...o }) : null}
      {SEASONS.map((n, i) => label(`s-season-${i}`, `${pick(n)} · ${digits(i * 90)}°`, C.trop, { strong: i === 0, layer: "seasons", ...o }))}
      {gaps.map((g, i) => (g ? label(`s-offset-${i}`, `${pick(U.ayanamsha)} ${digits(g.deg.toFixed(2))}° · ${digits(g.days.toFixed(1))} ${pick(U.days)}`, C.arc, { strong: true, ...o }) : null))}
      {label("s-peri", pick(BAISAKH_UI.perihelion), C.arc, { strong: true, layer: "seasons", ...o })}
      {label("s-aph", pick(BAISAKH_UI.aphelion), C.arc, { strong: true, layer: "seasons", ...o })}
      {label("y-sun", pick(YEAR_UI.sun), C.sun, { strong: true, ...o })}
      {label("y-earth", pick(YEAR_UI.earth), C.trop, { strong: true, ...o })}
      {label("y-ecliptic", pick(YEAR_UI.ecliptic), C.path, o)}
      {st ? label("y-apparent", `${pick(U.sunAppears)} · ${rashiLabel(st.rashi, pick)} ${digits(st.degInRashi.toFixed(1))}°`, C.sun, { strong: true, lift: true, ...o }) : null}
    </>
  );
}
