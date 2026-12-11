/**
 * /learn/why-seasons: seven lessons beside one 3D model that starts
 * Sun-centred (the orbit, the tilt, the seasons, the length of the day) and
 * turns Earth-centred (the Sun's yearly path, solar longitude, the zodiac).
 * One sphere sim and one season state drive both pictures on one clock; the
 * scene reads them every frame and the readouts poll them.
 */
import { lazy, Suspense, useMemo, useRef, useState, useSyncExternalStore, type MutableRefObject, type ReactNode } from "react";
import { Earth as EarthIcon, Sun as SunIcon } from "lucide-react";
import type * as THREE from "three";
import { useLanguage } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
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
import { useLocaleDigits } from "@/i18n/digits";
import { importWithRetry } from "@/lib/lazy-route";
import { LayerChips, Read, type Digits, type Pick } from "../celestial-sphere/CelestialSphereBody";
import { LessonColumn } from "../celestial-sphere/LessonColumn";
import { HOME, SPHERE_COLORS, newSphereSim, type LabelRegistry, type SphereFrame, type SphereLayerKey, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { calDate, localParts, uiOf, usePoll, useScrollStage, type SphereUi } from "../celestial-sphere/use-sphere";
import type { LabelFn } from "../celestial-sphere/SphereViewport";
import { Constellations, ZodiacBelt } from "@vedic-patro/ui/sphere3d/RotParts";
import { DatePick, Toggle } from "../sky-rotation/SkyRotationBody";
import { ROT_FIGURES, newRotState, type RotState } from "@vedic-patro/ui/sphere3d/sim/rot-sim";
import { SeasonParts } from "@vedic-patro/ui/sphere3d/SeasonParts";
import { FOLLOW_STAGES, SEASON_BOOK, SEASON_STAGE_SPEED, SPACE_STAGES, TRUE_TILT, aim, newSeasonState, type SeasonState } from "@vedic-patro/ui/sphere3d/sim/season-sim";

const Viewport = lazy(() => importWithRetry(() => import("../celestial-sphere/SphereViewport")));

type SimRef = MutableRefObject<SphereSim>;
type SeasonRef = MutableRefObject<SeasonState>;

const DAY = 86400000;
const noopSubscribe = () => () => {};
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

export function SeasonsBody({ page }: { page: MergedPage }) {
  const lang = useLanguage();
  const pick: Pick = (v) => (lang === "ne" ? v.ne : v.en);
  const digits = useLocaleDigits();
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true, []);
  const [initial] = useState(() => {
    const s = newSphereSim(reducedMotion, SEASON_BOOK);
    return Object.assign(s, { speed: SEASON_STAGE_SPEED[1], view: "stars" as const, zodiac: "tropical" as const, space: true });
  });
  const simRef = useRef(initial);
  const [initialSeason] = useState(newSeasonState);
  const season = useRef<SeasonState>(initialSeason);
  const [initialRot] = useState(() => newRotState(initial.timeMs));
  const rot = useRef<RotState>(initialRot);
  const frame = useRef<SphereFrame>({ gmst: 0, lst: 0, eps: 23.44, sunLon: 0, ayanamsha: 24, asc: null });
  const registry = useMemo<LabelRegistry>(() => new Map(), []);
  const [ui, setUi] = useState<SphereUi>(() => uiOf(initial));
  const set = (patch: Partial<SphereUi>) => {
    Object.assign(simRef.current, patch);
    setUi(uiOf(simRef.current));
  };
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
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  /** Re-aim the camera at what the stage looks at, and glide there. */
  const reframe = () => {
    const s = simRef.current;
    aim(s, season.current);
    s.cameraToken++;
    setUi(uiOf(s));
    setSs({ ...season.current });
  };

  const enterStage = (stage: SeasonStage) => {
    const s = simRef.current;
    if (s.stage === stage) return;
    Object.assign(season.current, { tilt: TRUE_TILT, follow: FOLLOW_STAGES.includes(stage), seek: null });
    Object.assign(s, { stage, space: SPACE_STAGES.includes(stage), speed: SEASON_STAGE_SPEED[stage], playing: !s.reducedMotion, view: "stars" });
    reframe();
  };
  const { textCol, bar } = useScrollStage(SEASON_SECTIONS, (st) => enterStage(st as SeasonStage));

  const goTo = (i: number) => document.getElementById(SEASON_SECTIONS[i]?.slug ?? "")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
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
  const common = { simRef, season, pick, digits };

  const controls: Record<SeasonStage, ReactNode> = {
    1: (
      <>
        <YearTimeline {...common} onScrub={() => set({ playing: false })} />
        <YearReadout {...common} />
        {chips(["axis", "seasons", "planes"])}
        <p className={S.readLabel}>{pick(SEASON_UI.notToScale)}</p>
      </>
    ),
    2: (
      <>
        <Toggle value={ss.hemisphere} options={HEMI_OPTIONS} onPick={(v) => setSeason({ hemisphere: v })} pick={pick} />
        <TiltExperiment tilt={ss.tilt} onTilt={(tilt) => {
            set({ playing: false });
            setSeason({ tilt });
          }} pick={pick} />
        <YearTimeline {...common} onScrub={() => set({ playing: false })} />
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
        <YearTimeline {...common} onScrub={() => set({ playing: false })} />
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
        <ZodiacJourney {...common} tzMin={ui.tzMin} onSet={() => set({ playing: false })} />
      </>
    ),
  };

  const viewToggle = (
    <div className={S.toolGroup}>
      {[true, false].map((space) => (
        <button key={String(space)} type="button" aria-pressed={ui.space === space} title={pick(space ? SEASON_UI.helio : SEASON_UI.geo)} onClick={() => setSpace(space)} className={cn(S.toolBtn, ui.space === space ? S.toolOn : S.toolOff)}>
          <span className="flex items-center gap-1.5">
            {space ? <SunIcon className="size-3.5" /> : <EarthIcon className="size-3.5" />}
            <span className="sr-only sm:not-sr-only">{pick(space ? SEASON_UI.helio : SEASON_UI.geo)}</span>
          </span>
        </button>
      ))}
    </div>
  );
  const space = (glow: THREE.Texture) => <SeasonParts sim={simRef} season={season} frame={frame} registry={registry} glow={glow} />;
  const scene = (glow: THREE.Texture) => (
    <>
      <ZodiacBelt sim={simRef} rot={rot} frame={frame} registry={registry} />
      <Constellations sim={simRef} registry={registry} glow={glow} />
    </>
  );
  const labels = (label: LabelFn) => <SeasonLabels label={label} pick={pick} lang={lang} />;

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
              stageTitles={SEASON_SECTIONS.map((s) => s.title)}
              layerKeys={LAYERS}
              speeds={SPEEDS}
              scene={scene}
              space={space}
              labels={labels}
              hud={<Hud {...common} />}
              viewToggle={viewToggle}
            />
          </Suspense>
        ) : (
          <div className={S.placeholder}>…</div>
        )}
      </div>
      <LessonColumn
        page={page}
        intro={SEASON_INTRO}
        lessons={SEASON_SECTIONS}
        parts={SEASON_PARTS}
        partLabel={SEASON_UI.partLabel}
        stage={ui.stage}
        controls={controls}
        why={SEASON_WHY}
        whyOf={WHY_OF}
        textCol={textCol}
        onGo={goTo}
        pick={pick}
        digits={digits}
      />
    </div>
  );
}

type Common = { simRef: SimRef; season: SeasonRef; pick: Pick; digits: Digits };

/* ── Labels over the canvas ────────────────────────────────────────── */

function SeasonLabels({ label, pick, lang }: { label: LabelFn; pick: Pick; lang: string }) {
  const C = SPHERE_COLORS;
  const rashi = lang === "ne" ? RASHI_NAMES_NE : RASHI_NAMES;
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
      {ROT_FIGURES.map((f) => label(`fig-${f.en}`, lang === "ne" ? f.ne : f.en, C.grid, { layer: "constellations" }))}
    </>
  );
}

/* ── Year: timeline, readouts and the overlay ──────────────────────── */

function YearTimeline({ simRef, pick, digits, onScrub }: Common & { onScrub: () => void }) {
  const t = usePoll(() => {
    const d = new Date(simRef.current.timeMs);
    const y = d.getUTCFullYear();
    return { y, day: Math.round((d.getTime() - Date.UTC(y, 0, 1)) / DAY) };
  }, (a, b) => a.y === b.y && a.day === b.day);
  const ev = useMemo(() => seasonEvents(t.y), [t.y]);
  const len = Date.UTC(t.y + 1, 0, 1) - Date.UTC(t.y, 0, 1);
  const to = (day: number) => {
    const s = simRef.current;
    const within = ((s.timeMs % DAY) + DAY) % DAY;
    s.timeMs = Date.UTC(t.y, 0, 1) + day * DAY + within;
    onScrub();
  };
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className={S.readLabel}>{pick(SEASON_UI.year)}</span>
        <span className={S.readValue}>{digits(t.y)}</span>
      </div>
      <input type="range" min={0} max={len / DAY - 1} step={1} value={t.day} onChange={(e) => to(Number(e.target.value))} aria-label={pick(SEASON_UI.year)} className={cn("mt-1", S.slider)} />
      <div className="relative h-4">
        {EVENT_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            title={pick(SEASON_EVENTS.find((e) => e.key === k)!.title)}
            onClick={() => to(Math.round((ev[k].getTime() - Date.UTC(t.y, 0, 1)) / DAY))}
            className={S.yearTick}
            style={{ left: `${((ev[k].getTime() - Date.UTC(t.y, 0, 1)) / len) * 100}%` }}
          />
        ))}
      </div>
    </div>
  );
}

function YearReadout({ simRef, season, pick, digits, geo = false }: Common & { geo?: boolean }) {
  const ne = useLanguage() === "ne";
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
    <div className={S.readGrid}>
      <Read label={pick(SEASON_UI.date)} value={digits(calDate(localParts(r.ms * 3600000, r.tz).date, ne))} />
      <Read label={pick(SEASON_UI.solarLon)} value={`${digits(fixed(r.lon, 1))}°`} />
      <Read label={pick(SEASON_UI.decl)} value={`${r.decl >= 0 ? "+" : "−"}${digits(fixed(Math.abs(r.decl), 2))}°`} />
      {geo ? null : <Read label={pick(SEASON_UI.distance)} value={`${digits(ne ? fixed((r.dist * AU_MILLION_KM) / 10, 2) : fixed(r.dist * AU_MILLION_KM, 1))} ${pick(SEASON_UI.millionKm)} · ${digits(fixed(r.dist, 4))} AU`} />}
      <Read label={`${pick(SEASON_UI.seasonIn)} · ${pick(SEASON_UI.northH)}`} value={seasonName("north")} />
      <Read label={`${pick(SEASON_UI.seasonIn)} · ${pick(SEASON_UI.southH)}`} value={seasonName("south")} />
      {geo ? null : <Read label={pick(SEASON_UI.towardSun)} value={toward ? pick(toward === "north" ? SEASON_UI.northH : SEASON_UI.southH) : pick(SEASON_UI.neither)} />}
    </div>
  );
}

function Hud({ simRef, season, pick, digits }: Common) {
  const ne = useLanguage() === "ne";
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
      <div className={S.hud}>
        <div className={S.hudTitle}>{pick(status)}</div>
        <div className={S.hudRow}>
          <HudCell label={pick(SEASON_UI.localTime)} value={digits(`${ne ? calDate(h.local.date, true).slice(5) : h.local.date.slice(5)} ${h.local.time}`)} />
          <HudCell label={pick(SEASON_UI.sunAlt)} value={`${digits(fixed(h.alt, 1))}°`} />
        </div>
      </div>
    );
  }
  return (
    <div className={S.hud}>
      <div className={S.hudTitle}>{digits(calDate(h.local.date, ne))}</div>
      <div className={S.hudRow}>
        <HudCell label={pick(SEASON_UI.hudLon)} value={`${digits(fixed(h.lon, 1))}°`} />
        <HudCell label={pick(SEASON_UI.hudDecl)} value={`${h.decl >= 0 ? "+" : "−"}${digits(fixed(Math.abs(h.decl), 1))}°`} />
      </div>
    </div>
  );
}

function HudCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className={S.hudLabel}>{label}</div>
      <div className={S.hudValue}>{value}</div>
    </div>
  );
}

/* ── Lesson 2: the tilt experiment and where the sunlight goes ─────── */

function TiltExperiment({ tilt, onTilt, pick }: { tilt: number; onTilt: (t: number) => void; pick: Pick }) {
  const off = tilt === 0;
  return (
    <div className={S.compareCard}>
      <div className={S.cardTitle}>{pick(SEASON_UI.experiment)}</div>
      <ol className={S.steps}>
        {SEASON_UI.experimentSteps.map((st, i) => (
          <li key={i}>{pick(st)}</li>
        ))}
      </ol>
      <button type="button" className={cn(S.chip, S.chipOn, "mt-3")} onClick={() => onTilt(off ? TRUE_TILT : 0)}>
        {pick(off ? SEASON_UI.restoreTilt : SEASON_UI.removeTilt)} · {pick(off ? SEASON_UI.tiltOff : SEASON_UI.tiltOn)}
      </button>
      {off ? <p className="mt-2 text-xs leading-relaxed text-[var(--tm-ink)]">{pick(SEASON_UI.noTiltResult)}</p> : null}
    </div>
  );
}

const INSOL_LATS = Array.from({ length: 37 }, (_, i) => -90 + i * 5);
const TABLE_LATS = [60, 30, 0, -30, -60];

function Insolation({ simRef, season, pick, digits }: Common) {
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
    <div>
      <div className={S.readLabel}>
        {pick(SEASON_UI.insolation)} · {pick(SEASON_UI.insolationUnit)}
      </div>
      <svg viewBox={`-4 -4 ${W + 8} ${H + 22}`} className="mt-1 w-full max-w-md" role="img" aria-label={pick(SEASON_UI.insolation)}>
        <line x1={0} y1={H} x2={W} y2={H} stroke="currentColor" strokeOpacity={0.25} />
        <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke="currentColor" strokeOpacity={0.15} strokeDasharray="3 3" />
        <polyline points={pts} fill="none" stroke={SPHERE_COLORS.ecliptic} strokeWidth={2.5} strokeLinejoin="round" />
        {[-90, -60, -30, 0, 30, 60, 90].map((lat) => (
          <text key={lat} x={((lat + 90) / 180) * W} y={H + 14} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.6}>
            {digits(lat)}°
          </text>
        ))}
      </svg>
      <table className={cn(S.table, "mt-2")}>
        <thead>
          <tr>
            <th>{pick(SEASON_UI.latShort)}</th>
            <th>{pick(SEASON_UI.noonAltShort)}</th>
            <th>{pick(SEASON_UI.dayShort)}</th>
            <th>W/m²</th>
          </tr>
        </thead>
        <tbody className="font-num tabular-nums">
          {TABLE_LATS.map((lat) => (
            <tr key={lat}>
              <td>{digits(lat)}°</td>
              <td>{digits(fixed(noonAltitude(lat, r.decl), 1))}°</td>
              <td>{digits(hm(dayLengthHours(lat, r.decl), pick))}</td>
              <td>{digits(Math.round(dailyInsolation(lat, r.decl, r.dist)))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── Lesson 3: the four events ─────────────────────────────────────── */

function EventPicker({ simRef, pick, digits, tzMin, onSeek }: Common & { tzMin: number; onSeek: (ms: number) => void }) {
  const ne = useLanguage() === "ne";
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
    <div>
      <div className="grid grid-cols-2 gap-2">
        {SEASON_EVENTS.map((e) => {
          const p = localParts(ev[e.key].getTime(), tzMin);
          const d = calDate(p.date, ne);
          return (
            <button key={e.key} type="button" aria-pressed={chosen === e.key} onClick={() => go(e.key)} className={cn(S.compareCard, "text-left", chosen === e.key && S.motionOn)}>
              <span className="block text-sm font-semibold text-[var(--tm-ink)]">{pick(e.title)}</span>
              <span className={S.motionMeta}>{digits(`${d} ${p.time}`)}</span>
            </button>
          );
        })}
      </div>
      <ul className={cn(S.lookList, "mt-3")}>
        {info.points.map((pt, i) => (
          <li key={i}>• {pick(pt)}</li>
        ))}
      </ul>
    </div>
  );
}

/* ── Lesson 4: day and night ───────────────────────────────────────── */

function DayLength({ simRef, pick, digits, ui, set }: Common & { ui: SphereUi; set: (p: Partial<SphereUi>) => void }) {
  const day = usePoll(() => localParts(simRef.current.timeMs, simRef.current.tzMin).date);
  const t = useMemo(() => sunTimes(new Date(Date.parse(`${day}T12:00:00Z`) - ui.tzMin * 60000), ui.lat, ui.lon, ui.tzMin), [day, ui.lat, ui.lon, ui.tzMin]);
  const ne = useLanguage() === "ne";
  const mids = useMemo(() => monthMids(day, ne), [day, ne]);
  const months = useMemo(() => dayLengthsOn(mids.dates, ui.lat), [mids, ui.lat]);
  const place = SEASON_PLACES.find((p) => Math.abs(p.lat - ui.lat) < 1e-6 && Math.abs(p.lon - ui.lon) < 1e-6);
  const clock = (d: Date | null) => (d ? digits(localParts(d.getTime(), ui.tzMin).time) : "—");
  return (
    <div className="space-y-4">
      <div className={S.chips}>
        {SEASON_PLACES.map((p) => (
          <button key={p.key} type="button" aria-pressed={place?.key === p.key} onClick={() => set({ lat: p.lat, lon: p.lon, tzMin: p.tzMin })} className={cn(S.chip, place?.key === p.key ? S.chipOn : S.chipOff)}>
            {pick(p.label)}
          </button>
        ))}
      </div>
      <label className={S.field}>
        {pick(SEASON_UI.latitude)} · {digits(fixed(ui.lat, 1))}°
        <input type="range" min={-89} max={89} step={0.5} value={ui.lat} onChange={(e) => set({ lat: Number(e.target.value) })} className={S.slider} />
      </label>
      <DatePick simRef={simRef} tzMin={ui.tzMin} pick={pick} onChange={() => {}} onSet={() => set({ playing: true })} />
      {t.polar ? <p className="text-sm font-semibold text-[var(--tm-amber)]">{pick(t.polar === "midnightSun" ? SEASON_UI.midnightSun : SEASON_UI.polarNight)}</p> : null}
      <div className={S.readGrid}>
        <Read label={pick(SEASON_UI.sunrise)} value={clock(t.sunrise)} />
        <Read label={pick(SEASON_UI.solarNoon)} value={clock(t.noon)} />
        <Read label={pick(SEASON_UI.sunset)} value={clock(t.sunset)} />
        <Read label={pick(SEASON_UI.dayLength)} value={digits(hm(t.dayHours, pick))} />
        <Read label={pick(SEASON_UI.nightLength)} value={digits(hm(t.nightHours, pick))} />
        <Read label={pick(SEASON_UI.noonAlt)} value={`${digits(fixed(t.noonAlt, 1))}°`} />
      </div>
      <p className={S.readLabel}>{pick(SEASON_UI.refractionNote)}</p>
      <div>
        <div className={S.readLabel}>{pick(SEASON_UI.yearCurve)}</div>
        <svg viewBox="0 0 300 110" className="mt-1 w-full max-w-md" role="img" aria-label={pick(SEASON_UI.yearCurve)}>
          <line x1={0} y1={50} x2={300} y2={50} stroke="currentColor" strokeOpacity={0.2} strokeDasharray="3 3" />
          {months.map((h, i) => (
            <g key={i}>
              <rect x={i * 25 + 4} y={100 - (h / 24) * 100} width={17} height={(h / 24) * 100} rx={3} fill={SPHERE_COLORS.ecliptic} fillOpacity={mids.current === i ? 1 : 0.45} />
            </g>
          ))}
        </svg>
        <div className={S.monthAxis}>
          {months.map((_, i) => (
            <span key={i} className={cn(S.monthCell, ne && S.monthCellNe)}>
              {ne ? BS_MONTHS_NE[i] : digits(i + 1)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Lesson 6: the 360° dial and the tropical year ─────────────────── */

function LongitudeDial({ simRef, pick, digits }: Common) {
  const ne = useLanguage() === "ne";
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
    <div className="space-y-4">
      <svg viewBox="0 0 220 220" className={S.dial} role="img" aria-label={pick(SEASON_UI.solarLon)}>
        <circle cx={C} cy={C} r={88} fill="none" stroke="currentColor" strokeOpacity={0.2} strokeWidth={14} />
        <path d={arc(270, 90, 88)} fill="none" stroke={SPHERE_COLORS.ecliptic} strokeOpacity={0.55} strokeWidth={14} />
        <path d={arc(90, 270, 88)} fill="none" stroke={SPHERE_COLORS.celestialEquator} strokeOpacity={0.45} strokeWidth={14} />
        {Array.from({ length: 12 }, (_, k) => {
          const [x0, y0] = at(k * 30, 95);
          const [x1, y1] = at(k * 30, 81);
          const [u0, v0] = at(k * 30 + r.ayan, 70);
          const [u1, v1] = at(k * 30 + r.ayan, 60);
          return (
            <g key={k}>
              <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="currentColor" strokeOpacity={0.7} />
              <line x1={u0} y1={v0} x2={u1} y2={v1} stroke={SPHERE_COLORS.marker} strokeOpacity={0.9} />
            </g>
          );
        })}
        <circle cx={C} cy={C} r={65} fill="none" stroke={SPHERE_COLORS.marker} strokeOpacity={0.35} />
        {[0, 90, 180, 270].map((l) => {
          const [x, y] = at(l, 104);
          return (
            <text key={l} x={x} y={y + 3} textAnchor="middle" fontSize={9} fill="currentColor">
              {digits(l)}°
            </text>
          );
        })}
        <line x1={C} y1={C} x2={sx} y2={sy} stroke={SPHERE_COLORS.sun} strokeWidth={1.5} />
        <circle cx={sx} cy={sy} r={7} fill={SPHERE_COLORS.sun} />
        <text x={C} y={C - 4} textAnchor="middle" fontSize={18} fontWeight={700} fill="currentColor">
          {digits(fixed(r.lon, 1))}°
        </text>
        <text x={C} y={C + 12} textAnchor="middle" fontSize={8} fill="currentColor" fillOpacity={0.7}>
          {pick(SEASON_UI.uttarayana)} {digits(270)}°→{digits(90)}° · {pick(SEASON_UI.dakshinayana)} {digits(90)}°→{digits(270)}°
        </text>
      </svg>
      <div className="flex flex-wrap gap-3">
        <span className={S.legend}>
          <span className="inline-block size-2 rounded-full" style={{ background: SPHERE_COLORS.ecliptic }} /> {pick(SEASON_UI.uttarayana)}
        </span>
        <span className={S.legend}>
          <span className="inline-block size-2 rounded-full" style={{ background: SPHERE_COLORS.celestialEquator }} /> {pick(SEASON_UI.dakshinayana)}
        </span>
        <span className={S.legend}>
          <span className="inline-block size-2 rounded-full" style={{ background: SPHERE_COLORS.marker }} /> {pick(SPHERE_UI.sidereal)}
        </span>
      </div>
      <div className={S.readGrid}>
        <Read label={pick(SEASON_UI.solarLon)} value={`${digits(fixed(r.lon, 2))}°`} />
        <Read label={pick(SEASON_UI.siderealLon)} value={`${digits(fixed(wrap360(r.lon - r.ayan), 2))}°`} />
        <Read label={pick(SEASON_UI.ayanamsha)} value={`${digits(fixed(r.ayan, 2))}°`} />
        <Read label={pick(SEASON_UI.tropicalYear)} value={`${digits(fixed(years.len, 4))} ${pick(SEASON_UI.days)}`} />
        <Read label={pick(SEASON_UI.meanTropicalYear)} value={`${digits(TROPICAL_YEAR_DAYS)} ${pick(SEASON_UI.days)}`} />
        <Read label={pick(SEASON_UI.siderealYear)} value={`${digits("365.2564")} ${pick(SEASON_UI.days)}`} />
      </div>
      <table className={S.table}>
        <thead>
          <tr>
            <th />
            <th>{pick(SEASON_UI.uttarayana)}</th>
            <th>{pick(SEASON_UI.dakshinayana)}</th>
          </tr>
        </thead>
        <tbody className="font-num tabular-nums">
          <tr>
            <td className="text-xs">{pick(SEASON_UI.solsticeTurn)}</td>
            <td>{date(years.dec)}</td>
            <td>{date(years.jun)}</td>
          </tr>
          <tr>
            <td className="text-xs">{pick(SEASON_UI.sankrantiTurn)}</td>
            <td>{date(years.makara)}</td>
            <td>{date(years.karka)}</td>
          </tr>
        </tbody>
      </table>
      <p className={S.readLabel}>{pick(SEASON_UI.precession)}</p>
    </div>
  );
}

/* ── Lesson 7: the Sun through the zodiac ──────────────────────────── */

function ZodiacJourney({ simRef, pick, digits, tzMin, onSet }: Common & { tzMin: number; onSet: () => void }) {
  const lang = useLanguage();
  const rashi = lang === "ne" ? RASHI_NAMES_NE : RASHI_NAMES;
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
    <div className="space-y-4">
      <label className={S.field}>
        {pick(SEASON_UI.longitudeSlider)} · {digits(Math.round(r.lon) % 360)}°
        <input type="range" min={0} max={359} step={1} value={Math.round(r.lon) % 360} onChange={(e) => setLon(Number(e.target.value))} className={S.slider} />
      </label>
      <div className={S.readGrid}>
        <Read label={pick(SEASON_UI.reachesOn)} value={digits(calDate(localParts(r.hour * 3600000, tzMin).date, lang === "ne"))} />
        <Read label={pick(SEASON_UI.solarLon)} value={`${digits(fixed(r.lon, 1))}°`} />
        <Read label={pick(SEASON_UI.tropicalSign)} value={`${SIGN_GLYPHS[trop.sign]} ${rashi[trop.sign]} ${digits(Math.floor(trop.deg))}°`} />
        <Read label={pick(SEASON_UI.siderealSign)} value={`${SIGN_GLYPHS[sid.sign]} ${rashi[sid.sign]} ${digits(Math.floor(sid.deg))}°`} />
        <Read label={pick(SEASON_UI.constellation)} value={consName ? pick(consName) : "—"} />
        <Read label={pick(SEASON_UI.ayanamsha)} value={`${digits(fixed(r.ayan, 2))}°`} />
      </div>
    </div>
  );
}
