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
import { SANKRANTI_NAMES, SANK_INTRO, SANK_LOOK, SANK_SOURCES, SANK_STAGE_TITLES, SANK_UI as U, SOLAR_MONTHS, SYSTEM_NAMES, type SankStage } from "@vedic-patro/domain/learn/sankranti-lab-copy";
import { useLocaleDigits } from "@/i18n/digits";
import { importWithRetry } from "@/lib/lazy-route";
import { ArticleBody } from "@/lib/learn/article-render";
import type { Pick } from "../celestial-sphere/CelestialSphereBody";
import { newSphereSim, type LabelRegistry, type SphereFrame, type SphereLayerKey } from "../celestial-sphere/sphere-sim";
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

type Section = { slug: string; part: number; stage: SankStage; article: ArticleData; offset: number };

function sectionsOf(page: MergedPage): Section[] {
  const out: Section[] = [];
  page.parts.forEach((p, part) => {
    const a = DATA_ARTICLES[p.slug];
    if (!a) return;
    a.sections.forEach((sec, i) => {
      out.push({ slug: `${p.slug}-${i + 1}`, part, stage: (out.length + 1) as SankStage, offset: i, article: { ...a, sections: [sec] } as ArticleData });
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
/** Lessons that open with both rings. */
const BOTH_STAGES: readonly number[] = [5, 6, 8, 10];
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
  const lang = useLanguage();
  const ne = lang === "ne";
  const pick: Pick = (v) => (ne ? v.ne : v.en);
  const digits = useLocaleDigits();
  const sections = useMemo(() => sectionsOf(page), [page]);
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true, []);
  const [initial] = useState(() => {
    const s = Object.assign(newSphereSim(reducedMotion, SANK_BOOK), { view: "stars" as const, zodiac: "sidereal" as const, playing: false, speed: 86400, space: true });
    s.layers = { ...s.layers, equinox: false, stellar: true, seasons: true, trails: true, zodiacBelt: true, grid: false, labels: true };
    return s;
  });
  const simRef = useRef(initial);
  const year = useRef<YearState>(newYearState(initial.timeMs));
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

  const enterStage = (stage: SankStage) => {
    const s = simRef.current;
    if (s.stage === stage) return;
    const rashi = STAGE_RASHI[stage];
    Object.assign(skRef.current, { offsets: STAGE_OFFSETS[stage], ...(rashi === undefined ? {} : { rashi }) });
    setSkState({ ...skRef.current });
    const both = BOTH_STAGES.includes(stage);
    Object.assign(s, { stage, space: true, cameraToken: s.cameraToken + 1, layers: { ...s.layers, equinox: both, stellar: true } });
    setUi(uiOf(s));
  };
  const { textCol, bar } = useScrollStage(sections, (st) => enterStage(st as SankStage));
  const scrollToStage = (stage: number) => document.getElementById(sections[stage - 1]?.slug ?? "")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  const reset = () => {
    const s = simRef.current;
    Object.assign(s, { timeMs: Date.now(), playing: false, cameraToken: s.cameraToken + 1 });
    s.layers = { ...s.layers, labels: true, zodiacBelt: true, seasons: true, trails: true, stellar: true, equinox: BOTH_STAGES.includes(s.stage) };
    setUi(uiOf(s));
  };
  /** Move the shared clock just past an instant (so the Sun reads inside the month it opens). */
  const jumpTo = (ms: number) => {
    Object.assign(simRef.current, { timeMs: ms + MIN, playing: false });
    refresh();
  };
  const pickRashi = (k: number) => setSk({ rashi: k });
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
    scrollToStage(e.kind === "sankranti" ? (SECTION_OF_RASHI[e.rashi] ?? 2) : SECTION_OF_SEASON[e.index]!);
  };

  const base = { pick, digits, ne };
  const when = <WhenControls simRef={simRef} playing={ui.playing} onPlay={() => set({ playing: !simRef.current.playing })} onChange={refresh} {...base} />;
  const system = <SystemPick value={sk.sys} onPick={(m: SankSystem) => setSk({ sys: m })} pick={pick} />;
  const chips = <SankrantiChips value={sk.rashi} onPick={pickRashi} pick={pick} />;
  const info = <SankrantiInfo simRef={simRef} sk={skRef} onJump={jumpTo} {...base} />;

  const controls: Record<SankStage, ReactNode> = {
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

  const space = (glow: THREE.Texture) => (
    <>
      <YearParts sim={simRef} year={year} frame={frame} registry={registry} glow={glow} />
      <SankParts sim={simRef} sk={skRef} registry={registry} glow={glow} />
    </>
  );
  const labels = (label: LabelFn) => <SankLabels label={label} simRef={simRef} skRef={skRef} {...base} />;
  const titles = sections.map((s) => SANK_STAGE_TITLES[s.stage]);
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
              hud={<SankHud simRef={simRef} skRef={skRef} speed={ui.playing ? ui.speed : 0} {...base} />}
              viewToggle={
                <div className={S.toolGroup}>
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
        <p className={S.intro}>{pick(SANK_INTRO)}</p>
        <AnnualTimeline simRef={simRef} sk={skRef} onEvent={onEvent} {...base} />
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
            {i === 0 || sections[i - 1]!.part !== sec.part ? (
              <h2 id={page.parts[sec.part]!.slug} className={cn(tmChapterTitle, "mt-10 scroll-mt-24")}>
                {pick(page.parts[sec.part]!.title)}
              </h2>
            ) : null}
            <div id={sec.slug} className={cn(S.section, "scroll-mt-24")}>
              <ArticleBody article={sec.article} sectionOffset={sec.offset} hideSeeAlso />
              <div className={S.card}>
                <div className={S.cardTitle}>{pick(SPHERE_UI.inScene)}</div>
                <ul className={S.lookList}>
                  {SANK_LOOK[sec.stage].map((l, k) => (
                    <li key={k}>• {pick(l)}</li>
                  ))}
                </ul>
                <div className="mt-4 space-y-4">{controls[sec.stage]}</div>
              </div>
            </div>
          </div>
        ))}
        <details className={cn(S.details, "mt-8")}>
          <summary>{pick(U.sourcesTitle)}</summary>
          <ul className={cn(S.prose, "mt-3 list-disc space-y-2 pl-5")}>
            {SANK_SOURCES.map((s, k) => (
              <li key={k}>{pick(s)}</li>
            ))}
          </ul>
        </details>
        <h2 className={cn(tmChapterTitle, "mt-10")}>{pick(U.related)}</h2>
        <ArticleBody article={seeAlso} />
      </div>
    </div>
  );
}

type SimRef = { current: ReturnType<typeof newSphereSim> };
type SkRef = { current: SankState };
type D = (v: string | number) => string;
type Base = { pick: Pick; digits: D; ne: boolean };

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
      {label("y-sun", pick(YEAR_UI.sun), C.sun, { strong: true, ...o })}
      {label("y-earth", pick(YEAR_UI.earth), C.trop, { strong: true, ...o })}
      {label("y-ecliptic", pick(YEAR_UI.ecliptic), C.path, o)}
      {st ? label("y-apparent", `${pick(U.sunAppears)} · ${rashiLabel(st.rashi, pick)} ${digits(st.degInRashi.toFixed(1))}°`, C.sun, { strong: true, lift: true, ...o }) : null}
    </>
  );
}
