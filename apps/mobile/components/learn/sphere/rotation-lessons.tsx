/**
 * /learn/earth-rotation-day in the app: seven lessons in two parts under the
 * shared 3D celestial sphere. Part one is the sky's daily turn (15° an hour,
 * the sidereal day, circumpolar stars); part two grows the same sphere into
 * the ecliptic, the zodiac belt and the Sun, Moon and planets. The website's
 * counterpart is `SkyRotationBody`; copy, sky maths and scene are shared.
 */
import { useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import type * as THREE from "three";
import { cn } from "@vedic-patro/design-tokens/cn";
import { illustration } from "@vedic-patro/design-tokens";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { SPHERE_STARS, SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { BODY_NAMES, CONSTELLATION_NAMES, ROT_INTRO, ROT_PARTS, ROT_SECTIONS, ROT_UI, ROT_WHY, type RotStage } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { ayanamshaAt, formatDms, obliquityAt, signOf, wrap360 } from "@vedic-patro/domain/learn/celestial-sphere";
import {
  SIDEREAL_RATE_DEG_PER_HOUR,
  altAzAt,
  SKY_BODIES,
  bodyAt,
  bodySpeed,
  constellationSpans,
  culminations,
  hoursAbove,
  nearestRetrograde,
  nextTransit,
  precessToDate,
  skyTurnDeg,
  starClass,
  type SkyBody,
} from "@vedic-patro/domain/learn/sky-rotation";
import { RASHI_NAMES, RASHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { HOME, SPHERE_COLORS, type SphereLayerKey, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { localParts, usePoll, type SphereUi } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import type { Digits, Pick } from "@vedic-patro/ui/sphere3d/sim/text";
import { RotParts } from "@vedic-patro/ui/sphere3d/RotParts";
import { CLASS_COLOR, ROT_BOOK, ROT_FIGURES, ROT_STAGE_SPEED, ROT_STAGE_VIEW, bodyColor, newRotState, type RotState } from "@vedic-patro/ui/sphere3d/sim/rot-sim";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { SphereStage, type LabelFn } from "./SphereStage";
import { StageScroll, useLessonScroll, useStageHeight } from "./StageScroll";
import { Bar, Chip, Chips, Hud, Legend, Range, Read, ReadGrid, Row, Small } from "./lesson-ui";
import { DatePick, LayerChips, SphereLessons, Toggle, useBase, useSphereSim } from "./SphereLessons";

const NE = nepaliTextStyle();
const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"].map((g) => `${g}︎`);
const SPEEDS: { value: number; label: Bi }[] = [
  { value: 60, label: ROT_UI.speedMinute },
  { value: 900, label: ROT_UI.speedQuarter },
  { value: 1800, label: ROT_UI.speedHalf },
  { value: 3600, label: ROT_UI.speedHour },
  { value: 14400, label: ROT_UI.speedFour },
  { value: 86400, label: ROT_UI.speedDay },
  { value: 172800, label: ROT_UI.speedTwoDays },
  { value: 432000, label: ROT_UI.speedFiveDays },
];
const LAYERS: { key: SphereLayerKey; label: Bi }[] = (
  ["celestialEquator", "ecliptic", "zodiacBelt", "constellations", "trails", "orbits", "axis", "poles", "horizon", "labels", "starNames"] as const
).map((key) => ({ key, label: SPHERE_UI[key] }));
const PRESETS = [0, 1, 2, 3, 6, 12, 24];
const LAT_PRESETS: { lat: number; label: Bi }[] = [
  { lat: 0, label: ROT_UI.equator },
  { lat: HOME.lat, label: ROT_UI.kathmandu },
  { lat: 69.65, label: ROT_UI.tromso },
  { lat: 89.9, label: ROT_UI.northPole },
  { lat: -33.87, label: ROT_UI.sydney },
];
/** Which short "why" notes each lesson keeps beside it. */
const WHY_OF: Record<RotStage, number[]> = { 1: [0], 2: [1], 3: [2], 4: [], 5: [3], 6: [3, 4], 7: [0, 1, 2, 3, 4] };
const RETRO_DAYS: Record<Exclude<SkyBody, "sun" | "moon">, number> = { mercury: 40, venus: 60, mars: 110, jupiter: 130, saturn: 150 };
const VIEW_OPTIONS = [
  { v: "stars" as const, label: SPHERE_UI.viewStars },
  { v: "ground" as const, label: SPHERE_UI.viewGround },
];
const ZODIAC_VIEW_OPTIONS = [
  { v: "signs" as const, label: ROT_UI.signs },
  { v: "constellations" as const, label: ROT_UI.constellations },
];
const ZODIAC_OPTIONS = [
  { v: "tropical" as const, label: SPHERE_UI.tropical },
  { v: "sidereal" as const, label: SPHERE_UI.sidereal },
];

const hm = (ms: number) => {
  const m = Math.round(Math.abs(ms) / 60000);
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};

type SimRef = MutableRefObject<SphereSim>;
type RotRef = MutableRefObject<RotState>;

export function SkyRotationScreen({ page, header, footer }: { page: MergedPage; header?: ReactNode; footer?: ReactNode }) {
  const { pick, digits, ne } = useBase();
  const height = useStageHeight();
  const { simRef, frame, registry, ui, set } = useSphereSim(ROT_BOOK, (s) => Object.assign(s, { speed: ROT_STAGE_SPEED[1], view: ROT_STAGE_VIEW[1], zodiac: "tropical" as const }));
  const [initialRot] = useState(() => newRotState(simRef.current.timeMs));
  const rot = useRef<RotState>(initialRot);
  /** Page state the controls show (the scene reads the ref; this mirrors it for React). */
  const [rs, setRs] = useState(() => ({ ...initialRot }));
  const setRot = (patch: Partial<RotState>) => {
    Object.assign(rot.current, patch);
    setRs({ ...rot.current });
  };
  const titles = ROT_SECTIONS.map((s) => s.title);

  /** The clock before the zodiac lesson's fast year walk, put back when the reader leaves it. */
  const beforeYearWalk = useRef<number | null>(null);
  const enterStage = (n: number) => {
    const stage = n as RotStage;
    const s = simRef.current;
    if (s.stage === stage) return;
    if (stage === 5) beforeYearWalk.current = s.timeMs;
    else if (s.stage === 5 && beforeYearWalk.current !== null) {
      s.timeMs = beforeYearWalk.current;
      beforeYearWalk.current = null;
    }
    let book = ROT_BOOK;
    if (stage === 2 || stage === 3) {
      rot.current.demoStartMs = s.timeMs;
      // A star below the horizon makes a poor demo: take the highest one that is not the pole star.
      const alt = (k: string) => {
        const st = SPHERE_STARS.find((x) => x.key === k)!;
        return altAzAt(new Date(s.timeMs), st.ra, st.dec, s.lat, s.lon).alt;
      };
      if (alt(rot.current.starKey) < 15) rot.current.starKey = SPHERE_STARS.filter((x) => x.key !== "polaris").reduce((a, b) => (alt(b.key) > alt(a.key) ? b : a)).key;
      book = aimBook(s, rot.current.starKey, stage);
    }
    if (stage === 7) Object.assign(rot.current, { motion: "daily", trailDays: null, trailVersion: rot.current.trailVersion + 1 });
    set({ book, stage, speed: ROT_STAGE_SPEED[stage], playing: !s.reducedMotion, view: ROT_STAGE_VIEW[stage], cameraToken: s.cameraToken + 1 });
    setRs({ ...rot.current });
  };
  const scroll = useLessonScroll(enterStage);

  const reset = () => {
    const s = simRef.current;
    const now = Date.now();
    const stage = s.stage as RotStage;
    rot.current = { ...newRotState(now), trailVersion: rot.current.trailVersion + 1 };
    set({ book: ROT_BOOK, timeMs: now, ...HOME, speed: ROT_STAGE_SPEED[stage], playing: !s.reducedMotion, view: ROT_STAGE_VIEW[stage], cameraToken: s.cameraToken + 1 });
    setRs({ ...rot.current });
  };

  const chips = (keys: SphereLayerKey[]) => <LayerChips keys={keys} ui={ui} set={set} pick={pick} />;

  /** A new demo star: measure from now, and turn the camera to face it. */
  const pickStar = (k: string) => {
    const s = simRef.current;
    setRot({ starKey: k, demoStartMs: s.timeMs });
    Object.assign(s, { book: aimBook(s, k, s.stage), cameraToken: s.cameraToken + 1 });
  };

  const showRetro = () => {
    const k = rot.current.selected;
    if (k === "sun" || k === "moon") return;
    const mid = nearestRetrograde(k, new Date(simRef.current.timeMs));
    const days = RETRO_DAYS[k];
    const p = bodyAt(k, mid);
    const eps = obliquityAt(mid);
    // Where the loop is, in three.js coordinates of the stars view (the equatorial frame turned so its pole points up).
    const lon = p.lon * (Math.PI / 180);
    const lat = p.lat * (Math.PI / 180);
    const e = eps * (Math.PI / 180);
    const x = Math.cos(lat) * Math.cos(lon);
    const yE = Math.cos(lat) * Math.sin(lon);
    const zE = Math.sin(lat);
    const y = yE * Math.cos(e) - zE * Math.sin(e);
    const z = yE * Math.sin(e) + zE * Math.cos(e);
    // Stand off to one side of the loop (dropped along screen-up) so it does not sit over the Earth.
    const d = [x, z, -y];
    const up = [-d[1]! * d[0]!, 1 - d[1]! * d[1]!, -d[1]! * d[2]!];
    const n = Math.hypot(...up) || 1;
    const pose = d.map((c, i) => c * 10 - (up[i]! / n) * 3.5) as [number, number, number];
    const bodies = Object.fromEntries(SKY_BODIES.map((b) => [b, b === k || b === "sun"])) as Record<SkyBody, boolean>;
    setRot({ motion: "stars", trailDays: days, trailCenterMs: mid.getTime(), trailVersion: rot.current.trailVersion + 1, bodies });
    set({
      book: { ...ROT_BOOK, poses: { ...ROT_BOOK.poses, 7: pose } },
      timeMs: mid.getTime() - days * 0.85 * 86400000,
      view: "stars",
      speed: k === "mercury" || k === "venus" ? 172800 : 432000,
      playing: true,
      cameraToken: simRef.current.cameraToken + 1,
    });
  };

  const setMotion = (m: RotState["motion"]) => {
    setRot({ motion: m, trailDays: null, trailVersion: rot.current.trailVersion + 1 });
    set({ book: ROT_BOOK, view: m === "daily" ? "ground" : "stars", speed: m === "daily" ? 1800 : 172800, playing: true, cameraToken: simRef.current.cameraToken + 1 });
  };

  const controls: Record<number, ReactNode> = {
    1: (
      <>
        <Toggle value={ui.view} options={VIEW_OPTIONS} onPick={(v) => set({ view: v })} pick={pick} />
        {chips(["axis", "poles", "horizon", "constellations"])}
      </>
    ),
    2: (
      <>
        <StarChips value={rs.starKey} onPick={pickStar} pick={pick} />
        <Timeline simRef={simRef} rot={rot} pick={pick} digits={digits} onScrub={() => set({ playing: false })} />
      </>
    ),
    3: (
      <>
        <StarChips value={rs.starKey} onPick={pickStar} pick={pick} />
        <DayCompare
          pick={pick}
          digits={digits}
          onStep={(ms) => {
            simRef.current.timeMs += ms;
            set({ playing: false });
          }}
          onRestart={() => setRot({ demoStartMs: simRef.current.timeMs })}
        />
        <TransitTable simRef={simRef} starKey={rs.starKey} pick={pick} digits={digits} />
      </>
    ),
    4: <Circumpolar ui={ui} set={set} pick={pick} digits={digits} />,
    5: (
      <>
        <Toggle value={rs.zodiacView} options={ZODIAC_VIEW_OPTIONS} onPick={(v) => setRot({ zodiacView: v })} pick={pick} />
        <Toggle value={ui.zodiac} options={ZODIAC_OPTIONS} onPick={(v) => set({ zodiac: v })} pick={pick} />
        {chips(["ecliptic", "celestialEquator", "zodiacBelt", "constellations"])}
        {rs.zodiacView === "constellations" ? <SpanTable pick={pick} digits={digits} /> : null}
      </>
    ),
    6: (
      <>
        <DatePick simRef={simRef} tzMin={ui.tzMin} pick={pick} onChange={() => setRot({ trailVersion: rot.current.trailVersion + 1 })} onSet={() => set({ playing: false })} />
        <BodyChips rs={rs} setRot={setRot} pick={pick} />
        {chips(["trails", "orbits", "zodiacBelt"])}
        <BodyReadout simRef={simRef} rot={rot} pick={pick} digits={digits} ne={ne} />
      </>
    ),
    7: (
      <>
        <MotionCompare motion={rs.motion} onPick={setMotion} pick={pick} />
        <BodyChips rs={rs} setRot={setRot} pick={pick} selectOnly />
        <Chips>
          <Chip label={`${pick(ROT_UI.retroDemo)} · ${pick(BODY_NAMES[rs.selected])}`} on onPress={showRetro} disabled={rs.selected === "sun" || rs.selected === "moon"} />
        </Chips>
        {rs.selected === "sun" || rs.selected === "moon" ? <Small>{pick(ROT_UI.retroNone)}</Small> : null}
        <BodyReadout simRef={simRef} rot={rot} pick={pick} digits={digits} ne={ne} />
      </>
    ),
  };

  const scene = (glow: THREE.Texture) => <RotParts sim={simRef} rot={rot} frame={frame} registry={registry} glow={glow} />;
  const labels = (label: LabelFn) => <RotLabels label={label} simRef={simRef} rot={rot} pick={pick} digits={digits} ne={ne} />;
  const hud = ui.stage === 2 || ui.stage === 3 ? <RateHud simRef={simRef} rot={rot} pick={pick} digits={digits} /> : null;

  const stage = (
    <SphereStage
      sim={simRef}
      frame={frame}
      registry={registry}
      ui={ui}
      set={set}
      onReset={reset}
      onStep={(d) => scroll.scrollToStage(ui.stage + d)}
      stageTitles={titles}
      height={height}
      layerKeys={LAYERS}
      speeds={SPEEDS}
      scene={scene}
      labels={labels}
      hud={hud}
    />
  );
  return (
    <StageScroll stage={stage} scroll={scroll}>
      <SphereLessons
        page={page}
        intro={ROT_INTRO}
        lessons={ROT_SECTIONS}
        parts={ROT_PARTS}
        partLabel={ROT_UI.partLabel}
        stage={ui.stage}
        controls={controls}
        why={ROT_WHY}
        whyOf={WHY_OF}
        scroll={scroll}
        header={header}
        footer={footer}
      />
    </StageScroll>
  );
}

/**
 * The book with the camera of `stage` looking down the celestial pole on the
 * demo star's side, in the ground view's coordinates (east +x, zenith +y,
 * north −z): every daily circle is then a true circle round the pole.
 */
function aimBook(s: SphereSim, starKey: string, stage: number) {
  const st = SPHERE_STARS.find((x) => x.key === starKey) ?? SPHERE_STARS[0]!;
  const sign = st.dec < -5 ? -1 : 1;
  const phi = s.lat * (Math.PI / 180);
  const pose: [number, number, number] = [1.5, sign * Math.sin(phi) * 14.5 + 1, -sign * Math.cos(phi) * 14.5];
  return { ...ROT_BOOK, poses: { ...ROT_BOOK.poses, [stage]: pose } };
}

/* ── Labels and readout over the canvas ────────────────────────────── */

function RotLabels({ label, simRef, rot, pick, digits, ne }: { label: LabelFn; simRef: SimRef; rot: RotRef; pick: Pick; digits: Digits; ne: boolean }) {
  const turn = usePoll(() => Math.round(skyTurnDeg(rot.current.demoStartMs, simRef.current.timeMs) * 100) / 100);
  const lat = usePoll(() => simRef.current.lat);
  const starKey = usePoll(() => rot.current.starKey);
  const star = SPHERE_STARS.find((s) => s.key === starKey) ?? SPHERE_STARS[0]!;
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  const C = SPHERE_COLORS;
  const limit = lat >= 0 ? 90 - lat : -(90 + lat);
  return (
    <>
      {ROT_FIGURES.map((f) => label(`fig-${f.en}`, ne ? f.ne : f.en, C.grid, { layer: "constellations" }))}
      {label("demoStar", pick(star.name), C.marker, { strong: true, dim: false, lift: true })}
      {label("demoStart", pick(ROT_UI.startMark), C.marker, { dim: false })}
      {label("demoArc", `${digits(turn.toFixed(2))}°`, C.marker, { strong: true, dim: false })}
      {label("cpLimit", `${pick(ROT_UI.limit)} ${digits(limit.toFixed(1))}°`, CLASS_COLOR.circumpolar, { strong: true })}
      {label("belt", pick(SPHERE_UI.zodiacBelt), C.ecliptic, { layer: "zodiacBelt" })}
      {rashi.map((n, k) => label(`rsign-${k}`, `${SIGN_GLYPHS[k]} ${n}`, k % 2 ? C.zodiacB : C.zodiacA, { layer: "zodiacBelt" }))}
      {Object.entries(CONSTELLATION_NAMES).map(([key, n]) => label(`cons-${key}`, pick(n), C.axis, { layer: "zodiacBelt" }))}
      {SKY_BODIES.map((k) => label(`body-${k}`, pick(BODY_NAMES[k]), bodyColor(k), { strong: true, lift: true }))}
    </>
  );
}

/** The big 15°-per-hour readout over the canvas. */
function RateHud({ simRef, rot, pick, digits }: { simRef: SimRef; rot: RotRef; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => {
      const ms = simRef.current.timeMs - rot.current.demoStartMs;
      return { ms: Math.round(ms / 60000) * 60000, turn: Math.round(skyTurnDeg(0, ms) * 100) / 100 };
    },
    (a, b) => a.ms === b.ms && a.turn === b.turn,
  );
  return (
    <Hud
      title={pick(ROT_UI.bigRate)}
      extra={pick(ROT_UI.formula)}
      cells={[
        { label: pick(ROT_UI.elapsed), value: digits(hm(snap.ms)) },
        { label: pick(ROT_UI.turned), value: `${digits(snap.turn.toFixed(2))}°` },
      ]}
    />
  );
}

/* ── Lesson controls ───────────────────────────────────────────────── */

function StarChips({ value, onPick, pick }: { value: string; onPick: (k: string) => void; pick: Pick }) {
  return (
    <View className="gap-1.5">
      <Small>{pick(ROT_UI.pickStar)}</Small>
      <Chips>
        {SPHERE_STARS.map((st) => (
          <Chip key={st.key} label={pick(st.name)} on={value === st.key} onPress={() => onPick(st.key)} />
        ))}
      </Chips>
    </View>
  );
}

function Timeline({ simRef, rot, pick, digits, onScrub }: { simRef: SimRef; rot: RotRef; pick: Pick; digits: Digits; onScrub: () => void }) {
  const hours = usePoll(() => Math.round(((simRef.current.timeMs - rot.current.demoStartMs) / 3600000) * 20) / 20);
  const to = (h: number) => {
    simRef.current.timeMs = rot.current.demoStartMs + h * 3600000;
    onScrub();
  };
  return (
    <View className="gap-3">
      <Range
        label={`${pick(ROT_UI.timeline)}: ${digits(hours.toFixed(2))} h → ${digits((hours * SIDEREAL_RATE_DEG_PER_HOUR).toFixed(2))}°`}
        value={Math.min(24, Math.max(0, hours))}
        min={0}
        max={24}
        step={0.05}
        onChange={to}
      />
      <Chips>
        {PRESETS.map((h) => (
          <Chip key={h} label={`${digits(h)}h · ${digits(h === 24 ? (h * SIDEREAL_RATE_DEG_PER_HOUR).toFixed(2) : String(h * 15))}°`} on={Math.abs(hours - h) < 0.03} onPress={() => to(h)} />
        ))}
      </Chips>
      <ReadGrid>
        <Read label={pick(ROT_UI.perHour)} value={digits("15°")} />
        <Read label={pick(ROT_UI.starRate)} value={digits(`${SIDEREAL_RATE_DEG_PER_HOUR.toFixed(3)}°/h`)} />
      </ReadGrid>
    </View>
  );
}

function DayCompare({ pick, digits, onStep, onRestart }: { pick: Pick; digits: Digits; onStep: (ms: number) => void; onRestart: () => void }) {
  const card = (label: Bi, value: Bi, step: Bi, ms: number) => (
    <View className="flex-1 rounded-xl border border-border p-3">
      <Small>{pick(label)}</Small>
      <Text className="text-lg font-bold text-foreground" style={NE}>
        {pick(value)}
      </Text>
      <Chip className="mt-2 self-start" label={pick(step)} onPress={() => onStep(ms)} />
    </View>
  );
  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        {card(ROT_UI.solarDay, ROT_UI.solarDayValue, ROT_UI.stepSolar, 86400000)}
        {card(ROT_UI.siderealDay, ROT_UI.siderealDayValue, ROT_UI.stepSidereal, 86164091)}
      </View>
      <Small>
        {pick(ROT_UI.stepHint)} {digits("360° ÷ 23h 56m 04s = 15.041°/h")}
      </Small>
      <Chips>
        <Chip label={pick(ROT_UI.restart)} onPress={onRestart} />
      </Chips>
    </View>
  );
}

function TransitTable({ simRef, starKey, pick, digits }: { simRef: SimRef; starKey: string; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => ({ day: Math.floor((simRef.current.timeMs + simRef.current.tzMin * 60000) / 86400000), lon: simRef.current.lon, tz: simRef.current.tzMin }),
    (a, b) => a.day === b.day && a.lon === b.lon && a.tz === b.tz,
  );
  const st = SPHERE_STARS.find((s) => s.key === starKey) ?? SPHERE_STARS[0]!;
  const rows = useMemo(() => {
    const start = snap.day * 86400000 - snap.tz * 60000;
    const eq = precessToDate(st.ra, st.dec, new Date(start), obliquityAt(new Date(start)));
    const out: { date: string; time: string; gain: number | null }[] = [];
    let prev: number | null = null;
    for (let d = 0; d < 7; d++) {
      const t = nextTransit(new Date(start + d * 86400000), eq.ra, snap.lon).getTime();
      const { date, time } = localParts(t, snap.tz);
      const sec = new Date(t + snap.tz * 60000).toISOString().slice(17, 19);
      out.push({ date, time: `${time}:${sec}`, gain: prev === null ? null : 86400000 - (t - prev) });
      prev = t;
    }
    return out;
  }, [snap.day, snap.lon, snap.tz, st.ra, st.dec]);
  return (
    <View>
      <Row head cells={[pick(ROT_UI.day), pick(ROT_UI.transitTable), ""]} />
      {rows.map((r) => (
        <Row
          key={r.date}
          cells={[digits(r.date), digits(r.time), r.gain === null ? "" : `${digits(`${Math.floor(r.gain / 60000)}m ${String(Math.round((r.gain % 60000) / 1000)).padStart(2, "0")}s`)} ${pick(ROT_UI.earlier)}`]}
        />
      ))}
    </View>
  );
}

function Circumpolar({ ui, set, pick, digits }: { ui: SphereUi; set: (p: Partial<SphereUi>) => void; pick: Pick; digits: Digits }) {
  const lat = ui.lat;
  const limit = lat >= 0 ? 90 - lat : -(90 + lat);
  return (
    <View className="gap-3">
      <Range label={`${pick(ROT_UI.latitude)}: ${digits(formatDms(lat))}`} value={lat} min={-89.9} max={89.9} step={0.1} onChange={(v) => set({ lat: v })} />
      <Chips>
        {LAT_PRESETS.map((p) => (
          <Chip key={p.lat} label={pick(p.label)} on={Math.abs(lat - p.lat) < 0.05} onPress={() => set({ lat: p.lat })} />
        ))}
      </Chips>
      <ReadGrid>
        <Read label={pick(ROT_UI.poleAlt)} value={digits(`${Math.abs(lat).toFixed(1)}° (${lat >= 0 ? "N" : "S"})`)} />
        <Read label={pick(ROT_UI.limit)} value={digits(`${limit >= 0 ? ">" : "<"} ${limit.toFixed(1)}°`)} />
      </ReadGrid>
      <View className="flex-row flex-wrap gap-3">
        {(["circumpolar", "risesSets", "neverRises"] as const).map((c) => (
          <Legend key={c} color={CLASS_COLOR[c]} label={pick(ROT_UI[c])} />
        ))}
      </View>
      <View>
        <Row head cells={[pick(ROT_UI.classTable), pick(ROT_UI.hoursUp), pick(ROT_UI.maxAlt)]} />
        {SPHERE_STARS.map((st) => {
          const c = starClass(st.dec, lat);
          return (
            <Row
              key={st.key}
              cells={[`● ${pick(st.name)}`, digits(`${hoursAbove(st.dec, lat).toFixed(1)} ${pick(ROT_UI.hoursUnit)}`), digits(`${culminations(st.dec, lat).max.toFixed(1)}°`)]}
              colors={[CLASS_COLOR[c]]}
            />
          );
        })}
      </View>
    </View>
  );
}

function SpanTable({ pick, digits }: { pick: Pick; digits: Digits }) {
  const spans = useMemo(() => constellationSpans(new Date()), []);
  return (
    <View className="gap-1.5">
      {spans.map((s) => {
        const w = wrap360(s.to - s.from);
        return <Bar key={s.key} label={pick(CONSTELLATION_NAMES[s.key]!)} value={digits(`${w.toFixed(1)}°`)} frac={w / 45} color={w > 30 ? illustration.amber70 : illustration.teal55} />;
      })}
    </View>
  );
}

function BodyChips({ rs, setRot, pick, selectOnly = false }: { rs: RotState; setRot: (p: Partial<RotState>) => void; pick: Pick; selectOnly?: boolean }) {
  const all = SKY_BODIES.every((k) => rs.bodies[k]);
  return (
    <View className="gap-2">
      <Small>{pick(selectOnly ? ROT_UI.selected : ROT_UI.bodies)}</Small>
      <Chips>
        {SKY_BODIES.map((k) => (
          <Chip
            key={k}
            dot={bodyColor(k)}
            label={pick(BODY_NAMES[k])}
            on={selectOnly ? rs.selected === k : rs.bodies[k]}
            onPress={() =>
              selectOnly
                ? setRot({ selected: k })
                : setRot({ bodies: { ...rs.bodies, [k]: !rs.bodies[k] }, selected: rs.bodies[k] ? rs.selected : k, trailVersion: rs.trailVersion + 1 })
            }
          />
        ))}
        {!selectOnly || !all ? (
          <Chip
            label={pick(ROT_UI.showAll)}
            onPress={() => setRot({ bodies: Object.fromEntries(SKY_BODIES.map((k) => [k, true])) as Record<SkyBody, boolean>, trailDays: null, trailVersion: rs.trailVersion + 1 })}
          />
        ) : null}
      </Chips>
      {!selectOnly ? (
        <Chips>
          {SKY_BODIES.filter((k) => rs.bodies[k]).map((k) => (
            <Chip key={k} label={`${pick(ROT_UI.selected)}: ${pick(BODY_NAMES[k])}`} on={rs.selected === k} onPress={() => setRot({ selected: k })} />
          ))}
        </Chips>
      ) : null}
    </View>
  );
}

function BodyReadout({ simRef, rot, pick, digits, ne }: { simRef: SimRef; rot: RotRef; pick: Pick; digits: Digits; ne: boolean }) {
  const snap = usePoll(
    () => ({ key: rot.current.selected, hour: Math.floor(simRef.current.timeMs / 3600000) }),
    (a, b) => a.key === b.key && a.hour === b.hour,
  );
  const date = new Date(snap.hour * 3600000);
  const p = bodyAt(snap.key, date);
  const v = bodySpeed(snap.key, date);
  const sid = wrap360(p.lon - ayanamshaAt(date));
  const rashi = ne ? RASHI_NAMES_NE : RASHI_NAMES;
  const sign = signOf(sid).sign;
  const cons = constellationSpans(date).find((s) => wrap360(p.lon - s.from) < wrap360(s.to - s.from));
  const retro = v < 0 && snap.key !== "sun" && snap.key !== "moon";
  return (
    <ReadGrid>
      <Read label={pick(ROT_UI.eclLon)} value={digits(formatDms(p.lon, false))} />
      <Read label={pick(ROT_UI.sidLon)} value={digits(formatDms(sid, false))} />
      <Read label={pick(ROT_UI.eclLat)} value={digits(formatDms(p.lat))} />
      <Read label={pick(ROT_UI.speed)} value={`${digits(v.toFixed(3))}${pick(ROT_UI.degPerDay)} · ${pick(retro ? ROT_UI.retro : ROT_UI.direct)}`} />
      <Read label={`${pick(ROT_UI.inSign)} (${pick(SPHERE_UI.sidereal)})`} value={`${SIGN_GLYPHS[sign]} ${rashi[sign]}`} />
      <Read label={pick(ROT_UI.inConstellation)} value={cons ? pick(CONSTELLATION_NAMES[cons.key]!) : "—"} />
    </ReadGrid>
  );
}

function MotionCompare({ motion, onPick, pick }: { motion: RotState["motion"]; onPick: (m: RotState["motion"]) => void; pick: Pick }) {
  return (
    <View className="gap-3">
      {(["daily", "stars"] as const).map((m) => (
        <Pressable
          key={m}
          onPress={() => onPick(m)}
          accessibilityRole="button"
          accessibilityState={{ selected: motion === m }}
          className={cn("rounded-xl border p-3 active:opacity-70", motion === m ? "border-ill-amber70" : "border-border")}
        >
          <Text className="text-sm font-semibold text-foreground" style={NE}>
            {m === "daily" ? "A · " : "B · "}
            {pick(m === "daily" ? ROT_UI.dailyMode : ROT_UI.starsMode)}
          </Text>
          <Small>{pick(m === "daily" ? ROT_UI.dailyMeta : ROT_UI.starsMeta)}</Small>
        </Pressable>
      ))}
    </View>
  );
}
