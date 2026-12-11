/**
 * /learn/sayana-nirayana-year in the app — "The Solar Year and How It Is
 * Measured": ten lessons in three parts under one Sun-centred 3D model (with
 * the shared celestial sphere as the observer's view). The website's
 * counterpart is `SolarYearBody`; copy, astronomy and scene are shared.
 */
import { useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, Text as SvgText } from "react-native-svg";
import type * as THREE from "three";
import { cn } from "@vedic-patro/design-tokens/cn";
import { neutral } from "@vedic-patro/design-tokens";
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
import { AYANAMSHA_INFO, BS_LAYERS, SS_EVIDENCE, YEAR_COMPARE, YEAR_INTRO, YEAR_PARTS, YEAR_PROS, YEAR_SECTIONS, YEAR_UI as U, YEAR_WHY, type YearStage } from "@vedic-patro/domain/learn/solar-year-copy";
import { SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { RASHI_NAMES, RASHI_NAMES_NE, TITHI_NAMES, TITHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { adToBS, bsToAdOrNull, BS_MONTHS_NE, BS_MONTH_NAMES, WEEKDAYS_EN, WEEKDAYS_NE } from "@vedic-patro/domain/calendar/bs-calendar";
import { HOME, type SphereLayerKey, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { localParts, usePoll, type SphereUi } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import type { Digits, Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { Constellations, ZodiacBelt } from "@vedic-patro/ui/sphere3d/RotParts";
import { newRotState, type RotState } from "@vedic-patro/ui/sphere3d/sim/rot-sim";
import { YearParts } from "@vedic-patro/ui/sphere3d/YearParts";
import { DAY, EPOCH_STAGES, FOLLOW_STAGES, YEAR_BOOK, YEAR_COLORS as C, YEAR_STAGE_SPEED, aim, msOfYear, newYearState, yearOfMs, type YearState, type ZodiacView } from "@vedic-patro/ui/sphere3d/sim/year-sim";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { SphereStage, type LabelFn } from "./SphereStage";
import { StageScroll, useLessonScroll, useStageHeight } from "./StageScroll";
import { Card, Chip, Chips, Hud, Note, Range, Read, ReadGrid, Row, Small } from "./lesson-ui";
import { SphereLessons, Toggle, WhyCards, useBase, useSphereSim } from "./SphereLessons";

type SimRef = MutableRefObject<SphereSim>;
type YearRef = MutableRefObject<YearState>;
type Common = { simRef: SimRef; year: YearRef; pick: Pick; digits: Digits; ne: boolean };

const NE = nepaliTextStyle();
const NPT = 345;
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

/** A bordered card in a colour (the website's `compareCard`). */
function Box({ color, children, className }: { color?: string; children: ReactNode; className?: string }) {
  return (
    <View className={cn("flex-1 rounded-xl border p-3", !color && "border-border", className)} style={color ? { borderColor: color } : undefined}>
      {children}
    </View>
  );
}

function Tint({ color, children, bold = false }: { color?: string; children: ReactNode; bold?: boolean }) {
  return (
    <Text className={cn("text-xs", bold ? "font-semibold" : "", !color && "text-muted-foreground")} style={color ? [NE, { color }] : NE}>
      {children}
    </Text>
  );
}

function Big({ children }: { children: ReactNode }) {
  return (
    <Text className="text-base font-bold text-foreground" style={NE}>
      {children}
    </Text>
  );
}

/* ── The page ──────────────────────────────────────────────────────── */

export function SolarYearScreen({ page, header, footer }: { page: MergedPage; header?: ReactNode; footer?: ReactNode }) {
  const { pick, digits, ne } = useBase();
  const height = useStageHeight();
  const { simRef, frame, registry, ui, set, refresh } = useSphereSim(YEAR_BOOK, (s) =>
    Object.assign(s, { speed: YEAR_STAGE_SPEED[1], view: "ground" as SphereSim["view"], zodiac: "sidereal" as SphereSim["zodiac"], space: true }),
  );
  const [initialYear] = useState(() => newYearState(simRef.current.timeMs));
  const year = useRef<YearState>(initialYear);
  const [initialRot] = useState(() => newRotState(simRef.current.timeMs));
  const rot = useRef<RotState>(initialRot);
  const [ys, setYs] = useState(() => ({ ...initialYear }));
  const setYear = (patch: Partial<YearState>) => {
    Object.assign(year.current, patch);
    setYs({ ...year.current });
  };

  const reframe = () => {
    const s = simRef.current;
    aim(s, year.current);
    s.cameraToken++;
    refresh();
    setYs({ ...year.current });
  };
  const setZodiac = (v: ZodiacView) => {
    rot.current.zodiacView = v === "constellations" ? "constellations" : "signs";
    if (v !== "constellations") simRef.current.zodiac = v;
    setYear({ zodiacView: v });
    refresh();
  };
  const enterStage = (n: number) => {
    const stage = n as YearStage;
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
  const scroll = useLessonScroll(enterStage);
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
  const common: Common = { simRef, year, pick, digits, ne };
  const chips = (keys: SphereLayerKey[]) => (
    <Chips>
      {keys.map((k) => (
        <Chip key={k} label={pick(LAYER_LABEL[k]!)} on={ui.layers[k]} onPress={() => set({ layers: { ...ui.layers, [k]: !ui.layers[k] } })} />
      ))}
    </Chips>
  );
  const time = (
    <TimeBar ui={ui} pick={pick} onPlay={() => set({ playing: !ui.playing })} onReverse={reverse} onRestart={restartLap}>
      <YearPick {...common} onSet={restartLap} />
    </TimeBar>
  );

  const controls: Record<number, ReactNode> = {
    1: (
      <>
        {time}
        <SunReadout {...common} />
        {chips(["equinox", "stellar", "ecliptic"])}
        <Small>{pick(U.notToScale)}</Small>
      </>
    ),
    2: (
      <>
        <Toggle value={ys.zodiacView} options={ZODIAC_OPTIONS} onPick={setZodiac} pick={pick} />
        {time}
        <SunReadout {...common} full />
      </>
    ),
    3: (
      <>
        <ThreeYears
          {...common}
          onSeek={(ms) => {
            restartLap();
            seekTo(ms);
          }}
        />
        {chips(["equinox", "stellar"])}
      </>
    ),
    4: (
      <>
        {time}
        <YearLengths {...common} lapStartMs={ys.lapStartMs} onSeek={seekTo} />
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
        <AyanamshaReadout {...common} />
      </>
    ),
    7: (
      <>
        <EpochControls {...common} ys={ys} setYear={setYear} min={-500} max={3500} still />
        <SuryaReadout {...common} />
        <WhyCards items={SS_EVIDENCE.map((e) => ({ title: e.title, body: { ne: e.points.map((p) => `• ${p.ne}`).join("\n"), en: e.points.map((p) => `• ${p.en}`).join("\n") } }))} pick={pick} />
      </>
    ),
    8: <BikramSambat {...common} onSeek={seekTo} />,
    9: <Accumulation {...common} ys={ys} onPick={(n) => setYear({ accumYears: n })} />,
    10: <WhichCorrect pick={pick} />,
  };

  const viewToggle = (
    <View className="flex-row rounded-full border border-white/10 bg-black/55 p-0.5">
      {[true, false].map((sp) => (
        <Pressable
          key={String(sp)}
          onPress={() => setSpace(sp)}
          accessibilityRole="button"
          accessibilityState={{ selected: ui.space === sp }}
          accessibilityLabel={pick(sp ? U.helio : U.geo)}
          className={cn("h-8 flex-row items-center gap-1 rounded-full px-2.5", ui.space === sp && "bg-white/90")}
        >
          <Ionicons name={sp ? "planet" : "earth"} size={14} color={ui.space === sp ? neutral.black : neutral.white} />
          <Text className={cn("text-diagram-sm", ui.space === sp ? "text-black" : "text-white/80")} style={NE}>
            {pick(sp ? U.helio : U.geo)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
  const space = (glow: THREE.Texture) => <YearParts sim={simRef} year={year} frame={frame} registry={registry} glow={glow} />;
  const scene = (glow: THREE.Texture) => (
    <>
      <ZodiacBelt sim={simRef} rot={rot} frame={frame} registry={registry} />
      <Constellations sim={simRef} registry={registry} glow={glow} />
    </>
  );
  const labels = (label: LabelFn) => <YearLabels label={label} {...common} />;
  const hud = !ui.space ? null : ui.stage <= 4 ? <LapHud {...common} /> : ui.stage === 5 ? <PrecessionHud {...common} /> : ui.stage === 9 ? <AccumHud {...common} /> : null;

  const stage = (
    <SphereStage
      sim={simRef}
      frame={frame}
      registry={registry}
      ui={ui}
      set={set}
      onReset={reset}
      onStep={(d) => scroll.scrollToStage(ui.stage + d)}
      stageTitles={YEAR_SECTIONS.map((s) => s.title)}
      height={height}
      layerKeys={LAYERS}
      speeds={SPEEDS}
      scene={scene}
      space={space}
      labels={labels}
      hud={hud}
      viewToggle={viewToggle}
    />
  );
  return (
    <StageScroll stage={stage} scroll={scroll}>
      <SphereLessons
        page={page}
        intro={YEAR_INTRO}
        lessons={YEAR_SECTIONS}
        parts={YEAR_PARTS}
        partLabel={U.partLabel}
        stage={ui.stage}
        controls={controls}
        why={YEAR_WHY}
        whyOf={WHY_OF}
        scroll={scroll}
        header={header}
        footer={footer}
      />
    </StageScroll>
  );
}

/* ── Labels over the canvas ────────────────────────────────────────── */

function YearLabels({ label, simRef, year, pick, digits, ne }: Common & { label: LabelFn }) {
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  const snap = usePoll(
    () => {
      const d = new Date(simRef.current.timeMs);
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
        <Circle cx="50" cy="50" r={r} fill="none" stroke={neutral.white} strokeOpacity={0.12} strokeWidth="6" />
        <Circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(deg / 360) * len} ${len}`} transform="rotate(-90 50 50)" />
      </>
    );
  };
  return (
    <View pointerEvents="none" className="absolute left-2 top-14 max-w-[85%] flex-row items-center gap-2 rounded-xl border border-white/10 bg-black/55 px-2 py-1.5">
      <Svg viewBox="0 0 100 100" width={52} height={52}>
        {ring(42, snap.trop, C.sayana)}
        {ring(32, snap.sid, C.nirayana)}
        <SvgText x="50" y="57" textAnchor="middle" fontSize="20" fontWeight="700" fill={neutral.white}>
          {digits(Math.round(Math.max(0, snap.days)))}
        </SvgText>
      </Svg>
      <View className="shrink gap-0.5">
        <Text className="text-diagram-2xs uppercase tracking-wider text-white/60" style={NE}>
          {pick(U.dialTitle)} · {pick(U.elapsed)} {digits(snap.days.toFixed(2))} {pick(U.days)}
        </Text>
        <Text className="text-xs" style={[NE, { color: C.sayana }]}>
          {pick(U.sayanaLap)}: {digits(snap.trop.toFixed(3))}° · {digits(Math.max(0, snap.tl))} {pick(U.laps)}
        </Text>
        <Text className="text-xs" style={[NE, { color: C.nirayana }]}>
          {pick(U.nirayanaLap)}: {digits(snap.sid.toFixed(3))}° · {digits(Math.max(0, snap.sl))} {pick(U.laps)}
        </Text>
      </View>
    </View>
  );
}

function PrecessionHud({ year, pick, digits }: Common) {
  const snap = usePoll(
    () => ({ y: Math.round(yearOfMs(year.current.epochMs ?? Date.now())), playing: year.current.epochPlaying, speed: year.current.epochSpeed }),
    (a, b) => a.y === b.y && a.playing === b.playing && a.speed === b.speed,
  );
  const T = (snap.y - 2000) / 100;
  return (
    <Hud
      title={yearLabel(snap.y, pick, digits)}
      extra={pick(U.compression).replace("{n}", digits(snap.playing ? snap.speed : 0))}
      cells={[
        { label: pick(U.equinoxShift), value: digits(formatDms(precessionDeg(T))) },
        { label: pick(U.gapClock), value: dur(yearGapDays(Math.max(-30, Math.min(30, T))), pick, digits) },
      ]}
    />
  );
}

function AccumHud({ year, pick, digits }: Common) {
  const n = usePoll(() => Math.round(year.current.accumShown * 10) / 10);
  const a = accumulate(n);
  return (
    <Hud
      title={`${digits(Math.round(n))} ${pick(U.years)}`}
      cells={[
        { label: pick(U.totalTime), value: dur(a.gapDays, pick, digits, 0) },
        { label: pick(U.angle), value: digits(formatDms(a.angleDeg, false)) },
      ]}
    />
  );
}

/* ── Lesson controls ───────────────────────────────────────────────── */

function TimeBar({ ui, pick, onPlay, onReverse, onRestart, children }: { ui: SphereUi; pick: Pick; onPlay: () => void; onReverse: () => void; onRestart: () => void; children?: ReactNode }) {
  return (
    <View className="gap-2">
      <Chips>
        <Chip label={ui.playing ? `⏸ ${pick(SPHERE_UI.pause)}` : `▶ ${pick(SPHERE_UI.play)}`} on={ui.playing} onPress={onPlay} />
        <Chip label={pick(ui.speed < 0 ? U.forward : U.reverse)} on={ui.speed < 0} onPress={onReverse} />
        <Chip label={pick(U.restartLap)} onPress={onRestart} />
      </Chips>
      {children}
    </View>
  );
}

/** Change the simulation year (same day of the year), or come back to today. */
function YearPick({ simRef, pick, digits, onSet }: Common & { onSet: () => void }) {
  const y = usePoll(() => new Date(simRef.current.timeMs).getUTCFullYear());
  const to = (v: number) => {
    const d = new Date(simRef.current.timeMs);
    d.setUTCFullYear(Math.min(2200, Math.max(1800, Math.round(v))));
    simRef.current.timeMs = d.getTime();
    onSet();
  };
  return (
    <View className="gap-1">
      <Range label={`${pick(U.simYear)}: ${digits(y)} ${pick(U.ce)}`} value={y} min={1800} max={2200} step={1} onChange={to} />
      <Chips>
        <Chip
          label={pick(U.today)}
          onPress={() => {
            simRef.current.timeMs = Date.now();
            onSet();
          }}
        />
      </Chips>
    </View>
  );
}

function SunReadout({ simRef, year, pick, digits, ne, full = false }: Common & { full?: boolean }) {
  const hour = usePoll(() => Math.floor(simRef.current.timeMs / 3600000));
  const d = new Date(hour * 3600000);
  const trop = sunLongitude(d);
  const ayan = ayanamshaOf(year.current.ayanMode, d);
  const sid = wrap360(trop - ayan);
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  const cons = constellationSpans(d).find((c) => wrap360(trop - c.from) < wrap360(c.to - c.from));
  return (
    <ReadGrid>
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
    </ReadGrid>
  );
}

function ThreeYears({ simRef, pick, digits, ne, onSeek }: Common & { onSeek: (ms: number) => void }) {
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
    <View className="gap-3">
      {cards.map((c, k) => (
        <Pressable
          key={k}
          onPress={() => go(k)}
          accessibilityRole="button"
          accessibilityState={{ selected: arrived?.k === k }}
          className={cn("rounded-xl border p-3 active:opacity-70", arrived?.k !== k && "border-border")}
          style={arrived?.k === k ? { borderColor: c.color } : undefined}
        >
          <Text className="text-sm font-semibold" style={[NE, { color: c.color }]}>
            {pick(c.title)}
          </Text>
          <Small>{pick(c.meta)}</Small>
          <Text className="mt-1 text-xs font-medium text-foreground" style={NE}>
            → {pick(c.go)}
          </Text>
          {arrived?.k === k ? (
            <Text className="mt-1 text-xs font-semibold text-foreground" style={NE}>
              {pick(U.arrived)}: {when(arrived.ms, ne, digits)}
            </Text>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

function YearLengths({ pick, digits, ne, lapStartMs, onSeek }: Common & { lapStartMs: number; onSeek: (ms: number) => void }) {
  const measured = useMemo(() => {
    const start = new Date(lapStartMs);
    return { trop: measuredYear(start, "tropical").getTime(), sid: measuredYear(start, "sidereal").getTime() };
  }, [lapStartMs]);
  const mt = (measured.trop - lapStartMs) / DAY;
  const ms = (measured.sid - lapStartMs) / DAY;
  const card = (color: string, title: Bi, days: number, got: number, finish: Bi, at: number) => (
    <Box color={color}>
      <Tint color={color}>{pick(title)}</Tint>
      <Big>{dur(days, pick, digits)}</Big>
      <Tint>
        {pick(U.measured)}: {dur(got, pick, digits, 0)}
      </Tint>
      <Chip className="mt-2 self-start" label={pick(finish)} onPress={() => onSeek(at)} />
    </Box>
  );
  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        {card(C.sayana, U.tropicalYear, tropicalYearDays(), mt, U.finishTropical, measured.trop)}
        {card(C.nirayana, U.siderealYear, SIDEREAL_YEAR_DAYS, ms, U.finishSidereal, measured.sid)}
      </View>
      <ReadGrid>
        <Read label={`${pick(U.difference)} (${pick(U.meanJ2000)})`} value={dur(yearGapDays(), pick, digits)} />
        <Read label={`${pick(U.difference)} (${pick(U.measured)})`} value={dur(ms - mt, pick, digits)} />
        <Read label={pick(U.arrived)} value={`${when(measured.trop, ne, digits)} → ${when(measured.sid, ne, digits).split(" ").pop()}`} />
      </ReadGrid>
      <Small>{pick(U.measuredNote)}</Small>
    </View>
  );
}

function Exaggerate({ value, pick, digits, onPick }: { value: number; pick: Pick; digits: Digits; onPick: (k: number) => void }) {
  return (
    <View className="gap-1.5">
      <Small>{pick(U.exaggerate)}</Small>
      <Chips>
        {EXAGGERATIONS.map((k) => (
          <Chip key={k} label={k === 1 ? pick(U.exaggerateReal) : `×${digits(k)}`} on={value === k} onPress={() => onPick(k)} />
        ))}
      </Chips>
      {value > 1 ? (
        <Small>
          {pick(U.exaggerateNote)} {pick(U.shownGap)}: {dur(yearGapDays() * value, pick, digits, 0)}
        </Small>
      ) : null}
    </View>
  );
}

function CompareTable({ pick }: { pick: Pick }) {
  return (
    <View>
      <Row head cells={[pick(U.compareHead), pick(U.sayana), pick(U.nirayana)]} colors={[undefined, C.sayana, C.nirayana]} />
      {YEAR_COMPARE.map(([k, a, b], i) => (
        <Row key={i} cells={[pick(k), pick(a), pick(b)]} />
      ))}
    </View>
  );
}

function EpochControls({ year, pick, digits, ys, setYear, min, max, still = false }: Common & { ys: YearState; setYear: (p: Partial<YearState>) => void; min: number; max: number; still?: boolean }) {
  const y = usePoll(() => Math.round(yearOfMs(year.current.epochMs ?? Date.now())));
  const to = (v: number) => setYear({ epochMs: msOfYear(v), epochPlaying: false });
  return (
    <View className="gap-2">
      <Range label={`${pick(U.epoch)}: ${yearLabel(y, pick, digits)}`} value={Math.min(max, Math.max(min, y))} min={min} max={max} step={10} onChange={to} />
      {!still ? (
        <Chips>
          <Chip label={pick(ys.epochPlaying ? U.pausePrecession : U.playPrecession)} on={ys.epochPlaying} onPress={() => setYear({ epochPlaying: !ys.epochPlaying })} />
          {EPOCH_SPEEDS.map((v) => (
            <Chip key={v} label={`${digits(v)} ${pick(U.yearsPerSec)}`} on={ys.epochSpeed === v} onPress={() => setYear({ epochSpeed: v, epochPlaying: true })} />
          ))}
        </Chips>
      ) : null}
      <Chips>
        {[-3000, 499, 2000].map((v) => (
          <Chip key={v} label={yearLabel(v, pick, digits)} onPress={() => to(v)} />
        ))}
        <Chip label={pick(U.backToToday)} onPress={() => setYear({ epochMs: Date.now(), epochPlaying: false })} />
      </Chips>
    </View>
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
    <ReadGrid>
      <Read label={pick(U.rate)} value={digits(`${precessionRateArcsecPerYear(T).toFixed(2)}″/${pick(U.years)}`)} />
      <Read label={pick(U.period)} value={digits(`${Math.round(precessionPeriodYears()).toLocaleString("en-US")} ${pick(U.years)}`)} />
      <Read label={pick(U.equinoxShift)} value={digits(formatDms(P))} />
      <Read label={pick(U.poleNear)} value={`${pick(near.key)} · ${digits(near.sep.toFixed(1))}°`} />
      <Read label={pick(U.gapClock)} value={dur(yearGapDays(Math.max(-30, Math.min(30, T))), pick, digits)} />
    </ReadGrid>
  );
}

function AyanamshaPicker({ value, pick, onPick }: { value: DrikAyanamsha; pick: Pick; onPick: (m: DrikAyanamsha) => void }) {
  return (
    <View className="gap-2">
      <Small>{pick(U.pickAyanamsha)}</Small>
      <Chips>
        {AYANAMSHA_MODES.map((m) => (
          <Chip key={m} label={pick(AYANAMSHA_INFO[m].name)} on={value === m} onPress={() => onPick(m)} />
        ))}
      </Chips>
      <Small>{pick(AYANAMSHA_INFO[value].def)}</Small>
    </View>
  );
}

function AyanamshaReadout({ simRef, year, pick, digits, ne }: Common) {
  const snap = usePoll(
    () => ({ hour: Math.floor(simRef.current.timeMs / 3600000), mode: year.current.ayanMode }),
    (a, b) => a.hour === b.hour && a.mode === b.mode,
  );
  const d = new Date(snap.hour * 3600000);
  const trop = sunLongitude(d);
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  return (
    <View className="gap-3">
      <Text className="text-sm font-semibold text-foreground" style={NE}>
        {pick(U.formula)}
      </Text>
      <Small>
        {pick(U.sunTrop)}: {digits(trop.toFixed(3))}°
      </Small>
      <View>
        <Row head cells={[pick(U.ayanamsha), "−", "=", pick(U.sign)]} />
        {AYANAMSHA_MODES.map((m) => {
          const a = ayanamshaOf(m, d);
          const sid = wrap360(trop - a);
          const sign = signOf(sid).sign;
          const tint = m === snap.mode ? C.nirayana : undefined;
          return <Row key={m} on={m === snap.mode} cells={[pick(AYANAMSHA_INFO[m].name), `${digits(a.toFixed(3))}°`, `${digits(sid.toFixed(3))}°`, `${SIGN_GLYPHS[sign]} ${rashi[sign]}`]} colors={[tint, tint, tint, tint]} />;
        })}
      </View>
      <Small>✓ {pick(U.physicalSame)}</Small>
    </View>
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
    <View className="gap-3">
      <ReadGrid>
        <Read label={pick(U.sunTrop)} value={digits(formatDms(trop, false))} />
        <Read label={pick(U.ssSun)} value={digits(formatDms(ss, false))} />
        <Read label={pick(U.lahiriSun)} value={digits(formatDms(lahiri, false))} />
        <Read label={pick(U.ssMinusLahiri)} value={digits(formatDms(wrap360(ss - lahiri + 180) - 180))} />
        <Read label={pick(U.ssAyana)} value={digits(formatDms(chalana, false))} />
        <Read label={pick(U.tropMinusSs)} value={digits(formatDms(realGap))} />
      </ReadGrid>
      <View className="gap-2">
        {[
          { l: U.tropicalYear, v: tropicalYearDays(centuriesOf(d)), c: C.sayana },
          { l: U.siderealYear, v: SIDEREAL_YEAR_DAYS, c: C.nirayana },
          { l: U.suryaYear, v: SURYA_YEAR_DAYS, c: C.surya },
        ].map((x) => (
          <Box key={x.c} color={x.c} className="flex-row items-center justify-between">
            <Tint color={x.c}>{pick(x.l)}</Tint>
            <Text className="text-sm font-semibold text-foreground" style={NE}>
              {dur(x.v, pick, digits)}
            </Text>
          </Box>
        ))}
      </View>
      <Small>{pick(U.ssEpochNote)}</Small>
    </View>
  );
}

function BikramSambat({ pick, digits, ne, onSeek }: Common & { onSeek: (ms: number) => void }) {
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
    <View className="gap-4">
      <WhyCards items={BS_LAYERS} pick={pick} />
      <Chips>
        <Chip label={`◀ ${pick(U.meshaPrev)}`} onPress={() => go(-1)} />
        <Chip label={`${pick(U.meshaNext)} ▶`} onPress={() => go(1)} />
        <Chip label={`${SIGN_GLYPHS[0]} ${pick(U.meshaGlow)}`} on onPress={() => onSeek(mesha)} />
      </Chips>
      <ReadGrid>
        <Read label={pick(U.ingress)} value={when(mesha, ne, digits)} />
        <Read label={pick(U.civil)} value={data.bs ? `${digits(`${data.bs.year} ${months[data.bs.month - 1]} ${data.bs.day}`)}, ${(ne ? WEEKDAYS_NE : WEEKDAYS_EN)[data.weekday]}` : "—"} />
        <Read label={pick(U.tithiThen)} value={tithiName(data.tithi, ne, pick)} />
        <Read label={pick(U.lahiriIngress)} value={`${when(data.lahiri, ne, digits)} (${digits(`${hours > 0 ? "+" : ""}${hours.toFixed(1)}`)}${pick(U.hoursShort)})`} />
        <Read label={pick(U.equinoxBs)} value={`${when(data.equinox, ne, digits, false)} · ${digits(((mesha - data.equinox) / DAY).toFixed(1))} ${pick(U.daysAfter)}`} />
      </ReadGrid>
      {data.bs ? (
        <Card title={pick(U.monthTable)}>
          <Row head cells={[pick(U.sign), pick(U.month), pick(U.sankrantiAt), pick(U.monthDays)]} />
          {data.sankrantis.map((t, k) => {
            const a = data.starts[k];
            const b = data.starts[k + 1];
            const civil = safeBs(t.getTime());
            // The month's day 1 is not the sankranti's own civil day: the Shrawan/Magh sunrise–sunset rule moved it.
            const moved = civil !== null && !(civil.month === k + 1 && civil.day === 1);
            return (
              <Row
                key={k}
                cells={[`${SIGN_GLYPHS[k]} ${rashi[k]}`, months[k]!, `${when(t.getTime(), ne, digits)}${moved ? " *" : ""}`, a && b ? digits(Math.round((b.getTime() - a.getTime()) / DAY)) : "—"]}
              />
            );
          })}
          <Small className="mt-1">{pick(U.civilDayNote)}</Small>
        </Card>
      ) : null}
    </View>
  );
}

function Accumulation({ year, pick, digits, ys, onPick }: Common & { ys: YearState; onPick: (n: number) => void }) {
  const n = usePoll(() => Math.round(year.current.accumShown * 10) / 10);
  const a = accumulate(n);
  const target = accumulate(ys.accumYears);
  const bsPerDay = 1 / (SURYA_YEAR_DAYS - tropicalYearDays(0.26));
  return (
    <View className="gap-3">
      <Small>{pick(U.pickSpan)}</Small>
      <Chips>
        {SPANS.map((s) => (
          <Chip key={s} label={`${digits(s.toLocaleString("en-US"))} ${pick(U.years)}`} on={ys.accumYears === s} onPress={() => onPick(s)} />
        ))}
      </Chips>
      <View className="flex-row gap-3">
        <Box>
          <Tint>{pick(U.totalTime)}</Tint>
          <Big>{dur(a.gapDays, pick, digits, 0)}</Big>
        </Box>
        <Box>
          <Tint>{pick(U.angle)}</Tint>
          <Big>{digits(formatDms(a.angleDeg, false))}</Big>
        </Box>
      </View>
      <ReadGrid>
        <Read label={pick(U.inDays)} value={digits(`${target.gapDays.toFixed(target.gapDays < 1 ? 4 : 2)} ${pick(U.days)}`)} />
        <Read label={pick(U.perDay)} value={digits(`${target.yearsPerDay.toFixed(1)} ${pick(U.years)}`)} />
        <Read label={pick(U.perDegree)} value={digits(`${target.yearsPerDegree.toFixed(1)} ${pick(U.years)}`)} />
        <Read label={`${pick(U.bsDrift)} · ${pick(U.perDay)}`} value={digits(`${bsPerDay.toFixed(1)} ${pick(U.years)}`)} />
      </ReadGrid>
      <Note>{pick(U.notSlowed)}</Note>
    </View>
  );
}

function WhichCorrect({ pick }: { pick: Pick }) {
  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        <Box color={C.sayana}>
          <Tint color={C.sayana} bold>
            {pick(U.sayana)}
          </Tint>
          <Text className="text-sm text-foreground" style={NE}>
            {pick(U.sayanaBest)}
          </Text>
        </Box>
        <Box color={C.nirayana}>
          <Tint color={C.nirayana} bold>
            {pick(U.nirayana)}
          </Tint>
          <Text className="text-sm text-foreground" style={NE}>
            {pick(U.nirayanaBest)}
          </Text>
        </Box>
      </View>
      <View className="gap-2">
        {YEAR_PROS.map((p, i) => (
          <Box key={i} color={p.tone === "sayana" ? C.sayana : C.nirayana}>
            <Text className="text-sm font-semibold text-foreground" style={NE}>
              {p.good ? "✓" : "✗"} {pick(p.title)}
            </Text>
            <Small>{pick(p.body)}</Small>
          </Box>
        ))}
      </View>
      <CompareTable pick={pick} />
    </View>
  );
}
