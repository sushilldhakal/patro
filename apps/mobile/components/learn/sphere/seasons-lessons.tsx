/**
 * /learn/why-seasons in the app: seven lessons under one 3D model that starts
 * Sun-centred (the orbit, the tilt, the seasons, the length of the day) and
 * turns Earth-centred (the Sun's yearly path, solar longitude, the zodiac).
 * The website's counterpart is `SeasonsBody`; copy, maths and scene are
 * shared.
 */
import { useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, G, Line, Path, Polyline, Rect, Text as SvgText } from "react-native-svg";
import type * as THREE from "three";
import { cn } from "@vedic-patro/design-tokens/cn";
import { neutral } from "@vedic-patro/design-tokens";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { CONSTELLATION_NAMES } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { ayanamshaAt, nextSunLongitude, obliquityAt, signOf, sunLongitude, wrap360 } from "@vedic-patro/domain/learn/celestial-sphere";
import { altAzAt, constellationSpans } from "@vedic-patro/domain/learn/sky-rotation";
import {
  AU_MILLION_KM,
  TROPICAL_YEAR_DAYS,
  dailyInsolation,
  dayLengthHours,
  hemisphereTowardSun,
  dayLengthsOn,
  noonAltitude,
  seasonEvents,
  seasonOf,
  solarDeclination,
  sunDistanceAU,
  sunTimes,
  type SeasonEvent,
} from "@vedic-patro/domain/learn/seasons";
import { SEASON_EVENTS, SEASON_INTRO, SEASON_NAMES, SEASON_PARTS, SEASON_PLACES, SEASON_SECTIONS, SEASON_UI, SEASON_WHY, type SeasonStage } from "@vedic-patro/domain/learn/seasons-copy";
import { RASHI_NAMES, RASHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { adToBS, bsToAdOrNull, BS_MONTHS_NE } from "@vedic-patro/domain/calendar/bs-calendar";
import { HOME, SPHERE_COLORS, type SphereLayerKey, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { calDate, localParts, usePoll, type SphereUi } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import type { Digits, Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { Constellations, ZodiacBelt } from "@vedic-patro/ui/sphere3d/RotParts";
import { ROT_FIGURES, newRotState, type RotState } from "@vedic-patro/ui/sphere3d/sim/rot-sim";
import { SeasonParts } from "@vedic-patro/ui/sphere3d/SeasonParts";
import { FOLLOW_STAGES, SEASON_BOOK, SEASON_STAGE_SPEED, SPACE_STAGES, TRUE_TILT, aim, newSeasonState, type SeasonState } from "@vedic-patro/ui/sphere3d/sim/season-sim";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import { SphereStage, type LabelFn } from "./SphereStage";
import { StageScroll, useLessonScroll, useStageHeight } from "./StageScroll";
import { Card, Chip, Chips, Hud, Legend, Range, Read, ReadGrid, Row, Small } from "./lesson-ui";
import { DatePick, LayerChips, SphereLessons, Toggle, useBase, useSphereSim } from "./SphereLessons";

type SimRef = MutableRefObject<SphereSim>;
type SeasonRef = MutableRefObject<SeasonState>;

const NE = nepaliTextStyle();
const DAY = 86400000;
const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"].map((g) => `${g}︎`);
const EVENT_KEYS: SeasonEvent[] = ["march", "june", "september", "december"];
const SPEEDS: { value: number; label: Bi }[] = [
  { value: 1800, label: SEASON_UI.speedHalf },
  { value: 3600, label: SEASON_UI.speedHour },
  { value: 86400, label: SEASON_UI.speedDay },
  { value: 432000, label: SEASON_UI.speedFiveDays },
  { value: 864000, label: SEASON_UI.speedTenDays },
  { value: 2592000, label: SEASON_UI.speedMonth },
];
const LAYERS: { key: SphereLayerKey; label: Bi }[] = (
  ["ecliptic", "celestialEquator", "planes", "axis", "seasons", "sunlight", "terminator", "zodiacBelt", "constellations", "labels"] as const
).map((key) => ({ key, label: SPHERE_UI[key] }));
/** Which "why" panels each lesson keeps beside it. */
const WHY_OF: Record<SeasonStage, number[]> = { 1: [3], 2: [0, 1, 2], 3: [], 4: [2], 5: [], 6: [4], 7: [] };
const ZODIAC_VIEW_OPTIONS = [
  { v: "signs" as const, label: SEASON_UI.signs },
  { v: "constellations" as const, label: SEASON_UI.constellations },
];
const ZODIAC_OPTIONS = [
  { v: "tropical" as const, label: SPHERE_UI.tropical },
  { v: "sidereal" as const, label: SPHERE_UI.sidereal },
];
const HEMI_OPTIONS = [
  { v: "north" as const, label: SEASON_UI.northH },
  { v: "south" as const, label: SEASON_UI.southH },
];

const hm = (hours: number, pick: Pick) => {
  const m = Math.round(hours * 60);
  return `${Math.floor(m / 60)}${pick(SEASON_UI.hourShort)} ${String(m % 60).padStart(2, "0")}${pick(SEASON_UI.minuteShort)}`;
};
/** Noon UTC on the middle of each month: BS months in Nepali, Gregorian in English; plus which bar holds `iso`. */
function monthMids(iso: string, ne: boolean): { dates: Date[]; current: number } {
  if (ne) {
    const bs = adToBS(new Date(`${iso}T00:00:00Z`));
    const dates = Array.from({ length: 12 }, (_, m) => bsToAdOrNull(bs.year, m + 1, 15));
    if (dates.every(Boolean)) return { dates: dates.map((d) => new Date(d!.getTime() + DAY / 2)), current: bs.month - 1 };
  }
  const y = Number(iso.slice(0, 4));
  return { dates: Array.from({ length: 12 }, (_, m) => new Date(Date.UTC(y, m, 15, 12))), current: Number(iso.slice(5, 7)) - 1 };
}
const fixed = (v: number, n: number) => (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n);
/** The Sun's declination for a date with the tilt the page is showing. */
const declOf = (ms: number, tilt: number) => solarDeclination(sunLongitude(new Date(ms)), tilt);

type Common = { simRef: SimRef; season: SeasonRef; pick: Pick; digits: Digits; ne: boolean };

export function SeasonsScreen({ page, header, footer }: { page: MergedPage; header?: ReactNode; footer?: ReactNode }) {
  const { pick, digits, ne } = useBase();
  const height = useStageHeight();
  const { simRef, frame, registry, ui, set, refresh } = useSphereSim(SEASON_BOOK, (s) =>
    Object.assign(s, { speed: SEASON_STAGE_SPEED[1], view: "stars" as const, zodiac: "tropical" as const, space: true }),
  );
  const [initialSeason] = useState(newSeasonState);
  const season = useRef<SeasonState>(initialSeason);
  const [initialRot] = useState(() => newRotState(simRef.current.timeMs));
  const rot = useRef<RotState>(initialRot);
  const [ss, setSs] = useState(() => ({ ...initialSeason }));
  const setSeason = (patch: Partial<SeasonState>) => {
    Object.assign(season.current, patch);
    setSs({ ...season.current });
  };
  const [zodiacView, setZodiacViewState] = useState<RotState["zodiacView"]>("signs");
  const setZodiacView = (v: RotState["zodiacView"]) => {
    rot.current.zodiacView = v;
    setZodiacViewState(v);
  };

  /** Re-aim the camera at what the stage looks at, and glide there. */
  const reframe = () => {
    const s = simRef.current;
    aim(s, season.current);
    s.cameraToken++;
    refresh();
    setSs({ ...season.current });
  };
  const enterStage = (n: number) => {
    const stage = n as SeasonStage;
    const s = simRef.current;
    if (s.stage === stage) return;
    Object.assign(season.current, { tilt: TRUE_TILT, follow: FOLLOW_STAGES.includes(stage), seek: null });
    Object.assign(s, { stage, space: SPACE_STAGES.includes(stage), speed: SEASON_STAGE_SPEED[stage], playing: !s.reducedMotion, view: "stars" });
    reframe();
  };
  const scroll = useLessonScroll(enterStage);
  const reset = () => {
    const s = simRef.current;
    const stage = s.stage as SeasonStage;
    Object.assign(s, { timeMs: Date.now(), ...HOME, speed: SEASON_STAGE_SPEED[stage], playing: !s.reducedMotion, space: SPACE_STAGES.includes(stage) });
    Object.assign(season.current, newSeasonState(), { follow: FOLLOW_STAGES.includes(stage) });
    reframe();
  };
  const setSpace = (space: boolean) => {
    simRef.current.space = space;
    reframe();
  };
  /** Glide the clock (and the Earth along its orbit) to an instant. */
  const seekTo = (ms: number) => {
    season.current.seek = { from: simRef.current.timeMs, to: ms, t: 0 };
    set({ playing: false });
  };
  const chips = (keys: SphereLayerKey[]) => <LayerChips keys={keys} ui={ui} set={set} pick={pick} />;
  const common: Common = { simRef, season, pick, digits, ne };
  const pause = () => set({ playing: false });

  const controls: Record<number, ReactNode> = {
    1: (
      <>
        <YearTimeline {...common} onScrub={pause} />
        <YearReadout {...common} />
        {chips(["axis", "seasons", "planes"])}
        <Small>{pick(SEASON_UI.notToScale)}</Small>
      </>
    ),
    2: (
      <>
        <Toggle value={ss.hemisphere} options={HEMI_OPTIONS} onPick={(v) => setSeason({ hemisphere: v })} pick={pick} />
        <TiltExperiment
          tilt={ss.tilt}
          onTilt={(tilt) => {
            pause();
            setSeason({ tilt });
          }}
          pick={pick}
        />
        <YearTimeline {...common} onScrub={pause} />
        <Insolation {...common} />
        <YearReadout {...common} />
        {chips(["sunlight", "terminator", "seasons"])}
      </>
    ),
    3: (
      <>
        <EventPicker {...common} tzMin={ui.tzMin} onSeek={seekTo} />
        <Toggle value={ss.hemisphere} options={HEMI_OPTIONS} onPick={(v) => setSeason({ hemisphere: v })} pick={pick} />
        <YearReadout {...common} />
      </>
    ),
    4: (
      <>
        <DayLength {...common} ui={ui} set={set} />
        {chips(["terminator", "sunlight"])}
      </>
    ),
    5: (
      <>
        <YearTimeline {...common} onScrub={pause} />
        <YearReadout {...common} geo />
        {chips(["ecliptic", "celestialEquator", "zodiacBelt", "constellations"])}
      </>
    ),
    6: (
      <>
        <Toggle value={ui.zodiac} options={ZODIAC_OPTIONS} onPick={(v) => set({ zodiac: v })} pick={pick} />
        <LongitudeDial {...common} />
      </>
    ),
    7: (
      <>
        <Toggle value={zodiacView} options={ZODIAC_VIEW_OPTIONS} onPick={setZodiacView} pick={pick} />
        <Toggle value={ui.zodiac} options={ZODIAC_OPTIONS} onPick={(v) => set({ zodiac: v })} pick={pick} />
        <ZodiacJourney {...common} tzMin={ui.tzMin} onSet={pause} />
      </>
    ),
  };

  const viewToggle = (
    <View className="flex-row rounded-full border border-white/10 bg-black/55 p-0.5">
      {[true, false].map((sp) => (
        <Pressable
          key={String(sp)}
          onPress={() => setSpace(sp)}
          accessibilityRole="button"
          accessibilityState={{ selected: ui.space === sp }}
          accessibilityLabel={pick(sp ? SEASON_UI.helio : SEASON_UI.geo)}
          className={cn("h-8 flex-row items-center gap-1 rounded-full px-2.5", ui.space === sp && "bg-white/90")}
        >
          <Ionicons name={sp ? "sunny" : "earth"} size={14} color={ui.space === sp ? neutral.black : neutral.white} />
          <Text className={cn("text-diagram-sm", ui.space === sp ? "text-black" : "text-white/80")} style={NE}>
            {pick(sp ? SEASON_UI.helio : SEASON_UI.geo)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
  const space = (glow: THREE.Texture) => <SeasonParts sim={simRef} season={season} frame={frame} registry={registry} glow={glow} />;
  const scene = (glow: THREE.Texture) => (
    <>
      <ZodiacBelt sim={simRef} rot={rot} frame={frame} registry={registry} />
      <Constellations sim={simRef} registry={registry} glow={glow} />
    </>
  );
  const labels = (label: LabelFn) => <SeasonLabels label={label} pick={pick} ne={ne} />;

  const stage = (
    <SphereStage
      sim={simRef}
      frame={frame}
      registry={registry}
      ui={ui}
      set={set}
      onReset={reset}
      onStep={(d) => scroll.scrollToStage(ui.stage + d)}
      stageTitles={SEASON_SECTIONS.map((s) => s.title)}
      height={height}
      layerKeys={LAYERS}
      speeds={SPEEDS}
      scene={scene}
      space={space}
      labels={labels}
      hud={<SeasonHud {...common} />}
      viewToggle={viewToggle}
    />
  );
  return (
    <StageScroll stage={stage} scroll={scroll}>
      <SphereLessons
        page={page}
        intro={SEASON_INTRO}
        lessons={SEASON_SECTIONS}
        parts={SEASON_PARTS}
        partLabel={SEASON_UI.partLabel}
        stage={ui.stage}
        controls={controls}
        why={SEASON_WHY}
        whyOf={WHY_OF}
        scroll={scroll}
        header={header}
        footer={footer}
      />
    </StageScroll>
  );
}

/* ── Labels and readout over the canvas ────────────────────────────── */

function SeasonLabels({ label, pick, ne }: { label: LabelFn; pick: Pick; ne: boolean }) {
  const C = SPHERE_COLORS;
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  const short = (v: Bi) => pick(v).split(" (")[0]!;
  return (
    <>
      {label("h-sun", pick(SEASON_UI.sun), C.sun, { strong: true })}
      {label("h-earth", pick(SEASON_UI.earth), C.celestialEquator, { strong: true })}
      {label("h-np", pick(SEASON_UI.axisParallel), C.axis, { layer: "axis" })}
      {label("h-orbit", pick(SEASON_UI.orbit), C.celestialEquator)}
      {label("h-plane", pick(SEASON_UI.eclipticPlane), C.ecliptic, { layer: "planes" })}
      {SEASON_EVENTS.map((e) => label(`h-ev-${e.key}`, short(e.title), C.celestialEquator, { layer: "seasons", strong: true }))}
      {label("h-peri", pick(SEASON_UI.perihelion), C.marker, { layer: "seasons" })}
      {label("h-aph", pick(SEASON_UI.aphelion), C.marker, { layer: "seasons" })}
      {label("h-obs", pick(SPHERE_UI.observer), C.horizon, { strong: true, dim: false, lift: true })}
      {label("h-dayArc", pick(SEASON_UI.dayArc), C.ecliptic, { dim: false })}
      {label("h-nightArc", pick(SEASON_UI.nightArc), C.celestialEquator, { dim: false })}
      {rashi.map((n, k) => label(`rsign-${k}`, `${SIGN_GLYPHS[k]} ${n}`, k % 2 ? C.zodiacB : C.zodiacA, { layer: "zodiacBelt" }))}
      {Object.entries(CONSTELLATION_NAMES).map(([k, n]) => label(`cons-${k}`, pick(n), C.axis, { layer: "zodiacBelt" }))}
      {ROT_FIGURES.map((f) => label(`fig-${f.en}`, ne ? f.ne : f.en, C.grid, { layer: "constellations" }))}
    </>
  );
}

function SeasonHud({ simRef, season, pick, digits, ne }: Common) {
  const h = usePoll(
    () => {
      const s = simRef.current;
      const d = new Date(s.timeMs);
      const lon = sunLongitude(d);
      const decl = solarDeclination(lon, season.current.tilt);
      const tilt = obliquityAt(d);
      const ra = wrap360(Math.atan2(Math.cos(tilt * (Math.PI / 180)) * Math.sin(lon * (Math.PI / 180)), Math.cos(lon * (Math.PI / 180))) / (Math.PI / 180));
      const alt = s.stage === 4 ? altAzAt(d, ra, solarDeclination(lon, tilt), s.lat, s.lon).alt : 0;
      return { key: Math.floor(s.timeMs / 60000), stage: s.stage, lon, decl, alt, local: localParts(s.timeMs, s.tzMin) };
    },
    (a, b) => a.key === b.key && a.stage === b.stage,
  );
  if (h.stage === 4) {
    const status = h.alt > -0.833 ? SEASON_UI.isDay : h.alt > -6 ? SEASON_UI.isTwilight : SEASON_UI.isNight;
    return (
      <Hud
        title={pick(status)}
        cells={[
          { label: pick(SEASON_UI.localTime), value: digits(`${ne ? calDate(h.local.date, true).slice(5) : h.local.date.slice(5)} ${h.local.time}`) },
          { label: pick(SEASON_UI.sunAlt), value: `${digits(fixed(h.alt, 1))}°` },
        ]}
      />
    );
  }
  return (
    <Hud
      title={digits(calDate(h.local.date, ne))}
      cells={[
        { label: pick(SEASON_UI.hudLon), value: `${digits(fixed(h.lon, 1))}°` },
        { label: pick(SEASON_UI.hudDecl), value: `${h.decl >= 0 ? "+" : "−"}${digits(fixed(Math.abs(h.decl), 1))}°` },
      ]}
    />
  );
}

/* ── Year: timeline and readouts ───────────────────────────────────── */

function YearTimeline({ simRef, pick, digits, onScrub }: Common & { onScrub: () => void }) {
  const t = usePoll(
    () => {
      const d = new Date(simRef.current.timeMs);
      const y = d.getUTCFullYear();
      return { y, day: Math.round((d.getTime() - Date.UTC(y, 0, 1)) / DAY) };
    },
    (a, b) => a.y === b.y && a.day === b.day,
  );
  const ev = useMemo(() => seasonEvents(t.y), [t.y]);
  const len = Date.UTC(t.y + 1, 0, 1) - Date.UTC(t.y, 0, 1);
  const to = (day: number) => {
    const s = simRef.current;
    const within = ((s.timeMs % DAY) + DAY) % DAY;
    s.timeMs = Date.UTC(t.y, 0, 1) + Math.round(day) * DAY + within;
    onScrub();
  };
  return (
    <View className="gap-1">
      <Range label={`${pick(SEASON_UI.year)} · ${digits(t.y)}`} value={t.day} min={0} max={len / DAY - 1} step={1} onChange={to} />
      <Chips>
        {EVENT_KEYS.map((k) => (
          <Chip key={k} label={pick(SEASON_EVENTS.find((e) => e.key === k)!.title).split(" (")[0]!} onPress={() => to((ev[k].getTime() - Date.UTC(t.y, 0, 1)) / DAY)} />
        ))}
      </Chips>
    </View>
  );
}

function YearReadout({ simRef, season, pick, digits, ne, geo = false }: Common & { geo?: boolean }) {
  const r = usePoll(
    () => {
      const ms = simRef.current.timeMs;
      const d = new Date(ms);
      const lon = sunLongitude(d);
      const tilt = season.current.tilt;
      return { ms: Math.floor(ms / 3600000), lon, decl: solarDeclination(lon, tilt), dist: sunDistanceAU(d), tilt, tz: simRef.current.tzMin };
    },
    (a, b) => a.ms === b.ms && a.tilt === b.tilt,
  );
  const toward = hemisphereTowardSun(r.lon, r.tilt);
  const flat = r.tilt === 0;
  const seasonName = (h: "north" | "south") => (flat ? "—" : pick(SEASON_NAMES[seasonOf(r.lon, h)]));
  return (
    <ReadGrid>
      <Read label={pick(SEASON_UI.date)} value={digits(calDate(localParts(r.ms * 3600000, r.tz).date, ne))} />
      <Read label={pick(SEASON_UI.solarLon)} value={`${digits(fixed(r.lon, 1))}°`} />
      <Read label={pick(SEASON_UI.decl)} value={`${r.decl >= 0 ? "+" : "−"}${digits(fixed(Math.abs(r.decl), 2))}°`} />
      {geo ? null : (
        <Read
          label={pick(SEASON_UI.distance)}
          value={`${digits(ne ? fixed((r.dist * AU_MILLION_KM) / 10, 2) : fixed(r.dist * AU_MILLION_KM, 1))} ${pick(SEASON_UI.millionKm)} · ${digits(fixed(r.dist, 4))} AU`}
        />
      )}
      <Read label={`${pick(SEASON_UI.seasonIn)} · ${pick(SEASON_UI.northH)}`} value={seasonName("north")} />
      <Read label={`${pick(SEASON_UI.seasonIn)} · ${pick(SEASON_UI.southH)}`} value={seasonName("south")} />
      {geo ? null : <Read label={pick(SEASON_UI.towardSun)} value={toward ? pick(toward === "north" ? SEASON_UI.northH : SEASON_UI.southH) : pick(SEASON_UI.neither)} />}
    </ReadGrid>
  );
}

/* ── Lesson 2: the tilt experiment and where the sunlight goes ─────── */

function TiltExperiment({ tilt, onTilt, pick }: { tilt: number; onTilt: (t: number) => void; pick: Pick }) {
  const off = tilt === 0;
  return (
    <Card title={pick(SEASON_UI.experiment)}>
      <View className="gap-1">
        {SEASON_UI.experimentSteps.map((st, i) => (
          <Text key={i} className="text-sm leading-relaxed text-foreground" style={NE}>
            {i + 1}. {pick(st)}
          </Text>
        ))}
      </View>
      <Chip className="mt-3 self-start" on label={`${pick(off ? SEASON_UI.restoreTilt : SEASON_UI.removeTilt)} · ${pick(off ? SEASON_UI.tiltOff : SEASON_UI.tiltOn)}`} onPress={() => onTilt(off ? TRUE_TILT : 0)} />
      {off ? <Small className="mt-2 text-foreground">{pick(SEASON_UI.noTiltResult)}</Small> : null}
    </Card>
  );
}

const INSOL_LATS = Array.from({ length: 37 }, (_, i) => -90 + i * 5);
const TABLE_LATS = [60, 30, 0, -30, -60];

function Insolation({ simRef, season, pick, digits }: Common) {
  const colors = useThemeColors();
  const r = usePoll(
    () => {
      const ms = simRef.current.timeMs;
      const tilt = season.current.tilt;
      return { day: Math.floor(ms / DAY), decl: declOf(ms, tilt), dist: sunDistanceAU(new Date(ms)), tilt };
    },
    (a, b) => a.day === b.day && a.tilt === b.tilt,
  );
  const W = 300;
  const H = 120;
  const max = 560;
  const pts = INSOL_LATS.map((lat) => `${((lat + 90) / 180) * W},${H - (dailyInsolation(lat, r.decl, r.dist) / max) * H}`).join(" ");
  return (
    <View className="gap-1">
      <Small>
        {pick(SEASON_UI.insolation)} · {pick(SEASON_UI.insolationUnit)}
      </Small>
      <Svg viewBox={`-4 -4 ${W + 8} ${H + 22}`} width="100%" height={150} color={colors.foreground} accessibilityLabel={pick(SEASON_UI.insolation)}>
        <Line x1={0} y1={H} x2={W} y2={H} stroke="currentColor" strokeOpacity={0.25} />
        <Line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke="currentColor" strokeOpacity={0.15} strokeDasharray="3 3" />
        <Polyline points={pts} fill="none" stroke={SPHERE_COLORS.ecliptic} strokeWidth={2.5} strokeLinejoin="round" />
        {[-90, -60, -30, 0, 30, 60, 90].map((lat) => (
          <SvgText key={lat} x={((lat + 90) / 180) * W} y={H + 14} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity={0.6}>
            {`${digits(lat)}°`}
          </SvgText>
        ))}
      </Svg>
      <View>
        <Row head cells={[pick(SEASON_UI.latShort), pick(SEASON_UI.noonAltShort), pick(SEASON_UI.dayShort), "W/m²"]} />
        {TABLE_LATS.map((lat) => (
          <Row
            key={lat}
            cells={[`${digits(lat)}°`, `${digits(fixed(noonAltitude(lat, r.decl), 1))}°`, digits(hm(dayLengthHours(lat, r.decl), pick)), digits(Math.round(dailyInsolation(lat, r.decl, r.dist)))]}
          />
        ))}
      </View>
    </View>
  );
}

/* ── Lesson 3: the four events ─────────────────────────────────────── */

function EventPicker({ simRef, pick, digits, ne, tzMin, onSeek }: Common & { tzMin: number; onSeek: (ms: number) => void }) {
  const year = usePoll(() => new Date(simRef.current.timeMs).getUTCFullYear());
  const [chosen, setChosen] = useState<SeasonEvent>("june");
  const ev = useMemo(() => seasonEvents(year), [year]);
  const go = (k: SeasonEvent) => {
    setChosen(k);
    const now = simRef.current.timeMs;
    // The next one ahead, so the Earth travels forward round its orbit.
    const at = ev[k].getTime() > now + DAY ? ev[k].getTime() : seasonEvents(year + 1)[k].getTime();
    onSeek(at);
  };
  const info = SEASON_EVENTS.find((e) => e.key === chosen)!;
  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        {SEASON_EVENTS.map((e) => {
          const p = localParts(ev[e.key].getTime(), tzMin);
          return (
            <Pressable
              key={e.key}
              onPress={() => go(e.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: chosen === e.key }}
              className={cn("min-w-[46%] flex-1 basis-[46%] rounded-xl border p-3 active:opacity-70", chosen === e.key ? "border-ill-amber70" : "border-border")}
            >
              <Text className="text-sm font-semibold text-foreground" style={NE}>
                {pick(e.title)}
              </Text>
              <Small>{digits(`${calDate(p.date, ne)} ${p.time}`)}</Small>
            </Pressable>
          );
        })}
      </View>
      <View className="gap-1">
        {info.points.map((pt, i) => (
          <Text key={i} className="text-sm leading-relaxed text-foreground" style={NE}>
            • {pick(pt)}
          </Text>
        ))}
      </View>
    </View>
  );
}

/* ── Lesson 4: day and night ───────────────────────────────────────── */

function DayLength({ simRef, pick, digits, ne, ui, set }: Common & { ui: SphereUi; set: (p: Partial<SphereUi>) => void }) {
  const colors = useThemeColors();
  const day = usePoll(() => localParts(simRef.current.timeMs, simRef.current.tzMin).date);
  const t = useMemo(() => sunTimes(new Date(Date.parse(`${day}T12:00:00Z`) - ui.tzMin * 60000), ui.lat, ui.lon, ui.tzMin), [day, ui.lat, ui.lon, ui.tzMin]);
  const mids = useMemo(() => monthMids(day, ne), [day, ne]);
  const months = useMemo(() => dayLengthsOn(mids.dates, ui.lat), [mids, ui.lat]);
  const place = SEASON_PLACES.find((p) => Math.abs(p.lat - ui.lat) < 1e-6 && Math.abs(p.lon - ui.lon) < 1e-6);
  const clock = (d: Date | null) => (d ? digits(localParts(d.getTime(), ui.tzMin).time) : "—");
  return (
    <View className="gap-4">
      <Chips>
        {SEASON_PLACES.map((p) => (
          <Chip key={p.key} label={pick(p.label)} on={place?.key === p.key} onPress={() => set({ lat: p.lat, lon: p.lon, tzMin: p.tzMin })} />
        ))}
      </Chips>
      <Range label={`${pick(SEASON_UI.latitude)} · ${digits(fixed(ui.lat, 1))}°`} value={ui.lat} min={-89} max={89} step={0.5} onChange={(v) => set({ lat: v })} />
      <DatePick simRef={simRef} tzMin={ui.tzMin} pick={pick} onChange={() => {}} onSet={() => set({ playing: true })} />
      {t.polar ? (
        <Text className="text-sm font-semibold text-ill-amber70" style={NE}>
          {pick(t.polar === "midnightSun" ? SEASON_UI.midnightSun : SEASON_UI.polarNight)}
        </Text>
      ) : null}
      <ReadGrid>
        <Read label={pick(SEASON_UI.sunrise)} value={clock(t.sunrise)} />
        <Read label={pick(SEASON_UI.solarNoon)} value={clock(t.noon)} />
        <Read label={pick(SEASON_UI.sunset)} value={clock(t.sunset)} />
        <Read label={pick(SEASON_UI.dayLength)} value={digits(hm(t.dayHours, pick))} />
        <Read label={pick(SEASON_UI.nightLength)} value={digits(hm(t.nightHours, pick))} />
        <Read label={pick(SEASON_UI.noonAlt)} value={`${digits(fixed(t.noonAlt, 1))}°`} />
      </ReadGrid>
      <Small>{pick(SEASON_UI.refractionNote)}</Small>
      <View className="gap-1">
        <Small>{pick(SEASON_UI.yearCurve)}</Small>
        <Svg viewBox="0 0 300 124" width="100%" height={130} color={colors.foreground} accessibilityLabel={pick(SEASON_UI.yearCurve)}>
          <Line x1={0} y1={50} x2={300} y2={50} stroke="currentColor" strokeOpacity={0.2} strokeDasharray="3 3" />
          {months.map((h, i) => (
            <G key={i}>
              <Rect x={i * 25 + 4} y={100 - (h / 24) * 100} width={17} height={(h / 24) * 100} rx={3} fill={SPHERE_COLORS.ecliptic} fillOpacity={mids.current === i ? 1 : 0.45} />
              <SvgText x={i * 25 + 12.5} y={116} textAnchor="middle" fontSize={ne ? "7" : "9"} fill="currentColor" fillOpacity={mids.current === i ? 1 : 0.6}>
                {ne ? BS_MONTHS_NE[i] : digits(i + 1)}
              </SvgText>
            </G>
          ))}
        </Svg>
      </View>
    </View>
  );
}

/* ── Lesson 6: the 360° dial and the tropical year ─────────────────── */

function LongitudeDial({ simRef, pick, digits, ne }: Common) {
  const colors = useThemeColors();
  const r = usePoll(
    () => {
      const d = new Date(simRef.current.timeMs);
      return { day: Math.floor(d.getTime() / DAY), lon: sunLongitude(d), ayan: ayanamshaAt(d), year: d.getUTCFullYear(), tz: simRef.current.tzMin };
    },
    (a, b) => a.day === b.day,
  );
  const years = useMemo(() => {
    const a = seasonEvents(r.year);
    const next = seasonEvents(r.year + 1);
    const makara = nextSunLongitude(new Date(a.december.getTime() - DAY), wrap360(270 + r.ayan));
    const karka = nextSunLongitude(new Date(a.june.getTime() - DAY), wrap360(90 + r.ayan));
    return { len: (next.march.getTime() - a.march.getTime()) / DAY, dec: a.december, jun: a.june, makara, karka };
  }, [r.year, r.ayan]);
  const C = 110;
  const at = (lon: number, rad: number) => [C + rad * Math.cos((lon * Math.PI) / 180), C - rad * Math.sin((lon * Math.PI) / 180)] as const;
  const arc = (from: number, to: number, rad: number) => {
    const [x0, y0] = at(from, rad);
    const [x1, y1] = at(to, rad);
    return `M ${x0} ${y0} A ${rad} ${rad} 0 1 0 ${x1} ${y1}`;
  };
  const date = (d: Date) => digits(calDate(localParts(d.getTime(), r.tz).date, ne));
  const [sx, sy] = at(r.lon, 88);
  return (
    <View className="gap-4">
      <View className="items-center">
        <Svg viewBox="0 0 220 220" width={240} height={240} color={colors.foreground} accessibilityLabel={pick(SEASON_UI.solarLon)}>
          <Circle cx={C} cy={C} r={88} fill="none" stroke="currentColor" strokeOpacity={0.2} strokeWidth={14} />
          <Path d={arc(270, 90, 88)} fill="none" stroke={SPHERE_COLORS.ecliptic} strokeOpacity={0.55} strokeWidth={14} />
          <Path d={arc(90, 270, 88)} fill="none" stroke={SPHERE_COLORS.celestialEquator} strokeOpacity={0.45} strokeWidth={14} />
          {Array.from({ length: 12 }, (_, k) => {
            const [x0, y0] = at(k * 30, 95);
            const [x1, y1] = at(k * 30, 81);
            const [u0, v0] = at(k * 30 + r.ayan, 70);
            const [u1, v1] = at(k * 30 + r.ayan, 60);
            return (
              <G key={k}>
                <Line x1={x0} y1={y0} x2={x1} y2={y1} stroke="currentColor" strokeOpacity={0.7} />
                <Line x1={u0} y1={v0} x2={u1} y2={v1} stroke={SPHERE_COLORS.marker} strokeOpacity={0.9} />
              </G>
            );
          })}
          <Circle cx={C} cy={C} r={65} fill="none" stroke={SPHERE_COLORS.marker} strokeOpacity={0.35} />
          {[0, 90, 180, 270].map((l) => {
            const [x, y] = at(l, 104);
            return (
              <SvgText key={l} x={x} y={y + 3} textAnchor="middle" fontSize="9" fill="currentColor">
                {`${digits(l)}°`}
              </SvgText>
            );
          })}
          <Line x1={C} y1={C} x2={sx} y2={sy} stroke={SPHERE_COLORS.sun} strokeWidth={1.5} />
          <Circle cx={sx} cy={sy} r={7} fill={SPHERE_COLORS.sun} />
          <SvgText x={C} y={C - 4} textAnchor="middle" fontSize="18" fontWeight="700" fill="currentColor">
            {`${digits(fixed(r.lon, 1))}°`}
          </SvgText>
        </Svg>
      </View>
      <Small className="text-center">
        {pick(SEASON_UI.uttarayana)} {digits(270)}°→{digits(90)}° · {pick(SEASON_UI.dakshinayana)} {digits(90)}°→{digits(270)}°
      </Small>
      <View className="flex-row flex-wrap gap-3">
        <Legend color={SPHERE_COLORS.ecliptic} label={pick(SEASON_UI.uttarayana)} />
        <Legend color={SPHERE_COLORS.celestialEquator} label={pick(SEASON_UI.dakshinayana)} />
        <Legend color={SPHERE_COLORS.marker} label={pick(SPHERE_UI.sidereal)} />
      </View>
      <ReadGrid>
        <Read label={pick(SEASON_UI.solarLon)} value={`${digits(fixed(r.lon, 2))}°`} />
        <Read label={pick(SEASON_UI.siderealLon)} value={`${digits(fixed(wrap360(r.lon - r.ayan), 2))}°`} />
        <Read label={pick(SEASON_UI.ayanamsha)} value={`${digits(fixed(r.ayan, 2))}°`} />
        <Read label={pick(SEASON_UI.tropicalYear)} value={`${digits(fixed(years.len, 4))} ${pick(SEASON_UI.days)}`} />
        <Read label={pick(SEASON_UI.meanTropicalYear)} value={`${digits(TROPICAL_YEAR_DAYS)} ${pick(SEASON_UI.days)}`} />
        <Read label={pick(SEASON_UI.siderealYear)} value={`${digits("365.2564")} ${pick(SEASON_UI.days)}`} />
      </ReadGrid>
      <View>
        <Row head cells={["", pick(SEASON_UI.uttarayana), pick(SEASON_UI.dakshinayana)]} />
        <Row cells={[pick(SEASON_UI.solsticeTurn), date(years.dec), date(years.jun)]} />
        <Row cells={[pick(SEASON_UI.sankrantiTurn), date(years.makara), date(years.karka)]} />
      </View>
      <Small>{pick(SEASON_UI.precession)}</Small>
    </View>
  );
}

/* ── Lesson 7: the Sun through the zodiac ──────────────────────────── */

function ZodiacJourney({ simRef, pick, digits, ne, tzMin, onSet }: Common & { tzMin: number; onSet: () => void }) {
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  const r = usePoll(
    () => {
      const d = new Date(simRef.current.timeMs);
      return { hour: Math.floor(d.getTime() / 3600000), lon: sunLongitude(d), ayan: ayanamshaAt(d), year: d.getUTCFullYear() };
    },
    (a, b) => a.hour === b.hour,
  );
  const setLon = (lon: number) => {
    // This year's pass through that longitude, counted from the March equinox.
    const start = seasonEvents(r.year).march.getTime() - DAY;
    simRef.current.timeMs = nextSunLongitude(new Date(start), lon).getTime();
    onSet();
  };
  const trop = signOf(r.lon);
  const sid = signOf(r.lon - r.ayan);
  const span = constellationSpans(new Date(r.hour * 3600000)).find((s) => wrap360(r.lon - s.from) < wrap360(s.to - s.from));
  const consName = span ? (CONSTELLATION_NAMES as Record<string, Bi | undefined>)[span.key] : undefined;
  return (
    <View className="gap-4">
      <Range label={`${pick(SEASON_UI.longitudeSlider)} · ${digits(Math.round(r.lon) % 360)}°`} value={Math.round(r.lon) % 360} min={0} max={359} step={1} onChange={setLon} />
      <ReadGrid>
        <Read label={pick(SEASON_UI.reachesOn)} value={digits(calDate(localParts(r.hour * 3600000, tzMin).date, ne))} />
        <Read label={pick(SEASON_UI.solarLon)} value={`${digits(fixed(r.lon, 1))}°`} />
        <Read label={pick(SEASON_UI.tropicalSign)} value={`${SIGN_GLYPHS[trop.sign]} ${rashi[trop.sign]} ${digits(Math.floor(trop.deg))}°`} />
        <Read label={pick(SEASON_UI.siderealSign)} value={`${SIGN_GLYPHS[sid.sign]} ${rashi[sid.sign]} ${digits(Math.floor(sid.deg))}°`} />
        <Read label={pick(SEASON_UI.constellation)} value={consName ? pick(consName) : "—"} />
        <Read label={pick(SEASON_UI.ayanamsha)} value={`${digits(fixed(r.ayan, 2))}°`} />
      </ReadGrid>
    </View>
  );
}
