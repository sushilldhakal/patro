/**
 * /learn/sayana-nirayana-year — "The Solar Year and How It Is Measured": ten
 * lessons in three parts beside one Sun-centred 3D model (with the shared
 * celestial sphere as the observer's view). One sphere sim and one year state
 * drive every picture on one clock; the scene reads them every frame and the
 * readouts poll them, so a playing year never re-renders the page. All
 * astronomy comes from @vedic-patro/domain/learn/solar-year.
 */
import { lazy, Suspense, useMemo, useRef, useState, useSyncExternalStore, type MutableRefObject, type ReactNode } from "react";
import { Earth as EarthIcon, Orbit as OrbitIcon } from "lucide-react";
import type * as THREE from "three";
import { useLanguage } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { CONSTELLATION_NAMES } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { constellationSpans } from "@vedic-patro/domain/learn/sky-rotation";
import { formatDms, nextSunLongitude, signOf, sunLongitude, wrap360 } from "@vedic-patro/domain/learn/celestial-sphere";
import { ayanamshaAt as suryaAyanaChalana } from "@vedic-patro/domain/astronomy/siddhanta-offline";
import { julianDay } from "@vedic-patro/domain/astronomy/sky3d/orbital-model";
import {
  AYANAMSHA_MODES,
  SIDEREAL_YEAR_DAYS,
  SURYA_YEAR_DAYS,
  accumulate,
  ayanamshaOf,
  centuriesOf,
  measuredYear,
  nepalCivilDay,
  nextSankranti,
  precessionDeg,
  precessionPeriodYears,
  precessionRateArcsecPerYear,
  previousSankranti,
  sankrantisFrom,
  splitDays,
  sunSidereal,
  suryaSunLongitude,
  suryaTithi,
  tropicalYearDays,
  yearGapDays,
  type DrikAyanamsha,
} from "@vedic-patro/domain/learn/solar-year";
import {
  AYANAMSHA_INFO,
  BS_LAYERS,
  SS_EVIDENCE,
  YEAR_COMPARE,
  YEAR_INTRO,
  YEAR_PARTS,
  YEAR_PROS,
  YEAR_SECTIONS,
  YEAR_UI as U,
  YEAR_WHY,
  type YearStage,
} from "@vedic-patro/domain/learn/solar-year-copy";
import { SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { RASHI_NAMES, RASHI_NAMES_NE, TITHI_NAMES, TITHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { adToBS, bsToAdOrNull, BS_MONTHS_NE, BS_MONTH_NAMES, WEEKDAYS_EN, WEEKDAYS_NE } from "@vedic-patro/domain/calendar/bs-calendar";
import { useLocaleDigits } from "@/i18n/digits";
import { importWithRetry } from "@/lib/lazy-route";
import { Read, type Digits, type Pick } from "../celestial-sphere/CelestialSphereBody";
import { LessonColumn } from "../celestial-sphere/LessonColumn";
import { HOME, newSphereSim, type LabelRegistry, type SphereFrame, type SphereLayerKey, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { localParts, uiOf, usePoll, useScrollStage, type SphereUi } from "../celestial-sphere/use-sphere";
import type { LabelFn } from "../celestial-sphere/SphereViewport";
import { Constellations, ZodiacBelt } from "@vedic-patro/ui/sphere3d/RotParts";
import { Toggle } from "../sky-rotation/SkyRotationBody";
import { newRotState, type RotState } from "@vedic-patro/ui/sphere3d/sim/rot-sim";
import { YearParts } from "@vedic-patro/ui/sphere3d/YearParts";
import {
  DAY,
  EPOCH_STAGES,
  FOLLOW_STAGES,
  YEAR_BOOK,
  YEAR_COLORS as C,
  YEAR_STAGE_SPEED,
  aim,
  msOfYear,
  newYearState,
  yearOfMs,
  type YearState,
  type ZodiacView,
} from "@vedic-patro/ui/sphere3d/sim/year-sim";

const Viewport = lazy(() => importWithRetry(() => import("../celestial-sphere/SphereViewport")));

type SimRef = MutableRefObject<SphereSim>;
type YearRef = MutableRefObject<YearState>;
type Common = { simRef: SimRef; year: YearRef; pick: Pick; digits: Digits };

const NPT = 345;
const noopSubscribe = () => () => {};
const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"].map((g) => `${g}︎`);
const SPEEDS: { value: number; label: Bi }[] = [
  { value: 86400, label: U.speedDay },
  { value: 432000, label: U.speedFiveDays },
  { value: 864000, label: U.speedTenDays },
  { value: 2592000, label: U.speedMonth },
  ...[86400, 864000, 2592000].map((v, i) => ({ value: -v, label: { ne: `◀ ${[U.speedDay, U.speedTenDays, U.speedMonth][i]!.ne}`, en: `◀ ${[U.speedDay, U.speedTenDays, U.speedMonth][i]!.en}` } })),
];
const LAYER_LABEL: Partial<Record<SphereLayerKey, Bi>> = {
  equinox: U.equinox,
  stellar: U.stellar,
  celestialEquator: U.equator,
  ecliptic: U.ecliptic,
  axis: U.precessionAxis,
  labels: SPHERE_UI.labels,
};
const LAYERS = (Object.keys(LAYER_LABEL) as SphereLayerKey[]).map((key) => ({ key, label: LAYER_LABEL[key]! }));
/** Which "why" panels each lesson keeps beside it. */
const WHY_OF: Record<YearStage, number[]> = { 1: [2], 2: [], 3: [3], 4: [0], 5: [0, 1], 6: [2], 7: [], 8: [3], 9: [0, 1], 10: [] };
const ZODIAC_OPTIONS: { v: ZodiacView; label: Bi }[] = [
  { v: "tropical", label: U.zodiacSigns },
  { v: "sidereal", label: U.zodiacSid },
  { v: "constellations", label: U.zodiacCons },
];
const SPANS = [1, 10, 50, 100, 500, 1000, 2000];
const EXAGGERATIONS = [1, 100, 1000, 5000];
const EPOCH_SPEEDS = [10, 100, 500, 2000];

/* ── Formatting ────────────────────────────────────────────────────── */

/** "365 d 5 h 48 m 45.2 s" (whole days left out when zero). */
function dur(days: number, pick: Pick, digits: Digits, secDigits = 1) {
  const p = splitDays(days);
  const parts = [p.d ? `${p.d}${pick(U.daysShort)}` : "", p.d || p.h ? `${p.h}${pick(U.hoursShort)}` : "", `${p.m}${pick(U.minutesShort)}`, `${p.s.toFixed(secDigits)}${pick(U.secondsShort)}`];
  return digits(parts.filter(Boolean).join(" "));
}

/** A BS date, or null outside the bundled table (the converter would quietly clamp). */
function safeBs(ms: number): { year: number; month: number; day: number } | null {
  const day = nepalCivilDay(ms);
  const b = adToBS(day);
  return bsToAdOrNull(b.year, b.month, b.day)?.getTime() === day.getTime() ? b : null;
}

/** An instant on Nepal's clock: BS date in Nepali (never an English month), ISO date in English. */
function when(ms: number, ne: boolean, digits: Digits, withTime = true) {
  const { date, time } = localParts(ms, NPT);
  const bs = ne ? safeBs(ms) : null;
  const d = bs ? `${bs.year} ${BS_MONTHS_NE[bs.month - 1]} ${bs.day}` : date;
  return digits(withTime ? `${d} ${time}` : d);
}

const yearLabel = (y: number, pick: Pick, digits: Digits) => {
  const r = Math.round(y);
  return r <= 0 ? `${pick(U.bce)} ${digits(1 - r)}` : `${digits(r)} ${pick(U.ce)}`;
};

function tithiName(n: number, ne: boolean, pick: Pick) {
  const names = ne ? TITHI_NAMES_NE : TITHI_NAMES;
  if (n === 30) return pick(U.amavasya);
  if (n === 15) return names[14]!;
  return `${pick(n < 15 ? U.shukla : U.krishna)} ${names[(n - 1) % 15]}`;
}

/* ── The page ──────────────────────────────────────────────────────── */

export function SolarYearBody({ page }: { page: MergedPage }) {
  const lang = useLanguage();
  const ne = lang === "ne";
  const pick: Pick = (v) => (ne ? v.ne : v.en);
  const digits = useLocaleDigits();
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true, []);
  const [initial] = useState(() => {
    const s = newSphereSim(reducedMotion, YEAR_BOOK);
    return Object.assign(s, { speed: YEAR_STAGE_SPEED[1], view: "ground" as SphereSim["view"], zodiac: "sidereal" as SphereSim["zodiac"], space: true });
  });
  const simRef = useRef(initial);
  const [initialYear] = useState(() => newYearState(initial.timeMs));
  const year = useRef<YearState>(initialYear);
  const [initialRot] = useState(() => newRotState(initial.timeMs));
  const rot = useRef<RotState>(initialRot);
  const frame = useRef<SphereFrame>({ gmst: 0, lst: 0, eps: 23.44, sunLon: 0, ayanamsha: 24, asc: null });
  const registry = useMemo<LabelRegistry>(() => new Map(), []);
  const [ui, setUi] = useState<SphereUi>(() => uiOf(initial));
  const set = (patch: Partial<SphereUi>) => {
    Object.assign(simRef.current, patch);
    setUi(uiOf(simRef.current));
  };
  const [ys, setYs] = useState(() => ({ ...initialYear }));
  const setYear = (patch: Partial<YearState>) => {
    Object.assign(year.current, patch);
    setYs({ ...year.current });
  };
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const reframe = () => {
    const s = simRef.current;
    aim(s, year.current);
    s.cameraToken++;
    setUi(uiOf(s));
    setYs({ ...year.current });
  };

  const setZodiac = (v: ZodiacView) => {
    rot.current.zodiacView = v === "constellations" ? "constellations" : "signs";
    if (v !== "constellations") simRef.current.zodiac = v;
    setYear({ zodiacView: v });
    setUi(uiOf(simRef.current));
  };

  const enterStage = (stage: YearStage) => {
    const s = simRef.current;
    if (s.stage === stage) return;
    const now = s.timeMs;
    const epoch = EPOCH_STAGES.includes(stage);
    Object.assign(year.current, {
      follow: FOLLOW_STAGES.includes(stage),
      seek: null,
      epochMs: epoch ? (year.current.epochMs ?? now) : null,
      epochPlaying: stage === 5 && !s.reducedMotion,
      lapStartMs: now,
      exAnchorMs: now,
      exaggeration: stage === 4 ? year.current.exaggeration : 1,
    });
    if (stage === 6 || stage === 8) setZodiac(stage === 8 ? "sidereal" : year.current.zodiacView);
    Object.assign(s, { stage, space: true, speed: YEAR_STAGE_SPEED[stage], playing: !s.reducedMotion });
    reframe();
  };
  const { textCol, bar } = useScrollStage(YEAR_SECTIONS, (st) => enterStage(st as YearStage));

  const goTo = (i: number) => document.getElementById(YEAR_SECTIONS[i]?.slug ?? "")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  const reset = () => {
    const s = simRef.current;
    const stage = s.stage as YearStage;
    const now = Date.now();
    Object.assign(s, { timeMs: now, ...HOME, speed: YEAR_STAGE_SPEED[stage], playing: !s.reducedMotion, space: true });
    Object.assign(year.current, newYearState(now), {
      follow: FOLLOW_STAGES.includes(stage),
      epochMs: EPOCH_STAGES.includes(stage) ? now : null,
      epochPlaying: stage === 5 && !s.reducedMotion,
      zodiacView: year.current.zodiacView,
      ayanMode: year.current.ayanMode,
      accumYears: year.current.accumYears,
    });
    reframe();
  };
  const setSpace = (space: boolean) => {
    Object.assign(simRef.current, { space, view: "ground" });
    reframe();
  };
  /** Glide the year clock (and the Earth along its orbit) to an instant. */
  const seekTo = (ms: number) => {
    year.current.seek = { from: simRef.current.timeMs, to: ms, t: 0 };
    set({ playing: false });
  };
  const restartLap = () => setYear({ lapStartMs: simRef.current.timeMs, exAnchorMs: simRef.current.timeMs });
  const reverse = () => set({ speed: -simRef.current.speed || -86400, playing: true });
  const common: Common = { simRef, year, pick, digits };
  const chips = (keys: SphereLayerKey[]) => (
    <div className={S.chips}>
      {keys.map((k) => (
        <button key={k} type="button" aria-pressed={ui.layers[k]} onClick={() => set({ layers: { ...ui.layers, [k]: !ui.layers[k] } })} className={cn(S.chip, ui.layers[k] ? S.chipOn : S.chipOff)}>
          {pick(LAYER_LABEL[k]!)}
        </button>
      ))}
    </div>
  );
  const time = (
    <TimeBar ui={ui} pick={pick} onPlay={() => set({ playing: !ui.playing })} onReverse={reverse} onRestart={restartLap}>
      <YearPick {...common} onSet={() => setYear({ lapStartMs: simRef.current.timeMs, exAnchorMs: simRef.current.timeMs })} />
    </TimeBar>
  );

  const controls: Record<YearStage, ReactNode> = {
    1: (
      <>
        {time}
        <SunReadout {...common} ne={ne} />
        {chips(["equinox", "stellar", "ecliptic"])}
        <p className={S.readLabel}>{pick(U.notToScale)}</p>
      </>
    ),
    2: (
      <>
        <Toggle value={ys.zodiacView} options={ZODIAC_OPTIONS} onPick={setZodiac} pick={pick} />
        {time}
        <SunReadout {...common} ne={ne} full />
      </>
    ),
    3: (
      <>
        <ThreeYears {...common} ne={ne} onSeek={(ms) => { restartLap(); seekTo(ms); }} />
        {chips(["equinox", "stellar"])}
      </>
    ),
    4: (
      <>
        {time}
        <YearLengths {...common} ne={ne} lapStartMs={ys.lapStartMs} onSeek={seekTo} />
        <Exaggerate value={ys.exaggeration} pick={pick} digits={digits} onPick={(k) => setYear({ exaggeration: k, exAnchorMs: simRef.current.timeMs, lapStartMs: simRef.current.timeMs })} />
        <CompareTable pick={pick} />
      </>
    ),
    5: (
      <>
        <EpochControls {...common} ys={ys} setYear={setYear} min={-13000} max={15000} />
        <PrecessionReadout {...common} />
        {chips(["axis", "celestialEquator", "ecliptic", "equinox", "stellar"])}
      </>
    ),
    6: (
      <>
        <AyanamshaPicker value={ys.ayanMode} pick={pick} onPick={(m) => setYear({ ayanMode: m })} />
        {time}
        <AyanamshaReadout {...common} ne={ne} />
      </>
    ),
    7: (
      <>
        <EpochControls {...common} ys={ys} setYear={setYear} min={-500} max={3500} still />
        <SuryaReadout {...common} />
        <Evidence pick={pick} />
      </>
    ),
    8: (
      <>
        <BikramSambat {...common} ne={ne} onSeek={seekTo} />
      </>
    ),
    9: <Accumulation {...common} ys={ys} onPick={(n) => setYear({ accumYears: n })} />,
    10: <WhichCorrect pick={pick} />,
  };

  const viewToggle = (
    <div className={S.toolGroup}>
      {[true, false].map((space) => (
        <button key={String(space)} type="button" aria-pressed={ui.space === space} title={pick(space ? U.helio : U.geo)} onClick={() => setSpace(space)} className={cn(S.toolBtn, ui.space === space ? S.toolOn : S.toolOff)}>
          <span className="flex items-center gap-1.5">
            {space ? <OrbitIcon className="size-3.5" /> : <EarthIcon className="size-3.5" />}
            <span className="sr-only sm:not-sr-only">{pick(space ? U.helio : U.geo)}</span>
          </span>
        </button>
      ))}
    </div>
  );
  const space = (glow: THREE.Texture) => <YearParts sim={simRef} year={year} frame={frame} registry={registry} glow={glow} />;
  const scene = (glow: THREE.Texture) => (
    <>
      <ZodiacBelt sim={simRef} rot={rot} frame={frame} registry={registry} />
      <Constellations sim={simRef} registry={registry} glow={glow} />
    </>
  );
  const labels = (label: LabelFn) => <YearLabels label={label} {...common} lang={lang} />;
  const hud = !ui.space ? null : ui.stage <= 4 ? <LapHud {...common} /> : ui.stage === 5 ? <PrecessionHud {...common} /> : ui.stage === 9 ? <AccumHud {...common} /> : null;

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
              stageTitles={YEAR_SECTIONS.map((s) => s.title)}
              layerKeys={LAYERS}
              speeds={SPEEDS}
              scene={scene}
              space={space}
              labels={labels}
              hud={hud}
              viewToggle={viewToggle}
            />
          </Suspense>
        ) : (
          <div className={S.placeholder}>…</div>
        )}
      </div>

      <LessonColumn
        page={page}
        intro={YEAR_INTRO}
        lessons={YEAR_SECTIONS}
        parts={YEAR_PARTS}
        partLabel={U.partLabel}
        stage={ui.stage}
        controls={controls}
        why={YEAR_WHY}
        whyOf={WHY_OF}
        textCol={textCol}
        onGo={goTo}
        pick={pick}
        digits={digits}
      />
    </div>
  );
}

/* ── Labels over the canvas ────────────────────────────────────────── */

function YearLabels({ label, simRef, year, pick, digits, lang }: Common & { label: LabelFn; lang: string }) {
  const rashi = lang === "ne" ? RASHI_NAMES_NE : RASHI_NAMES;
  const snap = usePoll(
    () => {
      const s = simRef.current;
      const d = new Date(s.timeMs);
      const trop = sunLongitude(d);
      const ayan = ayanamshaOf(year.current.ayanMode, d);
      return { trop: Math.round(trop * 10) / 10, sid: Math.round(wrap360(trop - ayan) * 10) / 10, ayan: Math.round(ayan * 100) / 100 };
    },
    (a, b) => a.trop === b.trop && a.sid === b.sid && a.ayan === b.ayan,
  );
  const o = { dim: false } as const;
  return (
    <>
      {label("y-sun", pick(U.sun), C.sun, { strong: true, ...o })}
      {label("y-earth", pick(U.earth), C.earthPath, { strong: true, ...o })}
      {label("y-ecliptic", pick(U.ecliptic), C.ecliptic, o)}
      {label("y-vernal", pick(U.vernalArrow), C.sayana, { strong: true, ...o, layer: "equinox" })}
      {label("y-stellar", pick(U.stellarArrow), C.nirayana, { strong: true, ...o, layer: "stellar" })}
      {label("y-ss", pick(U.ssLine), C.surya, { strong: true, ...o })}
      {label("y-apparent", pick(U.apparentSun), C.sun, { strong: true, ...o, lift: true })}
      {label("y-mesha", `${SIGN_GLYPHS[0]} ${pick(U.meshaGlow)}`, C.nirayana, { strong: true, ...o })}
      {rashi.map((n, k) => label(`y-trop-${k}`, `${SIGN_GLYPHS[k]} ${n}`, C.sayana, { ...o, layer: "equinox" }))}
      {rashi.map((n, k) => label(`y-sid-${k}`, `${SIGN_GLYPHS[k]} ${n}`, C.nirayana, { ...o, layer: "stellar" }))}
      {Object.entries(CONSTELLATION_NAMES).map(([key, n]) => label(`y-cons-${key}`, pick(n), C.cons, o))}
      {label("y-axis", pick(U.axis), C.axis, { ...o, layer: "axis" })}
      {label("y-cone", pick(U.cone), C.axis, { ...o, layer: "axis" })}
      {label("y-equator", pick(U.equator), C.equator, { ...o, layer: "celestialEquator" })}
      {label("y-ecl-ring", pick(U.ecliptic), C.ecliptic, { ...o, layer: "ecliptic" })}
      {label("y-thuban", pick(U.thuban), C.sun, o)}
      {label("y-polaris", pick(U.polaris), C.sun, o)}
      {label("y-vega", pick(U.vega), C.sun, o)}
      {label("y-eq-line", pick(U.vernalArrow), C.sayana, { strong: true, ...o, layer: "equinox" })}
      {label("y-st-line", pick(U.stellarArrow), C.nirayana, { strong: true, ...o, layer: "stellar" })}
      {label("y-ayan-arc", pick(U.ayanamsha), C.surya, { strong: true, ...o })}
      {label("y-lon-trop", `${pick(U.sayana)} ${digits(snap.trop.toFixed(1))}°`, C.sayana, { strong: true, ...o })}
      {label("y-lon-sid", `${pick(U.nirayana)} ${digits(snap.sid.toFixed(1))}°`, C.nirayana, { strong: true, ...o })}
      {label("y-lon-ayan", `${pick(U.ayanamsha)} ${digits(snap.ayan.toFixed(2))}°`, C.surya, { strong: true, ...o })}
    </>
  );
}

/* ── Overlays ──────────────────────────────────────────────────────── */

/** The double 360° dial: how far each year's lap has gone since the lap started. */
function LapHud({ simRef, year, pick, digits }: Common) {
  const snap = usePoll(
    () => {
      const now = new Date(simRef.current.timeMs);
      const start = new Date(year.current.lapStartMs);
      const days = (now.getTime() - start.getTime()) / DAY;
      const trop = wrap360(sunLongitude(now) - sunLongitude(start));
      const sid = wrap360(sunSidereal(now) - sunSidereal(start));
      const laps = (deg: number, period: number) => Math.round((days * (360 / period) - deg) / 360);
      return { days: Math.round(days * 100) / 100, trop: Math.round(trop * 1000) / 1000, sid: Math.round(sid * 1000) / 1000, tl: laps(trop, tropicalYearDays()), sl: laps(sid, SIDEREAL_YEAR_DAYS) };
    },
    (a, b) => a.days === b.days && a.trop === b.trop && a.sid === b.sid,
  );
  const ring = (r: number, deg: number, color: string) => {
    const len = 2 * Math.PI * r;
    return (
      <>
        <circle cx="50" cy="50" r={r} fill="none" stroke="white" strokeOpacity={0.12} strokeWidth="6" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(deg / 360) * len} ${len}`} transform="rotate(-90 50 50)" />
      </>
    );
  };
  return (
    <div className={cn(S.hud, "flex items-center gap-3")} aria-live="off">
      <svg viewBox="0 0 100 100" className="size-16 shrink-0 sm:size-24" aria-hidden>
        {ring(42, snap.trop, C.sayana)}
        {ring(32, snap.sid, C.nirayana)}
        <text x="50" y="55" textAnchor="middle" className={S.svgBadge}>
          {digits(Math.round(Math.max(0, snap.days)))}
        </text>
      </svg>
      <div className="space-y-1 text-xs">
        <div className={S.hudLabel}>
          {pick(U.dialTitle)} · {pick(U.elapsed)} {digits(snap.days.toFixed(2))} {pick(U.days)}
        </div>
        <div className="font-num tabular-nums" style={{ color: C.sayana }}>
          {pick(U.sayanaLap)}: {digits(snap.trop.toFixed(3))}° · {digits(Math.max(0, snap.tl))} {pick(U.laps)}
        </div>
        <div className="font-num tabular-nums" style={{ color: C.nirayana }}>
          {pick(U.nirayanaLap)}: {digits(snap.sid.toFixed(3))}° · {digits(Math.max(0, snap.sl))} {pick(U.laps)}
        </div>
      </div>
    </div>
  );
}

function PrecessionHud({ year, pick, digits }: Common) {
  const snap = usePoll(
    () => ({ y: Math.round(yearOfMs(year.current.epochMs ?? Date.now())), playing: year.current.epochPlaying, speed: year.current.epochSpeed }),
    (a, b) => a.y === b.y && a.playing === b.playing && a.speed === b.speed,
  );
  const T = (snap.y - 2000) / 100;
  return (
    <div className={S.hud} aria-live="off">
      <div className={S.hudTitle}>{yearLabel(snap.y, pick, digits)}</div>
      <div className={S.hudFormula}>{pick(U.compression).replace("{n}", digits(snap.playing ? snap.speed : 0))}</div>
      <div className={S.hudRow}>
        <div>
          <div className={S.hudLabel}>{pick(U.equinoxShift)}</div>
          <div className={S.hudValue}>{digits(formatDms(precessionDeg(T)))}</div>
        </div>
        <div>
          <div className={S.hudLabel}>{pick(U.gapClock)}</div>
          <div className={S.hudValue}>{dur(yearGapDays(Math.max(-30, Math.min(30, T))), pick, digits)}</div>
        </div>
      </div>
    </div>
  );
}

function AccumHud({ year, pick, digits }: Common) {
  const n = usePoll(() => Math.round(year.current.accumShown * 10) / 10);
  const a = accumulate(n);
  return (
    <div className={S.hud} aria-live="off">
      <div className={S.hudTitle}>
        {digits(Math.round(n))} {pick(U.years)}
      </div>
      <div className={S.hudRow}>
        <div>
          <div className={S.hudLabel}>{pick(U.totalTime)}</div>
          <div className={S.hudValue}>{dur(a.gapDays, pick, digits, 0)}</div>
        </div>
        <div>
          <div className={S.hudLabel}>{pick(U.angle)}</div>
          <div className={S.hudValue}>{digits(formatDms(a.angleDeg, false))}</div>
        </div>
      </div>
    </div>
  );
}

/* ── Lesson controls ───────────────────────────────────────────────── */

function TimeBar({ ui, pick, onPlay, onReverse, onRestart, children }: { ui: SphereUi; pick: Pick; onPlay: () => void; onReverse: () => void; onRestart: () => void; children?: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className={S.chips}>
        <button type="button" className={cn(S.chip, ui.playing ? S.chipOn : S.chipOff)} onClick={onPlay}>
          {ui.playing ? `⏸ ${pick(SPHERE_UI.pause)}` : `▶ ${pick(SPHERE_UI.play)}`}
        </button>
        <button type="button" aria-pressed={ui.speed < 0} className={cn(S.chip, ui.speed < 0 ? S.chipOn : S.chipOff)} onClick={onReverse}>
          {pick(ui.speed < 0 ? U.forward : U.reverse)}
        </button>
        <button type="button" className={cn(S.chip, S.chipOff)} onClick={onRestart}>
          {pick(U.restartLap)}
        </button>
      </div>
      {children}
    </div>
  );
}

/** Change the simulation year (same day of the year), or come back to today. */
function YearPick({ simRef, pick, digits, onSet }: Common & { onSet: () => void }) {
  const y = usePoll(() => new Date(simRef.current.timeMs).getUTCFullYear());
  const to = (year: number) => {
    if (!Number.isFinite(year)) return;
    const d = new Date(simRef.current.timeMs);
    d.setUTCFullYear(Math.min(2200, Math.max(1800, Math.round(year))));
    simRef.current.timeMs = d.getTime();
    onSet();
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className={S.field}>
        {pick(U.simYear)}: {digits(y)} {pick(U.ce)}
        <input type="range" min={1800} max={2200} step={1} value={y} onChange={(e) => to(Number(e.target.value))} className="w-full accent-[var(--tm-teal)]" />
      </label>
      <button
        type="button"
        className={cn(S.chip, S.chipOff)}
        onClick={() => {
          simRef.current.timeMs = Date.now();
          onSet();
        }}
      >
        {pick(U.today)}
      </button>
    </div>
  );
}

function SunReadout({ simRef, year, pick, digits, ne, full = false }: Common & { ne: boolean; full?: boolean }) {
  const hour = usePoll(() => Math.floor(simRef.current.timeMs / 3600000));
  const d = new Date(hour * 3600000);
  const trop = sunLongitude(d);
  const ayan = ayanamshaOf(year.current.ayanMode, d);
  const sid = wrap360(trop - ayan);
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  const cons = constellationSpans(d).find((c) => wrap360(trop - c.from) < wrap360(c.to - c.from));
  return (
    <div className={S.readGrid}>
      <Read label={pick(U.dateNepal)} value={when(d.getTime(), ne, digits)} />
      <Read label={pick(U.earthLon)} value={digits(formatDms(wrap360(trop + 180), false))} />
      <Read label={pick(U.sunTrop)} value={digits(formatDms(trop, false))} />
      <Read label={pick(U.sunSid)} value={digits(formatDms(sid, false))} />
      <Read label={pick(U.ayanamsha)} value={digits(formatDms(ayan, false))} />
      {full ? (
        <>
          <Read label={pick(U.sunSignTrop)} value={`${SIGN_GLYPHS[signOf(trop).sign]} ${rashi[signOf(trop).sign]}`} />
          <Read label={pick(U.sunSign)} value={`${SIGN_GLYPHS[signOf(sid).sign]} ${rashi[signOf(sid).sign]}`} />
          <Read label={pick(U.sunCons)} value={cons ? pick(CONSTELLATION_NAMES[cons.key]!) : "—"} />
        </>
      ) : null}
    </div>
  );
}

function ThreeYears({ simRef, pick, digits, ne, onSeek }: Common & { ne: boolean; onSeek: (ms: number) => void }) {
  const [arrived, setArrived] = useState<{ k: number; ms: number } | null>(null);
  const go = (k: number) => {
    const now = simRef.current.timeMs;
    const ms = k === 0 ? nextSunLongitude(new Date(now + DAY), 0).getTime() : k === 1 ? measuredYear(new Date(now), "sidereal").getTime() : nextSankranti(new Date(now + DAY), 0).getTime();
    setArrived({ k, ms });
    onSeek(ms);
  };
  const cards = [
    { title: U.seasonYear, meta: U.seasonMeta, go: U.seasonGo, color: C.sayana },
    { title: U.starYear, meta: U.starMeta, go: U.starGo, color: C.nirayana },
    { title: U.calendarYear, meta: U.calendarMeta, go: U.calendarGo, color: C.surya },
  ];
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3">
      {cards.map((c, k) => (
        <button key={k} type="button" onClick={() => go(k)} className={cn(S.motionCard, arrived?.k === k ? S.motionOn : S.motionOff)} style={{ borderColor: arrived?.k === k ? c.color : undefined }}>
          <span className="block text-sm font-semibold" style={{ color: c.color }}>
            {pick(c.title)}
          </span>
          <span className={S.motionMeta}>{pick(c.meta)}</span>
          <span className={S.cardGo}>→ {pick(c.go)}</span>
          {arrived?.k === k ? (
            <span className={S.cardNum}>
              {pick(U.arrived)}: {when(arrived.ms, ne, digits)}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

function YearLengths({ pick, digits, ne, lapStartMs, onSeek }: Common & { ne: boolean; lapStartMs: number; onSeek: (ms: number) => void }) {
  const measured = useMemo(() => {
    const start = new Date(lapStartMs);
    return { trop: measuredYear(start, "tropical").getTime(), sid: measuredYear(start, "sidereal").getTime() };
  }, [lapStartMs]);
  const mt = (measured.trop - lapStartMs) / DAY;
  const ms = (measured.sid - lapStartMs) / DAY;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className={S.compareCard} style={{ borderColor: C.sayana }}>
          <div className={S.readLabel} style={{ color: C.sayana }}>
            {pick(U.tropicalYear)}
          </div>
          <div className={S.bigValue}>{dur(tropicalYearDays(), pick, digits)}</div>
          <div className={S.readLabel}>
            {pick(U.measured)}: {dur(mt, pick, digits, 0)}
          </div>
          <button type="button" className={cn(S.chip, S.chipOff, "mt-2")} onClick={() => onSeek(measured.trop)}>
            {pick(U.finishTropical)}
          </button>
        </div>
        <div className={S.compareCard} style={{ borderColor: C.nirayana }}>
          <div className={S.readLabel} style={{ color: C.nirayana }}>
            {pick(U.siderealYear)}
          </div>
          <div className={S.bigValue}>{dur(SIDEREAL_YEAR_DAYS, pick, digits)}</div>
          <div className={S.readLabel}>
            {pick(U.measured)}: {dur(ms, pick, digits, 0)}
          </div>
          <button type="button" className={cn(S.chip, S.chipOff, "mt-2")} onClick={() => onSeek(measured.sid)}>
            {pick(U.finishSidereal)}
          </button>
        </div>
      </div>
      <div className={S.readGrid}>
        <Read label={`${pick(U.difference)} (${pick(U.meanJ2000)})`} value={dur(yearGapDays(), pick, digits)} />
        <Read label={`${pick(U.difference)} (${pick(U.measured)})`} value={dur(ms - mt, pick, digits)} />
        <Read label={pick(U.arrived)} value={`${when(measured.trop, ne, digits)} → ${when(measured.sid, ne, digits).split(" ").pop()}`} />
      </div>
      <p className={S.readLabel}>{pick(U.measuredNote)}</p>
    </div>
  );
}

function Exaggerate({ value, pick, digits, onPick }: { value: number; pick: Pick; digits: Digits; onPick: (k: number) => void }) {
  return (
    <div className="space-y-1.5">
      <div className={S.readLabel}>{pick(U.exaggerate)}</div>
      <div className={S.chips}>
        {EXAGGERATIONS.map((k) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)} className={cn(S.chip, value === k ? S.chipOn : S.chipOff)}>
            {k === 1 ? pick(U.exaggerateReal) : `×${digits(k)}`}
          </button>
        ))}
      </div>
      {value > 1 ? (
        <p className={S.readLabel}>
          {pick(U.exaggerateNote)} {pick(U.shownGap)}: {dur(yearGapDays() * value, pick, digits, 0)}
        </p>
      ) : null}
    </div>
  );
}

function CompareTable({ pick }: { pick: Pick }) {
  return (
    <table className={S.table}>
      <thead>
        <tr>
          <th>{pick(U.compareHead)}</th>
          <th style={{ color: C.sayana }}>{pick(U.sayana)}</th>
          <th style={{ color: C.nirayana }}>{pick(U.nirayana)}</th>
        </tr>
      </thead>
      <tbody className="text-[var(--tm-ink)]">
        {YEAR_COMPARE.map(([k, a, b], i) => (
          <tr key={i}>
            <td className="text-[var(--tm-ink-dim)]">{pick(k)}</td>
            <td>{pick(a)}</td>
            <td>{pick(b)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function EpochControls({ year, pick, digits, ys, setYear, min, max, still = false }: Common & { ys: YearState; setYear: (p: Partial<YearState>) => void; min: number; max: number; still?: boolean }) {
  const y = usePoll(() => Math.round(yearOfMs(year.current.epochMs ?? Date.now())));
  const to = (v: number) => setYear({ epochMs: msOfYear(v), epochPlaying: false });
  return (
    <div className="space-y-2">
      <label className={S.field}>
        {pick(U.epoch)}: {yearLabel(y, pick, digits)}
        <input type="range" min={min} max={max} step={10} value={Math.min(max, Math.max(min, y))} onChange={(e) => to(Number(e.target.value))} className="w-full accent-[var(--tm-teal)]" />
      </label>
      <div className={S.chips}>
        {!still ? (
          <>
            <button type="button" className={cn(S.chip, ys.epochPlaying ? S.chipOn : S.chipOff)} onClick={() => setYear({ epochPlaying: !ys.epochPlaying })}>
              {pick(ys.epochPlaying ? U.pausePrecession : U.playPrecession)}
            </button>
            {EPOCH_SPEEDS.map((v) => (
              <button key={v} type="button" aria-pressed={ys.epochSpeed === v} onClick={() => setYear({ epochSpeed: v, epochPlaying: true })} className={cn(S.chip, ys.epochSpeed === v ? S.chipOn : S.chipOff)}>
                {digits(v)} {pick(U.yearsPerSec)}
              </button>
            ))}
          </>
        ) : null}
        {[-3000, 499, 2000].map((v) => (
          <button key={v} type="button" className={cn(S.chip, S.chipOff)} onClick={() => to(v)}>
            {yearLabel(v, pick, digits)}
          </button>
        ))}
        <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => setYear({ epochMs: Date.now(), epochPlaying: false })}>
          {pick(U.backToToday)}
        </button>
      </div>
    </div>
  );
}

function PrecessionReadout({ year, pick, digits }: Common) {
  const y = usePoll(() => Math.round(yearOfMs(year.current.epochMs ?? Date.now()) / 10) * 10);
  const T = (y - 2000) / 100;
  // The pole sits 90° behind the equinox at ecliptic latitude 90° − ε; the nearest of the three pole stars by angle.
  const P = precessionDeg(T);
  const poleLon = (90 - P) * (Math.PI / 180);
  const poleLat = (90 - 23.44) * (Math.PI / 180);
  const stars = [
    { key: U.thuban, lon: 157.4, lat: 66.3 },
    { key: U.polaris, lon: 88.6, lat: 66.1 },
    { key: U.vega, lon: 285.3, lat: 61.7 },
  ].map((s) => {
    const a = s.lon * (Math.PI / 180);
    const b = s.lat * (Math.PI / 180);
    const cos = Math.sin(poleLat) * Math.sin(b) + Math.cos(poleLat) * Math.cos(b) * Math.cos(poleLon - a);
    return { ...s, sep: Math.acos(Math.min(1, Math.max(-1, cos))) / (Math.PI / 180) };
  });
  const near = stars.reduce((a, b) => (b.sep < a.sep ? b : a));
  return (
    <div className={S.readGrid}>
      <Read label={pick(U.rate)} value={digits(`${precessionRateArcsecPerYear(T).toFixed(2)}″/${pick(U.years)}`)} />
      <Read label={pick(U.period)} value={digits(`${Math.round(precessionPeriodYears()).toLocaleString("en-US")} ${pick(U.years)}`)} />
      <Read label={pick(U.equinoxShift)} value={digits(formatDms(P))} />
      <Read label={pick(U.poleNear)} value={`${pick(near.key)} · ${digits(near.sep.toFixed(1))}°`} />
      <Read label={pick(U.gapClock)} value={dur(yearGapDays(Math.max(-30, Math.min(30, T))), pick, digits)} />
    </div>
  );
}

function AyanamshaPicker({ value, pick, onPick }: { value: DrikAyanamsha; pick: Pick; onPick: (m: DrikAyanamsha) => void }) {
  return (
    <div className="space-y-2">
      <div className={S.readLabel}>{pick(U.pickAyanamsha)}</div>
      <div className={S.chips}>
        {AYANAMSHA_MODES.map((m) => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => onPick(m)} className={cn(S.chip, value === m ? S.chipOn : S.chipOff)}>
            {pick(AYANAMSHA_INFO[m].name)}
          </button>
        ))}
      </div>
      <p className={S.readLabel}>{pick(AYANAMSHA_INFO[value].def)}</p>
    </div>
  );
}

function AyanamshaReadout({ simRef, year, pick, digits, ne }: Common & { ne: boolean }) {
  const snap = usePoll(
    () => ({ hour: Math.floor(simRef.current.timeMs / 3600000), mode: year.current.ayanMode }),
    (a, b) => a.hour === b.hour && a.mode === b.mode,
  );
  const d = new Date(snap.hour * 3600000);
  const trop = sunLongitude(d);
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  return (
    <div className="space-y-3">
      <p className="font-num text-sm font-semibold text-[var(--tm-ink)]">{pick(U.formula)}</p>
      <table className={S.table}>
        <thead>
          <tr>
            <th>{pick(U.ayanamsha)}</th>
            <th>{pick(U.sunTrop)}</th>
            <th>−</th>
            <th>=</th>
            <th>{pick(U.sign)}</th>
          </tr>
        </thead>
        <tbody className="font-num tabular-nums text-[var(--tm-ink)]">
          {AYANAMSHA_MODES.map((m) => {
            const a = ayanamshaOf(m, d);
            const sid = wrap360(trop - a);
            const sign = signOf(sid).sign;
            return (
              <tr key={m} style={{ color: m === snap.mode ? C.nirayana : undefined, fontWeight: m === snap.mode ? 600 : undefined }}>
                <td>{pick(AYANAMSHA_INFO[m].name)}</td>
                <td>{digits(trop.toFixed(3))}°</td>
                <td>{digits(a.toFixed(3))}°</td>
                <td>{digits(sid.toFixed(3))}°</td>
                <td>
                  {SIGN_GLYPHS[sign]} {rashi[sign]}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={S.readLabel}>✓ {pick(U.physicalSame)}</p>
    </div>
  );
}

function SuryaReadout({ year, pick, digits }: Common) {
  const y = usePoll(() => Math.round(yearOfMs(year.current.epochMs ?? Date.now()) / 10) * 10);
  const d = new Date(msOfYear(y));
  const trop = sunLongitude(d);
  const ss = suryaSunLongitude(d);
  const lahiri = sunSidereal(d);
  const chalana = Math.abs(suryaAyanaChalana(julianDay(d)));
  const realGap = wrap360(trop - ss + 180) - 180;
  return (
    <div className="space-y-3">
      <div className={S.readGrid}>
        <Read label={pick(U.sunTrop)} value={digits(formatDms(trop, false))} />
        <Read label={pick(U.ssSun)} value={digits(formatDms(ss, false))} />
        <Read label={pick(U.lahiriSun)} value={digits(formatDms(lahiri, false))} />
        <Read label={pick(U.ssMinusLahiri)} value={digits(formatDms(wrap360(ss - lahiri + 180) - 180))} />
        <Read label={pick(U.ssAyana)} value={digits(formatDms(chalana, false))} />
        <Read label={pick(U.tropMinusSs)} value={digits(formatDms(realGap))} />
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-2 text-center">
        {[
          { l: U.tropicalYear, v: tropicalYearDays(centuriesOf(d)), c: C.sayana },
          { l: U.siderealYear, v: SIDEREAL_YEAR_DAYS, c: C.nirayana },
          { l: U.suryaYear, v: SURYA_YEAR_DAYS, c: C.surya },
        ].map((x) => (
          <div key={x.c} className={S.compareCard} style={{ borderColor: x.c }}>
            <div className={S.readLabel} style={{ color: x.c }}>
              {pick(x.l)}
            </div>
            <div className={S.durValue}>{dur(x.v, pick, digits)}</div>
          </div>
        ))}
      </div>
      <p className={S.readLabel}>{pick(U.ssEpochNote)}</p>
    </div>
  );
}

function Evidence({ pick }: { pick: Pick }) {
  return (
    <div className="grid gap-3">
      {SS_EVIDENCE.map((e, i) => (
        <div key={i} className={S.whyCard}>
          <h4>{pick(e.title)}</h4>
          <ul className="mt-1 space-y-1.5 text-sm">
            {e.points.map((p, k) => (
              <li key={k}>• {pick(p)}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function BikramSambat({ pick, digits, ne, onSeek }: Common & { ne: boolean; onSeek: (ms: number) => void }) {
  const [mesha, setMesha] = useState(() => previousSankranti(new Date(), 0).getTime());
  const data = useMemo(() => {
    const m = new Date(mesha);
    const lahiri = nextSankranti(new Date(mesha - 3 * DAY), 0, "lahiri").getTime();
    const equinox = nextSunLongitude(new Date(mesha - 40 * DAY), 0).getTime();
    const bs = safeBs(mesha);
    const sankrantis = sankrantisFrom(m);
    const starts = bs ? Array.from({ length: 13 }, (_, k) => bsToAdOrNull(k < 12 ? bs.year : bs.year + 1, (k % 12) + 1, 1)) : [];
    return { lahiri, equinox, bs, sankrantis, starts, tithi: suryaTithi(m), weekday: new Date(mesha + NPT * 60000).getUTCDay() };
  }, [mesha]);
  const go = (dir: 1 | -1) => {
    const t = dir === 1 ? nextSankranti(new Date(mesha + 2 * DAY), 0).getTime() : previousSankranti(new Date(mesha - 2 * DAY), 0).getTime();
    setMesha(t);
    onSeek(t);
  };
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  const months = ne ? BS_MONTHS_NE : BS_MONTH_NAMES;
  const hours = (data.lahiri - mesha) / 3600000;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-2">
        {BS_LAYERS.map((l, i) => (
          <div key={i} className={S.whyCard}>
            <h4>{pick(l.title)}</h4>
            <p>{pick(l.body)}</p>
          </div>
        ))}
      </div>
      <div className={S.chips}>
        <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => go(-1)}>
          ◀ {pick(U.meshaPrev)}
        </button>
        <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => go(1)}>
          {pick(U.meshaNext)} ▶
        </button>
        <button type="button" className={cn(S.chip, S.chipOn)} onClick={() => onSeek(mesha)}>
          {SIGN_GLYPHS[0]} {pick(U.meshaGlow)}
        </button>
      </div>
      <div className={S.readGrid}>
        <Read label={pick(U.ingress)} value={when(mesha, ne, digits)} />
        <Read label={pick(U.civil)} value={data.bs ? `${digits(`${data.bs.year} ${months[data.bs.month - 1]} ${data.bs.day}`)}, ${(ne ? WEEKDAYS_NE : WEEKDAYS_EN)[data.weekday]}` : "—"} />
        <Read label={pick(U.tithiThen)} value={tithiName(data.tithi, ne, pick)} />
        <Read label={pick(U.lahiriIngress)} value={`${when(data.lahiri, ne, digits)} (${digits(`${hours > 0 ? "+" : ""}${hours.toFixed(1)}`)}${pick(U.hoursShort)})`} />
        <Read label={pick(U.equinoxBs)} value={`${when(data.equinox, ne, digits, false)} · ${digits(((mesha - data.equinox) / DAY).toFixed(1))} ${pick(U.daysAfter)}`} />
      </div>
      {data.bs ? (
        <div>
          <div className={S.cardTitle}>{pick(U.monthTable)}</div>
          <table className={S.table}>
            <thead>
              <tr>
                <th>{pick(U.sign)}</th>
                <th>{pick(U.month)}</th>
                <th>{pick(U.sankrantiAt)}</th>
                <th>{pick(U.monthDays)}</th>
              </tr>
            </thead>
            <tbody className="font-num tabular-nums text-[var(--tm-ink)]">
              {data.sankrantis.map((t, k) => {
                const a = data.starts[k];
                const b = data.starts[k + 1];
                const civil = safeBs(t.getTime());
                // The month's day 1 is not the sankranti's own civil day: the Shrawan/Magh sunrise–sunset rule moved it.
                const moved = civil !== null && !(civil.month === k + 1 && civil.day === 1);
                return (
                  <tr key={k}>
                    <td>
                      {SIGN_GLYPHS[k]} {rashi[k]}
                    </td>
                    <td>{months[k]}</td>
                    <td>
                      {when(t.getTime(), ne, digits)}
                      {moved ? " *" : ""}
                    </td>
                    <td>{a && b ? digits(Math.round((b.getTime() - a.getTime()) / DAY)) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className={cn(S.readLabel, "mt-1")}>
            {pick(U.civilDayNote)}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function Accumulation({ year, pick, digits, ys, onPick }: Common & { ys: YearState; onPick: (n: number) => void }) {
  const n = usePoll(() => Math.round(year.current.accumShown * 10) / 10);
  const a = accumulate(n);
  const target = accumulate(ys.accumYears);
  const bsPerDay = 1 / (SURYA_YEAR_DAYS - tropicalYearDays(0.26));
  return (
    <div className="space-y-3">
      <div className={S.readLabel}>{pick(U.pickSpan)}</div>
      <div className={S.chips}>
        {SPANS.map((s) => (
          <button key={s} type="button" aria-pressed={ys.accumYears === s} onClick={() => onPick(s)} className={cn(S.chip, ys.accumYears === s ? S.chipOn : S.chipOff)}>
            {digits(s.toLocaleString("en-US"))} {pick(U.years)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className={S.compareCard}>
          <div className={S.readLabel}>{pick(U.totalTime)}</div>
          <div className={S.bigValue}>{dur(a.gapDays, pick, digits, 0)}</div>
        </div>
        <div className={S.compareCard}>
          <div className={S.readLabel}>{pick(U.angle)}</div>
          <div className={S.bigValue}>{digits(formatDms(a.angleDeg, false))}</div>
        </div>
      </div>
      <div className={S.readGrid}>
        <Read label={pick(U.inDays)} value={digits(`${target.gapDays.toFixed(target.gapDays < 1 ? 4 : 2)} ${pick(U.days)}`)} />
        <Read label={pick(U.perDay)} value={digits(`${target.yearsPerDay.toFixed(1)} ${pick(U.years)}`)} />
        <Read label={pick(U.perDegree)} value={digits(`${target.yearsPerDegree.toFixed(1)} ${pick(U.years)}`)} />
        <Read label={`${pick(U.bsDrift)} · ${pick(U.perDay)}`} value={digits(`${bsPerDay.toFixed(1)} ${pick(U.years)}`)} />
      </div>
      <p className={S.note}>{pick(U.notSlowed)}</p>
    </div>
  );
}

function WhichCorrect({ pick }: { pick: Pick }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className={S.compareCard} style={{ borderColor: C.sayana }}>
          <div className={S.readLabel} style={{ color: C.sayana }}>
            {pick(U.sayana)}
          </div>
          <p className="text-sm text-[var(--tm-ink)]">{pick(U.sayanaBest)}</p>
        </div>
        <div className={S.compareCard} style={{ borderColor: C.nirayana }}>
          <div className={S.readLabel} style={{ color: C.nirayana }}>
            {pick(U.nirayana)}
          </div>
          <p className="text-sm text-[var(--tm-ink)]">{pick(U.nirayanaBest)}</p>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-2">
        {YEAR_PROS.map((p, i) => (
          <div key={i} className={S.whyCard} style={{ borderColor: p.tone === "sayana" ? C.sayana : C.nirayana }}>
            <h4>
              {p.good ? "✓" : "✗"} {pick(p.title)}
            </h4>
            <p>{pick(p.body)}</p>
          </div>
        ))}
      </div>
      <CompareTable pick={pick} />
    </div>
  );
}
