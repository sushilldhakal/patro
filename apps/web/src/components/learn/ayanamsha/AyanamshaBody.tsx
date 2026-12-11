/**
 * /learn/sidereal-vs-tropical: the four chapters' own sections, each followed
 * by a lesson card that drives one shared 3D view. Sky lessons show the
 * celestial sphere with one ecliptic and two longitude scales (the same
 * planets on both); the precession lessons switch the same canvas to the
 * solar-year page's Sun-centred scene, where the equinox slides against the
 * stars. One sphere sim, one solar-year state and one page state drive it
 * all; the scene reads them every frame and the readouts poll them.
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
import { BODY_NAMES } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { YEAR_UI } from "@vedic-patro/domain/learn/solar-year-copy";
import { SKY_BODIES, ayanamshaAt, ayanamshaRate, isPreciseYear, readingOf, type AyanSystem, type SkyBody } from "@vedic-patro/domain/learn/ayanamsha-lab";
import { AYAN_INTRO, AYAN_LOOK, AYAN_STAGE_TITLES, AYAN_UI as U, KINDS, PRECESSION_CAUSE, SOURCES, SOURCES_TITLE, SYSTEM_INFO, type AyanStage } from "@vedic-patro/domain/learn/ayanamsha-lab-copy";
import { RASHIS } from "@vedic-patro/domain/learn/rashi-zodiac";
import { formatDms } from "@vedic-patro/domain/learn/celestial-sphere";
import { useLocaleDigits } from "@/i18n/digits";
import { importWithRetry } from "@/lib/lazy-route";
import { ArticleBody } from "@/lib/learn/article-render";
import { Read, type Pick } from "../celestial-sphere/CelestialSphereBody";
import { newSphereSim, type LabelRegistry, type SphereFrame, type SphereLayerKey } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { uiOf, usePoll, useScrollStage, type SphereUi } from "../celestial-sphere/use-sphere";
import type { LabelFn } from "../celestial-sphere/SphereViewport";
import { Toggle } from "../sky-rotation/SkyRotationBody";
import { YearParts } from "@vedic-patro/ui/sphere3d/YearParts";
import { aim, msOfYear, newYearState, yearOfMs, type YearState } from "@vedic-patro/ui/sphere3d/sim/year-sim";
import { AyanParts } from "@vedic-patro/ui/sphere3d/AyanParts";
import {
  AyanBig,
  BodyChips,
  BodyReadout,
  BoundaryDemo,
  DayCalculator,
  DualDial,
  FullMoonNaming,
  LongitudeTable,
  NakshatraRing,
  OneDegree,
  SunriseLagnaDemo,
  SystemCards,
  SystemSelect,
  SystemsTable,
  WhenControls,
  YearSlider,
} from "./AyanWidgets";
import { inRashi, yearText } from "@vedic-patro/ui/sphere3d/sim/ayan-format";
import { AYAN_BOOK, AYAN_COLORS as C, EPOCH_STAGES, FOLLOW_STAGES, REAL_YEARS_PER_S, SPACE_STAGES, TEACH_YEARS_PER_S, liveAyanamsha, newAyanState, type AyanState } from "@vedic-patro/ui/sphere3d/sim/ayan-sim";

const Viewport = lazy(() => importWithRetry(() => import("../celestial-sphere/SphereViewport")));
const noopSubscribe = () => () => {};

/** Static diagrams the 3D view and its cards replace. */
const REPLACED = new Set(["precession-cone", "ayanamsha-wheel"]);

type Section = { slug: string; part: number; stage: AyanStage; article: ArticleData; offset: number };

function sectionsOf(page: MergedPage): Section[] {
  const out: Section[] = [];
  page.parts.forEach((p, part) => {
    const a = DATA_ARTICLES[p.slug];
    if (!a) return;
    a.sections.forEach((sec, i) => {
      out.push({
        slug: `${p.slug}-${i + 1}`,
        part,
        stage: (out.length + 1) as AyanStage,
        offset: i,
        article: { ...a, sections: [{ ...sec, blocks: sec.blocks.filter((bl) => !(bl.kind === "diagram" && REPLACED.has(bl.id))) }] } as ArticleData,
      });
    });
  });
  return out;
}

const SPEEDS: { value: number; label: Bi }[] = [
  { value: 3600, label: U.speedHour },
  { value: 86400, label: U.speedDay },
  { value: 864000, label: U.speedTenDays },
];
const LAYERS: { key: SphereLayerKey; label: Bi }[] = [
  { key: "labels", label: SPHERE_UI.labels },
  { key: "equinox", label: U.layerTrop },
  { key: "stellar", label: U.layerSid },
  { key: "zodiacBelt", label: U.layerSigns },
  { key: "trails", label: U.layerArc },
  { key: "starNames", label: U.layerStars },
  { key: "celestialEquator", label: SPHERE_UI.celestialEquator },
  { key: "axis", label: SPHERE_UI.axis },
];
type Scales = "both" | "tropical" | "sidereal";
const SCALE_OPTIONS: { v: Scales; label: Bi }[] = [
  { v: "both", label: U.both },
  { v: "tropical", label: U.sayana },
  { v: "sidereal", label: U.nirayana },
];

export function AyanamshaBody({ page }: { page: MergedPage }) {
  const lang = useLanguage();
  const ne = lang === "ne";
  const pick: Pick = (v) => (ne ? v.ne : v.en);
  const digits = useLocaleDigits();
  const sections = useMemo(() => sectionsOf(page), [page]);
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true, []);
  const [initial] = useState(() => Object.assign(newSphereSim(reducedMotion, AYAN_BOOK), { view: "stars" as const, zodiac: "sidereal" as const, playing: false, speed: 86400 }));
  const simRef = useRef(initial);
  const [initialYear] = useState(() => newYearState(initial.timeMs));
  const year = useRef<YearState>(initialYear);
  const asRef = useRef<AyanState>(newAyanState());
  const frame = useRef<SphereFrame>({ gmst: 0, lst: 0, eps: 23.44, sunLon: 0, ayanamsha: 24, asc: null });
  const registry = useMemo<LabelRegistry>(() => new Map(), []);
  const [ui, setUi] = useState<SphereUi>(() => uiOf(initial));
  const set = (patch: Partial<SphereUi>) => {
    Object.assign(simRef.current, patch);
    setUi(uiOf(simRef.current));
  };
  const [as, setAsState] = useState<AyanState>(newAyanState);
  const setAs = (patch: Partial<AyanState>) => {
    Object.assign(asRef.current, patch);
    if (patch.mode) year.current.ayanMode = patch.mode;
    setAsState({ ...asRef.current });
  };
  const [ys, setYs] = useState(() => ({ ...initialYear }));
  const setYear = (patch: Partial<YearState>) => {
    Object.assign(year.current, patch);
    setYs({ ...year.current });
  };
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  // A tap on a planet in the scene writes the ref; mirror it so the cards follow.
  const body = usePoll(() => asRef.current.body);
  const scales: Scales = ui.layers.equinox && ui.layers.stellar ? "both" : ui.layers.equinox ? "tropical" : "sidereal";
  const setScales = (v: Scales) => set({ layers: { ...simRef.current.layers, equinox: v !== "sidereal", stellar: v !== "tropical" } });

  const reframe = () => {
    const s = simRef.current;
    aim(s, year.current);
    s.cameraToken++;
    setUi(uiOf(s));
    setYs({ ...year.current });
  };

  const enterStage = (stage: AyanStage) => {
    const s = simRef.current;
    if (s.stage === stage) return;
    const epoch = EPOCH_STAGES.includes(stage);
    Object.assign(year.current, {
      follow: FOLLOW_STAGES.includes(stage),
      seek: null,
      epochMs: epoch ? (year.current.epochMs ?? s.timeMs) : null,
      epochPlaying: epoch && !s.reducedMotion,
      epochSpeed: year.current.epochSpeed === REAL_YEARS_PER_S ? REAL_YEARS_PER_S : TEACH_YEARS_PER_S,
      zodiacView: "sidereal",
      ayanMode: asRef.current.mode,
      exaggeration: 1,
    });
    Object.assign(s, { stage, space: SPACE_STAGES.includes(stage), playing: false });
    reframe();
  };
  const { textCol, bar } = useScrollStage(sections, (st) => enterStage(st as AyanStage));
  const goTo = (i: number) => document.getElementById(sections[i]?.slug ?? "")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  const reset = () => {
    const s = simRef.current;
    const now = Date.now();
    Object.assign(s, { timeMs: now, playing: false, view: "stars" });
    Object.assign(year.current, { epochMs: EPOCH_STAGES.includes(s.stage) ? now : null, epochPlaying: EPOCH_STAGES.includes(s.stage) && !s.reducedMotion, epochSpeed: TEACH_YEARS_PER_S });
    set({ layers: { ...s.layers, equinox: true, stellar: true, trails: true, labels: true, zodiacBelt: true } });
    reframe();
  };

  // The year the history lessons show (5 and 8): the sim's own clock, so planets, Sun and ayanamsha agree.
  const histYear = usePoll(() => Math.round(yearOfMs(simRef.current.timeMs)));
  const setHistYear = (y: number) => {
    simRef.current.timeMs = msOfYear(y);
    simRef.current.playing = false;
    setUi(uiOf(simRef.current));
  };
  const nowMs = usePoll(() => Math.floor(simRef.current.timeMs / 3600000) * 3600000);

  const scaleControls = <Toggle value={scales} options={SCALE_OPTIONS} onPick={setScales} pick={pick} />;
  const bodyControls = <BodyChips value={body} onPick={(b) => setAs({ body: b })} pick={pick} />;
  const when = <WhenControls simRef={simRef} pick={pick} />;
  const system = <SystemSelect value={as.mode} onPick={(m) => setAs({ mode: m })} pick={pick} />;
  const epochPanel = <EpochPanel year={year} ys={ys} setYear={setYear} mode={as.mode} pick={pick} digits={digits} />;

  const controls: Record<AyanStage, ReactNode> = {
    1: (
      <>
        {scaleControls}
        {bodyControls}
        {when}
        <BodyReadout simRef={simRef} asRef={asRef} pick={pick} digits={digits} />
        <DualDial simRef={simRef} asRef={asRef} pick={pick} digits={digits} />
      </>
    ),
    2: (
      <>
        {epochPanel}
        <p className={S.prose}>{pick(PRECESSION_CAUSE.torque)}</p>
      </>
    ),
    3: (
      <>
        <div className="grid gap-2">
          {KINDS.map((k) => (
            <div key={k.title.en} className={S.whyCard}>
              <h4>{pick(k.title)}</h4>
              <p>{pick(k.body)}</p>
            </div>
          ))}
        </div>
        {scaleControls}
        {bodyControls}
        <BodyReadout simRef={simRef} asRef={asRef} pick={pick} digits={digits} />
      </>
    ),
    4: (
      <>
        <div className="flex flex-wrap items-end gap-3">{system}</div>
        {when}
        <AyanBig ms={nowMs} mode={as.mode} pick={pick} digits={digits} />
      </>
    ),
    5: (
      <>
        <YearSlider year={histYear} onYear={setHistYear} pick={pick} digits={digits} />
        <div className="flex flex-wrap items-end gap-3">{system}</div>
        <AyanBig ms={msOfYear(histYear)} mode={as.mode} pick={pick} digits={digits} />
      </>
    ),
    6: (
      <>
        {epochPanel}
        <p className={S.prose}>{pick(PRECESSION_CAUSE.torque)}</p>
        <p className={S.prose}>{pick(PRECESSION_CAUSE.nutation)}</p>
      </>
    ),
    7: (
      <>
        <SystemCards value={as.mode} onPick={(m) => setAs({ mode: m })} ms={nowMs} pick={pick} digits={digits} />
        {when}
        <SystemsTable ms={nowMs} pick={pick} digits={digits} />
      </>
    ),
    8: (
      <>
        <YearSlider year={histYear} onYear={setHistYear} pick={pick} digits={digits} />
        <div className="flex flex-wrap items-end gap-3">{system}</div>
        <DayCalculator year={histYear} mode={as.mode} pick={pick} digits={digits} />
      </>
    ),
    9: (
      <>
        {scaleControls}
        {bodyControls}
        {when}
        <div className="flex flex-wrap items-end gap-3">{system}</div>
        <BodyReadout simRef={simRef} asRef={asRef} pick={pick} digits={digits} />
        <h4 className={S.groupTitle}>{pick(U.ringTitle)}</h4>
        <NakshatraRing pick={pick} digits={digits} />
        <h4 className={S.groupTitle}>{pick(U.boundaryTitle)}</h4>
        <BoundaryDemo simRef={simRef} asRef={asRef} pick={pick} digits={digits} />
      </>
    ),
    10: (
      <>
        {when}
        <div className="flex flex-wrap items-end gap-3">{system}</div>
        <LongitudeTable simRef={simRef} asRef={asRef} pick={pick} digits={digits} onPick={(b) => setAs({ body: b })} />
        <OneDegree simRef={simRef} pick={pick} digits={digits} />
        <h4 className={S.groupTitle}>{pick(U.fullMoonTitle)}</h4>
        <FullMoonNaming simRef={simRef} asRef={asRef} pick={pick} digits={digits} ne={ne} />
        <h4 className={S.groupTitle}>{pick(U.lagnaTitle)}</h4>
        <SunriseLagnaDemo simRef={simRef} asRef={asRef} pick={pick} digits={digits} ne={ne} />
      </>
    ),
  };

  const scene = (glow: THREE.Texture) => <AyanParts sim={simRef} as={asRef} frame={frame} registry={registry} glow={glow} />;
  const space = (glow: THREE.Texture) => <YearParts sim={simRef} year={year} frame={frame} registry={registry} glow={glow} />;
  const labels = (label: LabelFn) => <AyanLabels label={label} simRef={simRef} asRef={asRef} year={year} pick={pick} digits={digits} />;
  const hud = ui.space ? <EpochHud simRef={simRef} year={year} pick={pick} digits={digits} /> : <SkyHud simRef={simRef} asRef={asRef} pick={pick} digits={digits} />;
  const titles = sections.map((s) => AYAN_STAGE_TITLES[s.stage]);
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
        {mounted ? (
          <Suspense fallback={<div className={S.placeholder}>…</div>}>
            <Viewport
              sim={simRef}
              frame={frame}
              registry={registry}
              ui={ui}
              set={set}
              onReset={reset}
              onStep={(d) => goTo(ui.stage - 1 + d)}
              stageTitles={titles}
              layerKeys={LAYERS}
              speeds={SPEEDS}
              scene={scene}
              space={space}
              labels={labels}
              hud={hud}
              viewToggle={ui.space ? <span /> : <div className={S.toolGroup}>{SCALE_OPTIONS.map((o) => (
                <button key={o.v} type="button" aria-pressed={scales === o.v} onClick={() => setScales(o.v)} className={cn(S.toolBtn, scales === o.v ? S.toolOn : S.toolOff)}>
                  {pick(o.label)}
                </button>
              ))}</div>}
            />
          </Suspense>
        ) : (
          <div className={S.placeholder}>…</div>
        )}
      </div>

      <div ref={textCol} className={S.textCol}>
        <p className={S.intro}>{pick(AYAN_INTRO)}</p>
        <nav className={tmChapterNav} aria-label={pick(U.onThisPage)}>
          <span className={tmChapterNavLabel}>{pick(U.onThisPage)}</span>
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
            <div id={sec.slug} className={S.section}>
              <ArticleBody article={sec.article} sectionOffset={sec.offset} hideSeeAlso />
              <div className={S.card}>
                <div className={S.cardTitle}>{pick(SPHERE_UI.inScene)}</div>
                <ul className={S.lookList}>
                  {AYAN_LOOK[sec.stage].map((l, k) => (
                    <li key={k}>• {pick(l)}</li>
                  ))}
                </ul>
                <div className="mt-4 space-y-4">{controls[sec.stage]}</div>
              </div>
            </div>
          </div>
        ))}
        <details className={cn(S.details, "mt-8")}>
          <summary>{pick(SOURCES_TITLE)}</summary>
          <ul className={cn(S.prose, "mt-3 list-disc space-y-2 pl-5")}>
            {SOURCES.map((s, k) => (
              <li key={k}>{pick(s)}</li>
            ))}
          </ul>
        </details>
        <ArticleBody article={seeAlso} />
      </div>
    </div>
  );
}

type SimRef = { current: ReturnType<typeof newSphereSim> };
type YearRef = { current: YearState };
type AsRef = { current: AyanState };
type D = (v: string | number) => string;

/* ── The precession clock (lessons 2 and 6) ────────────────────────── */

function EpochPanel({ year, ys, setYear, mode, pick, digits }: { year: YearRef; ys: YearState; setYear: (p: Partial<YearState>) => void; mode: AyanSystem; pick: Pick; digits: D }) {
  const y = usePoll(() => Math.round(yearOfMs(year.current.epochMs ?? Date.now())));
  const real = ys.epochSpeed === REAL_YEARS_PER_S;
  const d = new Date(msOfYear(y));
  const ayan = ayanamshaAt(mode, d);
  const rate = ayanamshaRate(mode, d);
  return (
    <div className="space-y-3">
      <Toggle
        value={real ? "real" : "teach"}
        options={[
          { v: "teach", label: U.teachRate },
          { v: "real", label: U.realRate },
        ]}
        onPick={(v) => setYear({ epochSpeed: v === "real" ? REAL_YEARS_PER_S : TEACH_YEARS_PER_S, epochPlaying: true })}
        pick={pick}
      />
      <div className={S.chips}>
        <button type="button" className={cn(S.chip, S.chipOn)} onClick={() => setYear({ epochPlaying: !ys.epochPlaying })}>
          {pick(ys.epochPlaying ? U.pauseEpoch : U.playEpoch)}
        </button>
        <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => setYear({ epochMs: Date.now() })}>
          {pick(U.now)}
        </button>
      </div>
      <div className={S.readGrid}>
        <Read label={pick(U.year)} value={yearText(y, pick, digits)} />
        <Read label={pick(U.animation)} value={real ? pick(U.realTime) : `${digits(TEACH_YEARS_PER_S)} ${pick(U.yearsPerSec)}`} />
        <Read label={`${pick(U.ayanamsha)} (${pick(SYSTEM_INFO[mode].name)})`} value={digits(formatDms(ayan))} />
        <Read label={pick(U.rate)} value={`${digits(rate.toFixed(2))} ${pick(U.perYear)}`} />
      </div>
      <p className={S.readLabel}>{pick(real ? U.realNote : U.speedNote)}</p>
      {isPreciseYear(y) ? null : <p className={S.readLabel}>⚠ {pick(U.approxYear)}</p>}
    </div>
  );
}

/* ── Over the canvas ───────────────────────────────────────────────── */

function SkyHud({ simRef, asRef, pick, digits }: { simRef: SimRef; asRef: AsRef; pick: Pick; digits: D }) {
  const snap = usePoll(
    () => ({ ms: Math.floor(simRef.current.timeMs / 60000) * 60000, body: asRef.current.body, mode: asRef.current.mode }),
    (a, b) => a.ms === b.ms && a.body === b.body && a.mode === b.mode,
  );
  const r = readingOf(snap.body, new Date(snap.ms), snap.mode);
  return (
    <div className={S.hud} aria-live="off">
      <div className={S.hudTitle}>{pick(BODY_NAMES[snap.body])}</div>
      <div className={S.hudRow}>
        <div>
          <div className={S.hudLabel} style={{ color: C.trop }}>{pick(U.sayana)}</div>
          <div className={S.hudValue}>{digits(r.tropical.toFixed(2))}°</div>
        </div>
        <div>
          <div className={S.hudLabel} style={{ color: C.sid }}>{pick(U.nirayana)}</div>
          <div className={S.hudValue}>{digits(r.sidereal.toFixed(2))}°</div>
        </div>
        <div>
          <div className={S.hudLabel} style={{ color: C.arc }}>{pick(U.ayanamsha)}</div>
          <div className={S.hudValue}>{digits(r.ayanamsha.toFixed(2))}°</div>
        </div>
      </div>
    </div>
  );
}

function EpochHud({ simRef, year, pick, digits }: { simRef: SimRef; year: YearRef; pick: Pick; digits: D }) {
  const snap = usePoll(
    () => {
      const ms = year.current.epochMs ?? simRef.current.timeMs;
      return { y: Math.round(yearOfMs(ms)), a: Math.round(ayanamshaAt(year.current.ayanMode as AyanSystem, new Date(ms)) * 100) / 100 };
    },
    (a, b) => a.y === b.y && a.a === b.a,
  );
  return (
    <div className={S.hud} aria-live="off">
      <div className={S.hudRow}>
        <div>
          <div className={S.hudLabel}>{pick(U.year)}</div>
          <div className={S.hudValue}>{yearText(snap.y, pick, digits)}</div>
        </div>
        <div>
          <div className={S.hudLabel} style={{ color: C.arc }}>{pick(U.ayanamsha)}</div>
          <div className={S.hudValue}>{digits(snap.a.toFixed(2))}°</div>
        </div>
      </div>
    </div>
  );
}

function AyanLabels({ label, simRef, asRef, year, pick, digits }: { label: LabelFn; simRef: SimRef; asRef: AsRef; year: YearRef; pick: Pick; digits: D }) {
  const snap = usePoll(
    () => {
      const s = simRef.current;
      const ms = Math.floor(s.timeMs / 60000) * 60000;
      const { body, mode } = asRef.current;
      const r = readingOf(body, new Date(ms), mode);
      const sun = readingOf("sun", new Date(ms), mode);
      const ys = year.current.epochMs ?? s.timeMs;
      return { body, trop: r.tropical, sid: r.sidereal, sunTrop: sun.tropical, sunSid: sun.sidereal, ayan: liveAyanamsha(mode, s.timeMs), yAyan: ayanamshaAt(mode, new Date(ys)) };
    },
    (a, b) => a.body === b.body && Math.abs(a.trop - b.trop) < 0.01 && Math.abs(a.ayan - b.ayan) < 1e-4 && Math.abs(a.yAyan - b.yAyan) < 0.005,
  );
  const o = { dim: false } as const;
  const Y = YEAR_UI;
  const rashi = (k: number) => `${RASHIS[k]!.glyph} ${pick({ ne: RASHIS[k]!.ne, en: RASHIS[k]!.en })}`;
  return (
    <>
      {RASHIS.map((r) => label(`a-trop-${r.index}`, rashi(r.index), C.trop, { layer: "zodiacBelt" }))}
      {RASHIS.map((r) => label(`a-sid-${r.index}`, rashi(r.index), C.sid, { layer: "zodiacBelt" }))}
      {label("a-trop-zero", `${pick(U.sayana)} ${digits(0)}° · ${pick(U.equinoxPoint)}`, C.trop, { strong: true, ...o })}
      {label("a-sid-zero", `${pick(U.nirayana)} ${digits(0)}° · ${pick(U.stellarPoint)}`, C.sid, { strong: true, ...o })}
      {label("a-arc", `${pick(U.ayanamsha)} ${digits(formatDms(snap.ayan, false))}`, C.arc, { strong: true, ...o })}
      {label("a-lon-trop", `${pick(U.sayana)} ${digits(snap.trop.toFixed(1))}° · ${inRashi(snap.trop, pick, digits)}`, C.trop, { strong: true, ...o })}
      {label("a-lon-sid", `${pick(U.nirayana)} ${digits(snap.sid.toFixed(1))}° · ${inRashi(snap.sid, pick, digits)}`, C.sid, { strong: true, ...o })}
      {SKY_BODIES.map((k: SkyBody) => label(`a-body-${k}`, pick(BODY_NAMES[k]), C.body, { strong: k === snap.body, lift: true, ...o }))}
      {/* The Sun-centred scene's labels (ids from YearParts). */}
      {label("y-sun", pick(Y.sun), C.body, { strong: true, ...o })}
      {label("y-earth", pick(Y.earth), C.trop, { strong: true, ...o })}
      {label("y-ecliptic", pick(Y.ecliptic), C.sid, o)}
      {label("y-vernal", pick(Y.vernalArrow), C.trop, { strong: true, ...o, layer: "equinox" })}
      {label("y-stellar", pick(Y.stellarArrow), C.sid, { strong: true, ...o, layer: "stellar" })}
      {RASHIS.map((r) => label(`y-trop-${r.index}`, rashi(r.index), C.trop, { ...o, layer: "equinox" }))}
      {RASHIS.map((r) => label(`y-sid-${r.index}`, rashi(r.index), C.sid, { ...o, layer: "stellar" }))}
      {label("y-axis", pick(Y.axis), C.body, { ...o, layer: "axis" })}
      {label("y-cone", pick(Y.cone), C.body, { ...o, layer: "axis" })}
      {label("y-equator", pick(Y.equator), C.trop, { ...o, layer: "celestialEquator" })}
      {label("y-ecl-ring", pick(Y.ecliptic), C.sid, { ...o, layer: "ecliptic" })}
      {label("y-thuban", pick(Y.thuban), C.body, o)}
      {label("y-polaris", pick(Y.polaris), C.body, o)}
      {label("y-vega", pick(Y.vega), C.body, o)}
      {label("y-eq-line", pick(Y.vernalArrow), C.trop, { strong: true, ...o, layer: "equinox" })}
      {label("y-st-line", pick(Y.stellarArrow), C.sid, { strong: true, ...o, layer: "stellar" })}
      {label("y-ayan-arc", `${pick(U.ayanamsha)} ${digits(snap.yAyan.toFixed(2))}°`, C.arc, { strong: true, ...o })}
      {label("y-lon-trop", `${pick(Y.sun)} · ${pick(U.sayana)} ${digits(snap.sunTrop.toFixed(1))}°`, C.trop, { strong: true, ...o })}
      {label("y-lon-sid", `${pick(Y.sun)} · ${pick(U.nirayana)} ${digits(snap.sunSid.toFixed(1))}°`, C.sid, { strong: true, ...o })}
      {label("y-lon-ayan", `${pick(U.ayanamsha)} ${digits(snap.ayan.toFixed(2))}°`, C.arc, { strong: true, ...o })}
    </>
  );
}
