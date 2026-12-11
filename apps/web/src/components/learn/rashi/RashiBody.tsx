/**
 * /learn/rashi: the rashi article's own sections, each followed by a lesson
 * card that drives one shared 3D zodiac wheel on the celestial sphere. The
 * wheel grows as the reader scrolls: a bare circle, twelve equal slices, the
 * unequal IAU constellations, the tropical and sidereal frames, the Sun's
 * ingresses, the classical groupings and the ruling grahas, then a
 * searchable table. One sphere sim and one page state drive it all; the
 * scene reads them every frame and the readouts poll them.
 */
import { lazy, Suspense, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type * as THREE from "three";
import { useLanguage } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import { tmChapterNav, tmChapterNavLabel } from "@vedic-patro/design-tokens/classes/learn-classes";
import type { ArticleData, Bi } from "@vedic-patro/domain/learn/article-schema";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import { SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { BODY_NAMES, CONSTELLATION_NAMES } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { SKY_BODIES, bodyAt, constellationSpans } from "@vedic-patro/domain/learn/sky-rotation";
import { formatDms, sunLongitude, wrap360 } from "@vedic-patro/domain/learn/celestial-sphere";
import { BS_MONTHS_NE, BS_MONTH_NAMES } from "@vedic-patro/domain/calendar/bs-calendar";
import {
  AYANAMSHA_MODES,
  ELEMENTS,
  LORDS,
  QUALITIES,
  RASHIS,
  degreeInRashi,
  ingressesFrom,
  matchesRashi,
  rashiIndex,
  rashiRange,
  rashisOfLord,
  yearIngresses,
  type DrikAyanamsha,
  type Element,
  type Quality,
} from "@vedic-patro/domain/learn/rashi-zodiac";
import {
  AYANAMSHA_NAMES,
  ELEMENT_NAMES,
  ELEMENT_NOTE,
  LORD_NAMES,
  LORD_NOTE,
  QUALITY_NAMES,
  QUALITY_NOTES,
  RASHI_INTRO,
  RASHI_LESSONS,
  RASHI_NOTES,
  RASHI_UI,
  RASHI_USES,
  REFERENCE_NOTES,
  USE_KIND,
  type RashiStage,
  type RashiUse,
} from "@vedic-patro/domain/learn/rashi-zodiac-copy";
import { useLocaleDigits } from "@/i18n/digits";
import { importWithRetry } from "@/lib/lazy-route";
import { ArticleBody } from "@/lib/learn/article-render";
import { Read, type Digits, type Pick } from "../celestial-sphere/CelestialSphereBody";
import { SPHERE_COLORS, newSphereSim, type LabelRegistry, type SphereFrame, type SphereLayerKey, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { calDate, localParts, uiOf, usePoll, useScrollStage, type SphereUi } from "../celestial-sphere/use-sphere";
import type { LabelFn } from "../celestial-sphere/SphereViewport";
import { Toggle } from "../sky-rotation/SkyRotationBody";
import { RashiParts } from "@vedic-patro/ui/sphere3d/RashiParts";
import {
  CONS_COLOR,
  ELEMENT_COLOR,
  LORD_COLOR,
  QUALITY_COLOR,
  RASHI_BOOK,
  RASHI_STAGE_SPEED,
  STAGE_COLOR_BY,
  frameZero,
  liveAyanamsha,
  spanWidth,
  newRashiState,
  poseToward,
  sliceColor,
  type BandLayer,
  type RashiState,
} from "@vedic-patro/ui/sphere3d/sim/rashi-sim";

const Viewport = lazy(() => importWithRetry(() => import("../celestial-sphere/SphereViewport")));

const noopSubscribe = () => () => {};
const ARTICLE = DATA_ARTICLES.rashi!;
/** Static diagrams the 3D wheel and its cards replace. */
const REPLACED = new Set(["rashi-from-stars", "table-graha", "table-rashi"]);
const SECTIONS = ARTICLE.sections.map((sec, i) => ({
  slug: `rashi-${i + 1}`,
  stage: (i + 1) as RashiStage,
  article: { ...ARTICLE, sections: [{ ...sec, blocks: sec.blocks.filter((bl) => !(bl.kind === "diagram" && REPLACED.has(bl.id))) }] } as ArticleData,
}));
const SEE_ALSO: ArticleData = { ...ARTICLE, sections: [] };

const SPEEDS: { value: number; label: Bi }[] = [
  { value: 1800, label: RASHI_UI.speedHalfHour },
  { value: 86400, label: RASHI_UI.speedDay },
  { value: 432000, label: RASHI_UI.speedFiveDays },
  { value: 864000, label: RASHI_UI.speedTenDays },
];
const LAYERS: { key: SphereLayerKey; label: Bi }[] = (["ecliptic", "celestialEquator", "axis", "poles", "labels"] as const).map((key) => ({ key, label: SPHERE_UI[key] }));
const BAND_OPTIONS: { v: BandLayer; label: Bi }[] = [
  { v: "constellations", label: RASHI_UI.layerCons },
  { v: "signs", label: RASHI_UI.layerSigns },
  { v: "both", label: RASHI_UI.layerBoth },
];
const REF_OPTIONS = [
  { v: "tropical" as const, label: RASHI_UI.tropical },
  { v: "sidereal" as const, label: RASHI_UI.sidereal },
];
const MODES: readonly DrikAyanamsha[] = AYANAMSHA_MODES;
const SPANS = constellationSpans(new Date());
const DAY = 86400000;

export function RashiBody() {
  const lang = useLanguage();
  const ne = lang === "ne";
  const pick: Pick = (v) => (ne ? v.ne : v.en);
  const digits = useLocaleDigits();
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true, []);
  const [initial] = useState(() => {
    const s = newSphereSim(reducedMotion, RASHI_BOOK);
    return Object.assign(s, { speed: RASHI_STAGE_SPEED[1], view: "stars" as const, zodiac: "sidereal" as const });
  });
  const simRef = useRef(initial);
  const [initialRs] = useState(() => ({ ...newRashiState(), revealFrom: reducedMotion ? null : -1 }));
  const rsRef = useRef<RashiState>(initialRs);
  const frame = useRef<SphereFrame>({ gmst: 0, lst: 0, eps: 23.44, sunLon: 0, ayanamsha: 24, asc: null });
  const registry = useMemo<LabelRegistry>(() => new Map(), []);
  const [ui, setUi] = useState<SphereUi>(() => uiOf(initial));
  const set = (patch: Partial<SphereUi>) => {
    Object.assign(simRef.current, patch);
    setUi(uiOf(simRef.current));
  };
  const [rs, setRsState] = useState(() => ({ ...initialRs }));
  const setRs = (patch: Partial<RashiState>) => {
    Object.assign(rsRef.current, patch);
    setRsState({ ...rsRef.current });
  };
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const titles = ARTICLE.sections.map((s) => s.title);
  // A tap on the wheel writes the ref directly; mirror it so the cards follow.
  const selected = usePoll(() => rsRef.current.selected);

  const enterStage = (stage: RashiStage) => {
    const s = simRef.current;
    if (s.stage === stage) return;
    const patch: Partial<RashiState> = { colorBy: STAGE_COLOR_BY[stage], grouping: { kind: "none" } };
    if (stage === 2) patch.band = "both";
    else if (rsRef.current.band !== "signs") patch.band = "signs";
    if (stage === 1 && s.stage !== 1) Object.assign(patch, { bare: false, revealFrom: reducedMotion ? null : -1 });
    if (stage === 4 && s.stage !== 4) simRef.current.timeMs = Date.now();
    if (stage === 3) patch.use = "coord";
    setRs(patch);
    Object.assign(simRef.current, { book: RASHI_BOOK, stage, speed: RASHI_STAGE_SPEED[stage], playing: !s.reducedMotion, view: "stars", cameraToken: s.cameraToken + 1 });
    setUi(uiOf(simRef.current));
  };

  const { textCol, bar } = useScrollStage(SECTIONS, (st) => enterStage(st as RashiStage));
  const goTo = (i: number) => document.getElementById(SECTIONS[i]?.slug ?? "")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  const reset = () => {
    const s = simRef.current;
    const stage = s.stage as RashiStage;
    Object.assign(simRef.current, { book: RASHI_BOOK, timeMs: Date.now(), speed: RASHI_STAGE_SPEED[stage], playing: !s.reducedMotion, view: "stars", zodiac: "sidereal", cameraToken: s.cameraToken + 1 });
    setRs({ ...newRashiState(), colorBy: STAGE_COLOR_BY[stage], band: stage === 2 ? "both" : "signs" });
    setUi(uiOf(simRef.current));
  };

  /** Select a rashi (or clear) and turn the camera to it. */
  const selectRashi = (k: number | null) => {
    setRs({ selected: k });
    const s = simRef.current;
    if (k === null) {
      Object.assign(simRef.current, { book: RASHI_BOOK, cameraToken: s.cameraToken + 1 });
      return;
    }
    const lon = frameZero(s, rsRef.current) + k * 30 + 15;
    Object.assign(simRef.current, { book: { ...RASHI_BOOK, poses: { ...RASHI_BOOK.poses, [s.stage]: poseToward(lon, new Date(s.timeMs)) } }, cameraToken: s.cameraToken + 1 });
  };

  const setUse = (u: RashiUse) => {
    setRs({ use: u });
    const fast = u === "gochar";
    set({ speed: fast ? 432000 : RASHI_STAGE_SPEED[3], playing: !simRef.current.reducedMotion, ...(u === "kundali" || u === "muhurta" ? { playing: false } : {}) });
    if (u === "kundali") simRef.current.timeMs = Date.now();
  };

  const refControls = (
    <RefControls ui={ui} rs={rs} set={set} setRs={setRs} simRef={simRef} pick={pick} digits={digits} />
  );

  const controls: Record<RashiStage, ReactNode> = {
    1: (
      <>
        <div className={S.chips}>
          <Toggle value={rs.bare ? "plain" : "divided"} options={[{ v: "plain", label: RASHI_UI.plain }, { v: "divided", label: RASHI_UI.divided }]} onPick={(v) => setRs({ bare: v === "plain", revealFrom: v === "divided" && !reducedMotion ? -1 : null })} pick={pick} />
          <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => setRs({ bare: false, revealFrom: reducedMotion ? null : -1 })}>
            {pick(RASHI_UI.redraw)}
          </button>
        </div>
        <RashiChips value={selected} onPick={selectRashi} pick={pick} />
        <RashiInfo k={selected} pick={pick} digits={digits} />
      </>
    ),
    2: (
      <>
        <Toggle value={rs.band} options={BAND_OPTIONS} onPick={(v) => setRs({ band: v })} pick={pick} />
        {refControls}
        <div className={S.readLabel}>{pick(RASHI_UI.consWidth)}</div>
        <SpanBars pick={pick} digits={digits} />
        <div className={cn(S.prose, "space-y-2")}>
          <p>{pick(REFERENCE_NOTES.tropical)}</p>
          <p>{pick(REFERENCE_NOTES.sidereal)}</p>
          <p>{pick(REFERENCE_NOTES.precession)}</p>
        </div>
      </>
    ),
    3: <UsePanel use={rs.use} onPick={setUse} simRef={simRef} rsRef={rsRef} zodiac={ui.zodiac} pick={pick} digits={digits} />,
    4: (
      <>
        <div className={S.chips}>
          <button type="button" className={cn(S.chip, S.chipOn)} onClick={() => set({ playing: !ui.playing, speed: ui.playing ? ui.speed : RASHI_STAGE_SPEED[4] })}>
            {pick(ui.playing ? RASHI_UI.pause : RASHI_UI.play)}
          </button>
          <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => (simRef.current.timeMs = Date.now())}>
            {pick(RASHI_UI.today)}
          </button>
        </div>
        {refControls}
        <SunReadout simRef={simRef} rsRef={rsRef} pick={pick} digits={digits} />
        <IngressTable zodiac={ui.zodiac} mode={rs.ayanMode} tzMin={ui.tzMin} pick={pick} digits={digits} ne={ne} />
        <p className={S.readLabel}>{pick(RASHI_UI.ingressNote)}</p>
      </>
    ),
    5: <Classify rs={rs} setRs={setRs} pick={pick} />,
    6: <Lords rs={rs} setRs={setRs} pick={pick} />,
    7: (
      <>
        <RefTable selected={selected} onPick={selectRashi} pick={pick} digits={digits} />
        <RashiInfo k={selected} pick={pick} digits={digits} />
      </>
    ),
  };

  const scene = (glow: THREE.Texture) => <RashiParts sim={simRef} rs={rsRef} frame={frame} registry={registry} glow={glow} />;
  const labels = (label: LabelFn) => <RashiLabels label={label} simRef={simRef} rsRef={rsRef} frame={frame} pick={pick} digits={digits} />;
  const hud = ui.stage === 4 ? <SunHud simRef={simRef} rsRef={rsRef} frame={frame} pick={pick} digits={digits} /> : null;
  const viewToggle = (
    <div className={S.toolGroup}>
      {REF_OPTIONS.map((o) => (
        <button key={o.v} type="button" aria-pressed={ui.zodiac === o.v} onClick={() => set({ zodiac: o.v })} className={cn(S.toolBtn, ui.zodiac === o.v ? S.toolOn : S.toolOff)}>
          {pick(o.v === "tropical" ? RASHI_UI.sayana : RASHI_UI.nirayana)}
        </button>
      ))}
    </div>
  );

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
              labels={labels}
              hud={hud}
              viewToggle={viewToggle}
            />
          </Suspense>
        ) : (
          <div className={S.placeholder}>…</div>
        )}
      </div>

      <div ref={textCol} className={S.textCol}>
        <p className={S.intro}>{pick(RASHI_INTRO)}</p>
        <nav className={tmChapterNav} aria-label={pick(SPHERE_UI.progress)}>
          <span className={tmChapterNavLabel}>{pick(SPHERE_UI.progress)}</span>
          <ol>
            {SECTIONS.map((sec, i) => (
              <li key={sec.slug}>
                <a href={`#${sec.slug}`} aria-current={ui.stage === sec.stage ? "step" : undefined}>
                  <span>{digits(i + 1)}</span>
                  {pick(titles[i]!)}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        {SECTIONS.map((sec) => (
          <div key={sec.slug} id={sec.slug} className={S.section}>
            <ArticleBody article={sec.article} sectionOffset={sec.stage - 1} hideSeeAlso />
            <div className={S.card}>
              <div className={S.cardTitle}>{pick(SPHERE_UI.inScene)}</div>
              <ul className={S.lookList}>
                {RASHI_LESSONS[sec.stage - 1]!.look.map((l, k) => (
                  <li key={k}>• {pick(l)}</li>
                ))}
              </ul>
              <div className="mt-4 space-y-4">{controls[sec.stage]}</div>
            </div>
          </div>
        ))}
        <ArticleBody article={SEE_ALSO} />
      </div>
    </div>
  );
}

type SimRef = { current: SphereSim };
type RsRef = { current: RashiState };
type FrameRef = { current: SphereFrame };

const rangeText = (k: number, digits: Digits) => {
  const { from, to } = rashiRange(k);
  return digits(`${from}°–${to}°`);
};

/* ── Labels over the canvas ────────────────────────────────────────── */

function RashiLabels({ label, simRef, rsRef, frame, pick, digits }: { label: LabelFn; simRef: SimRef; rsRef: RsRef; frame: FrameRef; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => {
      const s = simRef.current;
      const r = rsRef.current;
      const zero = frameZero(s, r);
      const sun = frame.current.sunLon;
      return {
        sel: s.stage === 4 ? rashiIndex(sun - zero) : r.selected,
        colorBy: r.colorBy,
        ayan: Math.round(liveAyanamsha(r.ayanMode, s.timeMs) * 100) / 100,
        sunFrame: Math.round(wrap360(sun - zero) * 10) / 10,
        zodiac: s.zodiac,
      };
    },
    (a, b) => a.sel === b.sel && a.colorBy === b.colorBy && a.ayan === b.ayan && a.sunFrame === b.sunFrame && a.zodiac === b.zodiac,
  );
  const C = SPHERE_COLORS;
  const k = rashiIndex(snap.sunFrame);
  return (
    <>
      {RASHIS.map((r) =>
        label(`rsign-${r.index}`, `${r.glyph} ${pick({ ne: r.ne, en: r.en })}`, sliceColor(r.index, snap.colorBy, C.zodiacA, C.zodiacB), { strong: snap.sel === r.index, dim: snap.sel === null || snap.sel === r.index ? false : undefined }),
      )}
      {RASHIS.map((r) => label(`deg-${r.index}`, `${digits(r.index * 30)}°`, C.axis, { layer: "labels" }))}
      {SPANS.map((s) => label(`cons-${s.key}`, pick(CONSTELLATION_NAMES[s.key]!), CONS_COLOR, { layer: "labels" }))}
      {label("ayanArc", `${pick(RASHI_UI.ayanamsha)} ${digits(snap.ayan.toFixed(2))}°`, C.marker, { strong: true, dim: false })}
      {label("sidZero", pick(RASHI_UI.sidZero), C.marker, { dim: false, lift: true })}
      {label("coordArc", `λ = ${digits(snap.sunFrame.toFixed(1))}° = ${RASHIS[k]!.glyph} ${pick({ ne: RASHIS[k]!.ne, en: RASHIS[k]!.en })} ${digits(degreeInRashi(snap.sunFrame).toFixed(1))}°`, C.sun, { strong: true, dim: false })}
      {label("sankranti", `${pick(RASHI_UI.sankranti)} · ${RASHIS[k]!.glyph} ${pick({ ne: RASHIS[k]!.ne, en: RASHIS[k]!.en })}`, C.marker, { strong: true, dim: false, lift: true })}
      {RASHIS.map((r) => label(`lord-${r.index}`, pick(LORD_NAMES[r.lord]), LORD_COLOR(r.lord), { strong: true }))}
      {SKY_BODIES.filter((b) => b !== "sun").map((b) => label(`graha-${b}`, pick(BODY_NAMES[b]), C.axis, { strong: true, lift: true }))}
    </>
  );
}

/** The Sun's walk: longitude, rashi and the next ingress, over the canvas. */
function SunHud({ simRef, rsRef, frame, pick, digits }: { simRef: SimRef; rsRef: RsRef; frame: FrameRef; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => {
      const lon = wrap360(frame.current.sunLon - frameZero(simRef.current, rsRef.current));
      return { lon: Math.round(lon * 10) / 10 };
    },
    (a, b) => a.lon === b.lon,
  );
  const k = rashiIndex(snap.lon);
  const r = RASHIS[k]!;
  return (
    <div className={S.hud} aria-live="off">
      <div className={S.hudTitle}>
        {r.glyph} {pick({ ne: r.ne, en: r.en })}
      </div>
      <div className={S.hudRow}>
        <div>
          <div className={S.hudLabel}>{pick(RASHI_UI.sunLon)}</div>
          <div className={S.hudValue}>{digits(`${snap.lon.toFixed(1)}°`)}</div>
        </div>
        <div>
          <div className={S.hudLabel}>{pick(RASHI_UI.nextIngress)}</div>
          <div className={S.hudValue}>
            {RASHIS[(k + 1) % 12]!.glyph} {digits(`${((k + 1) * 30) % 360}°`)}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Lesson controls ───────────────────────────────────────────────── */

function RashiChips({ value, onPick, pick }: { value: number | null; onPick: (k: number | null) => void; pick: Pick }) {
  return (
    <div>
      <div className={S.readLabel}>{pick(RASHI_UI.pickRashi)}</div>
      <div className={cn(S.chips, "mt-1.5")}>
        {RASHIS.map((r) => (
          <button key={r.index} type="button" aria-pressed={value === r.index} onClick={() => onPick(value === r.index ? null : r.index)} className={cn(S.chip, value === r.index ? S.chipOn : S.chipOff)}>
            {r.glyph} {pick({ ne: r.ne, en: r.en })}
          </button>
        ))}
      </div>
    </div>
  );
}

function RashiInfo({ k, pick, digits }: { k: number | null; pick: Pick; digits: Digits }) {
  if (k === null) return null;
  const r = RASHIS[k]!;
  return (
    <div className={S.compareCard}>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl" style={{ color: sliceColor(k, "element", "", "") }}>
          {r.glyph}
        </span>
        <span className={S.infoName}>{pick({ ne: r.ne, en: r.en })}</span>
        <span className="text-sm text-[var(--tm-ink-dim)]">
          {r.sa} · {r.iast}
        </span>
      </div>
      <div className={cn(S.readGrid, "mt-3")}>
        <Read label={pick(RASHI_UI.range)} value={rangeText(k, digits)} />
        <Read label={pick(RASHI_UI.symbol)} value={pick(r.symbol)} />
        <Read label={pick(RASHI_UI.lord)} value={pick(LORD_NAMES[r.lord])} />
        <Read label={pick(RASHI_UI.quality)} value={pick(QUALITY_NAMES[r.quality])} />
        <Read label={pick(RASHI_UI.element)} value={pick(ELEMENT_NAMES[r.element])} />
        <Read label={pick(RASHI_UI.month)} value={pick({ ne: BS_MONTHS_NE[k]!, en: BS_MONTH_NAMES[k]! })} />
      </div>
      <p className={cn(S.prose, "mt-3")}>{pick(RASHI_NOTES[k]!)}</p>
    </div>
  );
}

function RefControls({
  ui,
  rs,
  set,
  setRs,
  simRef,
  pick,
  digits,
}: {
  ui: SphereUi;
  rs: RashiState;
  set: (p: Partial<SphereUi>) => void;
  setRs: (p: Partial<RashiState>) => void;
  simRef: SimRef;
  pick: Pick;
  digits: Digits;
}) {
  const ayan = usePoll(() => Math.round(liveAyanamsha(rs.ayanMode, simRef.current.timeMs) * 1000) / 1000);
  return (
    <div className="space-y-3">
      <Toggle value={ui.zodiac} options={REF_OPTIONS} onPick={(v) => set({ zodiac: v })} pick={pick} />
      {ui.zodiac === "sidereal" ? (
        <div className="flex flex-wrap items-end gap-3">
          <label className={S.field}>
            {pick(RASHI_UI.convention)}
            <select value={rs.ayanMode} onChange={(e) => setRs({ ayanMode: e.target.value as DrikAyanamsha })} className={S.input}>
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {pick(AYANAMSHA_NAMES[m])}
                </option>
              ))}
            </select>
          </label>
          <Read label={pick(RASHI_UI.ayanamsha)} value={digits(formatDms(ayan, false))} />
        </div>
      ) : null}
    </div>
  );
}

function SpanBars({ pick, digits }: { pick: Pick; digits: Digits }) {
  return (
    <div className="space-y-1.5">
      {SPANS.map((s) => {
        const w = spanWidth(s);
        return (
          <div key={s.key} className={cn(S.barRow, "grid-cols-[7.5rem_1fr_3.5rem]")}>
            <span className="truncate text-[var(--tm-ink)]">{pick(CONSTELLATION_NAMES[s.key]!)}</span>
            <div className={cn(S.barTrack, "relative")}>
              <div className={S.barFill} style={{ width: `${(w / 45) * 100}%`, background: CONS_COLOR }} />
              {/* The 30° every rashi gets, for comparison. */}
              <span className={S.equalMark} style={{ left: `${(30 / 45) * 100}%` }} />
            </div>
            <span className="text-right tabular-nums text-[var(--tm-ink-dim)]">{digits(`${w.toFixed(1)}°`)}</span>
          </div>
        );
      })}
      <p className={S.readLabel}>| = {pick(RASHI_UI.equalWidth)}</p>
    </div>
  );
}

function UsePanel({ use, onPick, simRef, rsRef, zodiac, pick, digits }: { use: RashiUse; onPick: (u: RashiUse) => void; simRef: SimRef; rsRef: RsRef; zodiac: string; pick: Pick; digits: Digits }) {
  const cur = RASHI_USES.find((u) => u.key === use)!;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-2">
        {RASHI_USES.map((u) => (
          <button key={u.key} type="button" aria-pressed={use === u.key} onClick={() => onPick(u.key)} className={cn(S.motionCard, use === u.key ? S.motionOn : S.motionOff)}>
            <span className="block text-sm font-semibold text-[var(--tm-ink)]">
              {u.letter}. {pick(u.title)}
            </span>
            <span className={S.motionMeta}>{pick(USE_KIND[u.kind])}</span>
          </button>
        ))}
      </div>
      <p className={S.prose}>
        <span className={S.kindBadge}>{pick(USE_KIND[cur.kind])}</span>
        {pick(cur.body)}
      </p>
      {use === "kundali" || use === "gochar" || use === "muhurta" ? <GrahaTable simRef={simRef} rsRef={rsRef} zodiac={zodiac} pick={pick} digits={digits} /> : <SunReadout simRef={simRef} rsRef={rsRef} pick={pick} digits={digits} />}
      {use === "gochar" ? <p className={S.readLabel}>{pick(RASHI_UI.gocharFast)}</p> : null}
    </div>
  );
}

function SunReadout({ simRef, rsRef, pick, digits }: { simRef: SimRef; rsRef: RsRef; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => ({ hour: Math.floor(simRef.current.timeMs / 3600000), mode: rsRef.current.ayanMode }),
    (a, b) => a.hour === b.hour && a.mode === b.mode,
  );
  const date = new Date(snap.hour * 3600000);
  const trop = sunLongitude(date);
  const ayan = liveAyanamsha(snap.mode, date.getTime());
  const sid = wrap360(trop - ayan);
  const next = useMemo(() => ingressesFrom(snap.hour * 3600000, "sidereal", snap.mode)[0]!, [snap.hour, snap.mode]);
  const days = (next.ms - snap.hour * 3600000) / DAY;
  const name = (lon: number) => `${RASHIS[rashiIndex(lon)]!.glyph} ${pick({ ne: RASHIS[rashiIndex(lon)]!.ne, en: RASHIS[rashiIndex(lon)]!.en })} ${digits(degreeInRashi(lon).toFixed(2))}°`;
  return (
    <div className={S.readGrid}>
      <Read label={`${pick(RASHI_UI.sunLon)} · ${pick(RASHI_UI.sayana)}`} value={digits(formatDms(trop, false))} />
      <Read label={`${pick(RASHI_UI.sunLon)} · ${pick(RASHI_UI.nirayana)}`} value={digits(formatDms(sid, false))} />
      <Read label={`${pick(RASHI_UI.sunIn)} (${pick(RASHI_UI.sayana)})`} value={name(trop)} />
      <Read label={`${pick(RASHI_UI.sunIn)} (${pick(RASHI_UI.nirayana)})`} value={name(sid)} />
      <Read label={`${pick(RASHI_UI.nextIngress)} (${pick(RASHI_UI.sankranti)})`} value={`${RASHIS[next.rashi]!.glyph} ${pick({ ne: RASHIS[next.rashi]!.ne, en: RASHIS[next.rashi]!.en })} · ${digits(days.toFixed(1))} ${pick(RASHI_UI.inDays)}`} />
    </div>
  );
}

function GrahaTable({ simRef, rsRef, zodiac, pick, digits }: { simRef: SimRef; rsRef: RsRef; zodiac: string; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => ({ hour: Math.floor(simRef.current.timeMs / 3600000), mode: rsRef.current.ayanMode }),
    (a, b) => a.hour === b.hour && a.mode === b.mode,
  );
  const date = new Date(snap.hour * 3600000);
  const ayan = zodiac === "sidereal" ? liveAyanamsha(snap.mode, date.getTime()) : 0;
  return (
    <table className={S.table}>
      <thead>
        <tr>
          <th>{pick(RASHI_UI.grahaPlaces)}</th>
          <th>{pick(RASHI_UI.rashi)}</th>
          <th>{pick(RASHI_UI.degree)}</th>
        </tr>
      </thead>
      <tbody className="font-num tabular-nums text-[var(--tm-ink)]">
        {SKY_BODIES.map((b) => {
          const lon = wrap360(bodyAt(b, date).lon - ayan);
          const r = RASHIS[rashiIndex(lon)]!;
          return (
            <tr key={b}>
              <td>{pick(BODY_NAMES[b])}</td>
              <td>
                {r.glyph} {pick({ ne: r.ne, en: r.en })}
              </td>
              <td>{digits(`${degreeInRashi(lon).toFixed(1)}°`)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function IngressTable({ zodiac, mode, tzMin, pick, digits, ne }: { zodiac: "tropical" | "sidereal"; mode: DrikAyanamsha; tzMin: number; pick: Pick; digits: Digits; ne: boolean }) {
  const thisYear = new Date().getUTCFullYear();
  const [year, setYear] = useState(thisYear);
  const rows = useMemo(() => yearIngresses(year, zodiac, mode), [year, zodiac, mode]);
  const prev = useMemo(() => yearIngresses(year - 1, zodiac, mode), [year, zodiac, mode]);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className={S.readLabel}>{pick(RASHI_UI.ingressTable)}</span>
        {[thisYear - 1, thisYear, thisYear + 1].map((y) => (
          <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)} className={cn(S.chip, year === y ? S.chipOn : S.chipOff)}>
            {digits(y)}
          </button>
        ))}
      </div>
      <table className={S.table}>
        <thead>
          <tr>
            <th>{pick(RASHI_UI.rashi)}</th>
            <th>{pick(RASHI_UI.date)}</th>
            <th>{pick(RASHI_UI.vsLastYear)}</th>
          </tr>
        </thead>
        <tbody className="font-num tabular-nums text-[var(--tm-ink)]">
          {rows.map((g, i) => {
            const { date, time } = localParts(g.ms, tzMin);
            const shift = (g.ms - prev[i]!.ms) / DAY - 365;
            const r = RASHIS[g.rashi]!;
            return (
              <tr key={g.rashi}>
                <td>
                  {r.glyph} {pick({ ne: r.ne, en: r.en })}
                </td>
                <td>{digits(`${calDate(date, ne)} ${time}`)}</td>
                <td className="text-[var(--tm-ink-dim)]">{digits(`${shift >= 0 ? "+" : "−"}${Math.abs(shift * 24).toFixed(1)} h`)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Classify({ rs, setRs, pick }: { rs: RashiState; setRs: (p: Partial<RashiState>) => void; pick: Pick }) {
  const g = rs.grouping;
  return (
    <div className="space-y-4">
      <div className={S.readLabel}>{pick(RASHI_UI.qualities)}</div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2">
        {QUALITIES.map((q) => {
          const on = g.kind === "quality" && g.q === q;
          return (
            <button key={q} type="button" aria-pressed={on} onClick={() => setRs({ grouping: on ? { kind: "none" } : { kind: "quality", q }, colorBy: "quality" })} className={cn(S.motionCard, on ? S.motionOn : S.motionOff)}>
              <span className={S.groupTitle}>
                <span className="size-2.5 rounded-full" style={{ background: QUALITY_COLOR[q] }} />
                {pick(QUALITY_NAMES[q])}
              </span>
              <span className={S.motionMeta}>{groupNames(RASHIS.filter((r) => r.quality === q).map((r) => r.index), pick)}</span>
            </button>
          );
        })}
      </div>
      {g.kind === "quality" ? <p className={S.prose}>{pick(QUALITY_NOTES[g.q])}</p> : null}

      <p className="text-sm font-semibold text-[var(--tm-ink)]">{pick(RASHI_UI.elements)}</p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-2">
        {ELEMENTS.map((e) => {
          const on = g.kind === "element" && g.e === e;
          return (
            <button key={e} type="button" aria-pressed={on} onClick={() => setRs({ grouping: on ? { kind: "none" } : { kind: "element", e }, colorBy: "element" })} className={cn(S.motionCard, on ? S.motionOn : S.motionOff)}>
              <span className={S.groupTitle}>
                <span className="size-2.5 rounded-full" style={{ background: ELEMENT_COLOR[e] }} />
                {pick(ELEMENT_NAMES[e])}
              </span>
              <span className={S.motionMeta}>{groupNames(RASHIS.filter((r) => r.element === e).map((r) => r.index), pick)}</span>
            </button>
          );
        })}
      </div>
      <p className={S.prose}>{pick(ELEMENT_NOTE)}</p>
      <p className={S.readLabel}>{pick(RASHI_UI.tradition)}</p>
    </div>
  );
}

const groupNames = (ks: number[], pick: Pick) => ks.map((k) => pick({ ne: RASHIS[k]!.ne, en: RASHIS[k]!.en })).join(" · ");

function Lords({ rs, setRs, pick }: { rs: RashiState; setRs: (p: Partial<RashiState>) => void; pick: Pick }) {
  const g = rs.grouping;
  const cur = g.kind === "lord" ? g.l : null;
  return (
    <div className="space-y-3">
      <div className={S.readLabel}>{pick(RASHI_UI.lords)}</div>
      <div className={S.chips}>
        {LORDS.map((l) => (
          <button key={l} type="button" aria-pressed={cur === l} onClick={() => setRs({ grouping: cur === l ? { kind: "none" } : { kind: "lord", l } })} className={cn(S.chip, cur === l ? S.chipOn : S.chipOff)}>
            <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: LORD_COLOR(l) }} />
            {pick(LORD_NAMES[l])}
          </button>
        ))}
      </div>
      {cur ? (
        <div className={S.readGrid}>
          <Read label={pick(RASHI_UI.lord)} value={pick(LORD_NAMES[cur])} />
          <Read label={pick(RASHI_UI.ruledSigns)} value={rashisOfLord(cur).map((k) => `${RASHIS[k]!.glyph} ${pick({ ne: RASHIS[k]!.ne, en: RASHIS[k]!.en })}`).join(" · ")} />
        </div>
      ) : null}
      <p className={S.prose}>{pick(LORD_NOTE)}</p>
    </div>
  );
}

function RefTable({ selected, onPick, pick, digits }: { selected: number | null; onPick: (k: number | null) => void; pick: Pick; digits: Digits }) {
  const [q, setQ] = useState("");
  const [el, setEl] = useState<Element | "">("");
  const [qu, setQu] = useState<Quality | "">("");
  const rows = RASHIS.filter((r) => matchesRashi(r, q) && (!el || r.element === el) && (!qu || r.quality === qu));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className={cn(S.field, "min-w-40 flex-1")}>
          {pick(RASHI_UI.search)}
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} className={S.input} />
        </label>
        <label className={S.field}>
          {pick(RASHI_UI.element)}
          <select value={el} onChange={(e) => setEl(e.target.value as Element | "")} className={S.input}>
            <option value="">{pick(RASHI_UI.allElements)}</option>
            {ELEMENTS.map((e) => (
              <option key={e} value={e}>
                {pick(ELEMENT_NAMES[e])}
              </option>
            ))}
          </select>
        </label>
        <label className={S.field}>
          {pick(RASHI_UI.quality)}
          <select value={qu} onChange={(e) => setQu(e.target.value as Quality | "")} className={S.input}>
            <option value="">{pick(RASHI_UI.allQualities)}</option>
            {QUALITIES.map((x) => (
              <option key={x} value={x}>
                {pick(QUALITY_NAMES[x])}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className={cn(S.table, S.wideTable)}>
          <thead>
            <tr>
              <th>{pick(RASHI_UI.order)}</th>
              <th>{pick(RASHI_UI.rashi)}</th>
              <th>{pick(RASHI_UI.sanskrit)}</th>
              <th>{pick(RASHI_UI.symbol)}</th>
              <th>{pick(RASHI_UI.range)}</th>
              <th>{pick(RASHI_UI.lord)}</th>
              <th>{pick(RASHI_UI.element)}</th>
              <th>{pick(RASHI_UI.quality)}</th>
              <th>{pick(RASHI_UI.parity)}</th>
            </tr>
          </thead>
          <tbody className="text-[var(--tm-ink)]">
            {rows.map((r) => (
              <tr
                key={r.index}
                tabIndex={0}
                aria-selected={selected === r.index}
                onClick={() => onPick(selected === r.index ? null : r.index)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(selected === r.index ? null : r.index))}
                className={cn(S.row, selected === r.index && S.rowOn)}
              >
                <td className="font-num tabular-nums">{digits(r.index + 1)}</td>
                <td className="font-semibold">
                  {r.glyph} {r.ne}
                  <span className="ml-1 text-xs font-normal text-[var(--tm-ink-dim)]">{r.en}</span>
                </td>
                <td>
                  {r.sa} <span className="text-xs text-[var(--tm-ink-dim)]">{r.iast}</span>
                </td>
                <td>{pick(r.symbol)}</td>
                <td className="font-num tabular-nums">{rangeText(r.index, digits)}</td>
                <td>
                  <span className="mr-1 inline-block size-2 rounded-full" style={{ background: LORD_COLOR(r.lord) }} />
                  {pick(LORD_NAMES[r.lord])}
                </td>
                <td style={{ color: ELEMENT_COLOR[r.element] }}>{pick(ELEMENT_NAMES[r.element])}</td>
                <td>{pick(QUALITY_NAMES[r.quality])}</td>
                <td>{pick(r.odd ? RASHI_UI.odd : RASHI_UI.even)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <p className={cn(S.readLabel, "mt-2")}>{pick(RASHI_UI.noMatch)}</p> : null}
      </div>
    </div>
  );
}
