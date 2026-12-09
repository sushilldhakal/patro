/**
 * /learn/sky-rotation: seven lessons in two parts beside the shared 3D
 * celestial sphere. Part one is the sky's daily turn (15° an hour, the
 * sidereal day, circumpolar stars); part two grows the same sphere into the
 * ecliptic, the zodiac belt and the Sun, Moon and planets. One sphere sim and
 * one page state drive everything; the scene reads them every frame and the
 * readouts poll them, so a playing sky never re-renders the page.
 */
import { lazy, memo, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowDown } from "lucide-react";
import type * as THREE from "three";
import { useLanguage } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import { tmChapterNav, tmChapterNavLabel, tmChapterTitle } from "@vedic-patro/design-tokens/classes/learn-classes";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import { SPHERE_STARS, SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { BODY_NAMES, CONSTELLATION_NAMES, ROT_INTRO, ROT_PARTS, ROT_SECTIONS, ROT_UI, ROT_WHY, type RotStage } from "@vedic-patro/domain/learn/sky-rotation-copy";
import { formatDms, obliquityAt, signOf, wrap360 } from "@vedic-patro/domain/learn/celestial-sphere";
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
import { ayanamshaAt } from "@vedic-patro/domain/learn/celestial-sphere";
import { RASHI_NAMES, RASHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { useLocaleDigits } from "@/i18n/digits";
import { importWithRetry } from "@/lib/lazy-route";
import { ArticleBody } from "@/lib/learn/article-render";
import { Checkpoint, LayerChips, Read, type Digits, type Pick } from "../celestial-sphere/CelestialSphereBody";
import { HOME, SPHERE_COLORS, newSphereSim, type LabelRegistry, type SphereFrame, type SphereLayerKey, type SphereSim } from "../celestial-sphere/sphere-sim";
import { localParts, uiOf, usePoll, type SphereUi } from "../celestial-sphere/use-sphere";
import type { LabelFn } from "../celestial-sphere/SphereViewport";
import { RotParts } from "./RotParts";
import { CLASS_COLOR, ROT_BOOK, ROT_FIGURES, ROT_STAGE_SPEED, ROT_STAGE_VIEW, bodyColor, newRotState, type RotState } from "./rot-sim";

const Viewport = lazy(() => importWithRetry(() => import("../celestial-sphere/SphereViewport")));

const noopSubscribe = () => () => {};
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

const Prose = memo(function Prose({ slug }: { slug: string }) {
  const data = DATA_ARTICLES[slug];
  return data ? <ArticleBody article={data} hideSeeAlso /> : null;
});

const hm = (ms: number) => {
  const m = Math.round(Math.abs(ms) / 60000);
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};

export function SkyRotationBody({ page }: { page: MergedPage }) {
  const lang = useLanguage();
  const pick: Pick = (v) => (lang === "ne" ? v.ne : v.en);
  const digits = useLocaleDigits();
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true, []);
  const [initial] = useState(() => {
    const s = newSphereSim(reducedMotion, ROT_BOOK);
    return Object.assign(s, { speed: ROT_STAGE_SPEED[1], view: ROT_STAGE_VIEW[1], zodiac: "tropical" as const });
  });
  const simRef = useRef(initial);
  const [initialRot] = useState(() => newRotState(initial.timeMs));
  const rot = useRef<RotState>(initialRot);
  const frame = useRef<SphereFrame>({ gmst: 0, lst: 0, eps: 23.44, sunLon: 0, ayanamsha: 24, asc: null });
  const registry = useMemo<LabelRegistry>(() => new Map(), []);
  const [ui, setUi] = useState<SphereUi>(() => uiOf(initial));
  const set = (patch: Partial<SphereUi>) => {
    Object.assign(simRef.current, patch);
    setUi(uiOf(simRef.current));
  };
  /** Page state the controls show (the scene reads the ref; this mirrors it for React). */
  const [rs, setRs] = useState(() => ({ ...initialRot }));
  const setRot = (patch: Partial<RotState>) => {
    Object.assign(rot.current, patch);
    setRs({ ...rot.current });
  };
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const titles = ROT_SECTIONS.map((s) => s.title);

  /** The clock before the zodiac lesson's fast year walk, put back when the reader leaves it. */
  const beforeYearWalk = useRef<number | null>(null);
  const enterStage = (stage: RotStage) => {
    const s = simRef.current;
    if (s.stage === stage) return;
    if (stage === 5) beforeYearWalk.current = s.timeMs;
    else if (s.stage === 5 && beforeYearWalk.current !== null) {
      simRef.current.timeMs = beforeYearWalk.current;
      beforeYearWalk.current = null;
    }
    let book = ROT_BOOK;
    if (stage === 2 || stage === 3) {
      rot.current.demoStartMs = simRef.current.timeMs;
      // A star below the horizon makes a poor demo: take the highest one that is not the pole star.
      const alt = (k: string) => {
        const st = SPHERE_STARS.find((x) => x.key === k)!;
        return altAzAt(new Date(s.timeMs), st.ra, st.dec, s.lat, s.lon).alt;
      };
      if (alt(rot.current.starKey) < 15) rot.current.starKey = SPHERE_STARS.filter((x) => x.key !== "polaris").reduce((a, b) => (alt(b.key) > alt(a.key) ? b : a)).key;
      book = aimBook(s, rot.current.starKey, stage);
    }
    if (stage === 7) Object.assign(rot.current, { motion: "daily", trailDays: null, trailVersion: rot.current.trailVersion + 1 });
    Object.assign(simRef.current, { book, stage, speed: ROT_STAGE_SPEED[stage], playing: !s.reducedMotion, view: ROT_STAGE_VIEW[stage], cameraToken: s.cameraToken + 1 });
    setUi(uiOf(simRef.current));
    setRs({ ...rot.current });
  };

  /* The lesson being read is the last one whose top has passed the reading line. */
  const textCol = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const line = window.innerHeight * (window.innerWidth >= 1024 ? 0.4 : 0.68);
      let stage: RotStage = 1;
      for (const sec of ROT_SECTIONS) {
        const el = document.getElementById(sec.slug);
        if (el && el.getBoundingClientRect().top < line) stage = sec.stage;
      }
      enterStage(stage);
      const box = textCol.current?.getBoundingClientRect();
      if (box && bar.current) {
        const done = Math.min(1, Math.max(0, (line - box.top) / Math.max(1, box.height)));
        bar.current.style.width = `${(done * 100).toFixed(1)}%`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const goTo = (i: number) => document.getElementById(ROT_SECTIONS[i]?.slug ?? "")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  const reset = () => {
    const s = simRef.current;
    const now = Date.now();
    const stage = s.stage as RotStage;
    Object.assign(simRef.current, { book: ROT_BOOK, timeMs: now, ...HOME, speed: ROT_STAGE_SPEED[stage], playing: !s.reducedMotion, view: ROT_STAGE_VIEW[stage], cameraToken: s.cameraToken + 1 });
    rot.current = { ...newRotState(now), trailVersion: rot.current.trailVersion + 1 };
    setUi(uiOf(simRef.current));
    setRs({ ...rot.current });
  };

  const chips = (keys: SphereLayerKey[]) => <LayerChips keys={keys} ui={ui} set={set} pick={pick} />;

  /** A new demo star: measure from now, and turn the camera to face it. */
  const pickStar = (k: string) => {
    const s = simRef.current;
    setRot({ starKey: k, demoStartMs: s.timeMs });
    Object.assign(simRef.current, { book: aimBook(s, k, s.stage), cameraToken: s.cameraToken + 1 });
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
    // Stand off to one side of the loop (dropped along screen-up, so the loop shows above the Earth, clear of the toolbar) so it does not sit over the Earth.
    const d = [x, z, -y];
    const up = [-d[1]! * d[0]!, 1 - d[1]! * d[1]!, -d[1]! * d[2]!];
    const n = Math.hypot(...up) || 1;
    const pose = d.map((c, i) => c * 10 - (up[i]! / n) * 3.5) as [number, number, number];
    const bodies = Object.fromEntries(SKY_BODIES.map((b) => [b, b === k || b === "sun"])) as Record<SkyBody, boolean>;
    setRot({ motion: "stars", trailDays: days, trailCenterMs: mid.getTime(), trailVersion: rot.current.trailVersion + 1, bodies });
    const s = simRef.current;
    Object.assign(simRef.current, {
      book: { ...ROT_BOOK, poses: { ...ROT_BOOK.poses, 7: pose } },
      timeMs: mid.getTime() - days * 0.85 * 86400000,
      view: "stars",
      speed: k === "mercury" || k === "venus" ? 172800 : 432000,
      playing: true,
      cameraToken: s.cameraToken + 1,
    });
    setUi(uiOf(simRef.current));
  };

  const setMotion = (m: RotState["motion"]) => {
    const s = simRef.current;
    setRot({ motion: m, trailDays: null, trailVersion: rot.current.trailVersion + 1 });
    Object.assign(simRef.current, { book: ROT_BOOK, view: m === "daily" ? "ground" : "stars", speed: m === "daily" ? 1800 : 172800, playing: true, cameraToken: s.cameraToken + 1 });
    setUi(uiOf(simRef.current));
  };

  const controls: Record<RotStage, ReactNode> = {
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
        <BodyReadout simRef={simRef} rot={rot} pick={pick} digits={digits} lang={lang} />
      </>
    ),
    7: (
      <>
        <MotionCompare motion={rs.motion} onPick={setMotion} pick={pick} />
        <BodyChips rs={rs} setRot={setRot} pick={pick} selectOnly />
        <button type="button" className={cn(S.chip, S.chipOn)} onClick={showRetro} disabled={rs.selected === "sun" || rs.selected === "moon"}>
          {pick(ROT_UI.retroDemo)} · {pick(BODY_NAMES[rs.selected])}
        </button>
        {rs.selected === "sun" || rs.selected === "moon" ? <p className={S.readLabel}>{pick(ROT_UI.retroNone)}</p> : null}
        <BodyReadout simRef={simRef} rot={rot} pick={pick} digits={digits} lang={lang} />
      </>
    ),
  };

  const scene = (glow: THREE.Texture) => <RotParts sim={simRef} rot={rot} frame={frame} registry={registry} glow={glow} />;
  const labels = (label: LabelFn) => <RotLabels label={label} simRef={simRef} rot={rot} pick={pick} digits={digits} lang={lang} />;
  const hud = ui.stage === 2 || ui.stage === 3 ? <Hud simRef={simRef} rot={rot} pick={pick} digits={digits} /> : null;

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
            />
          </Suspense>
        ) : (
          <div className={S.placeholder}>…</div>
        )}
      </div>

      <div ref={textCol} className={S.textCol}>
        <p className={S.intro}>{pick(ROT_INTRO)}</p>
        <nav className={tmChapterNav} aria-label={pick(SPHERE_UI.progress)}>
          <span className={tmChapterNavLabel}>{pick(SPHERE_UI.progress)}</span>
          <ol>
            {ROT_SECTIONS.map((sec, i) => (
              <li key={sec.slug}>
                <a href={`#${sec.slug}`} aria-current={ui.stage === sec.stage ? "step" : undefined}>
                  <span>{digits(i + 1)}</span>
                  {pick(sec.title)}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {ROT_SECTIONS.map((sec, i) => {
          const firstOfPart = ROT_SECTIONS.findIndex((x) => x.part === sec.part) === i;
          const partIdx = ROT_PARTS.findIndex((p) => p.part === sec.part);
          const partTitle = page.parts.find((p) => p.slug === sec.part)?.title ?? ROT_PARTS[partIdx]!.title;
          return (
            <section key={sec.slug} id={sec.slug} className={S.section}>
              {firstOfPart ? (
                <p className={S.partLabel}>
                  {pick(ROT_UI.partLabel)} {digits(partIdx + 1)} · {pick(partTitle)}
                </p>
              ) : null}
              <h2 className={tmChapterTitle}>
                <span className={S.number}>{digits(String(i + 1).padStart(2, "0"))}</span>
                {pick(sec.title)}
              </h2>
              <div className={S.lead}>
                {sec.lead.map((p, k) => (
                  <p key={k}>{pick(p)}</p>
                ))}
              </div>
              <div className={S.card}>
                <div className={S.cardTitle}>{pick(SPHERE_UI.inScene)}</div>
                <ul className={S.lookList}>
                  {sec.look.map((l, k) => (
                    <li key={k}>• {pick(l)}</li>
                  ))}
                </ul>
                <div className="mt-4 space-y-4">{controls[sec.stage]}</div>
              </div>
              <p className={S.note}>{pick(sec.note)}</p>
              {WHY_OF[sec.stage].length ? (
                <div className={S.whyGrid}>
                  {WHY_OF[sec.stage].map((k) => (
                    <div key={k} className={S.whyCard}>
                      <h4>{pick(ROT_WHY[k]!.title)}</h4>
                      <p>{pick(ROT_WHY[k]!.body)}</p>
                    </div>
                  ))}
                </div>
              ) : null}
              <Checkpoint check={sec.check} pick={pick} />
              {firstOfPart ? (
                <details className={S.details}>
                  <summary>{pick(SPHERE_UI.readMore)}</summary>
                  <div className="mt-3">
                    <Prose slug={sec.part} />
                  </div>
                </details>
              ) : null}
              {i < ROT_SECTIONS.length - 1 ? (
                <button type="button" className={S.nextBtn} onClick={() => goTo(i + 1)}>
                  <ArrowDown className="size-4" /> {pick(SPHERE_UI.next)}: {pick(ROT_SECTIONS[i + 1]!.title)}
                </button>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The book with the camera of `stage` looking down the celestial pole on the
 * demo star's side, in the ground view's coordinates (east +x, zenith +y,
 * north −z): every daily circle is then a true circle round the pole, so the
 * star's arc reads as the angle it is.
 */
function aimBook(s: SphereSim, starKey: string, stage: number) {
  const st = SPHERE_STARS.find((x) => x.key === starKey) ?? SPHERE_STARS[0]!;
  const sign = st.dec < -5 ? -1 : 1;
  const phi = s.lat * (Math.PI / 180);
  const pose: [number, number, number] = [1.5, sign * Math.sin(phi) * 14.5 + 1, -sign * Math.cos(phi) * 14.5];
  return { ...ROT_BOOK, poses: { ...ROT_BOOK.poses, [stage]: pose } };
}

type SimRef = { current: SphereSim };
type RotRef = { current: RotState };

/* ── Labels over the canvas ────────────────────────────────────────── */

function RotLabels({ label, simRef, rot, pick, digits, lang }: { label: LabelFn; simRef: SimRef; rot: RotRef; pick: Pick; digits: Digits; lang: string }) {
  const turn = usePoll(() => Math.round(skyTurnDeg(rot.current.demoStartMs, simRef.current.timeMs) * 100) / 100);
  const lat = usePoll(() => simRef.current.lat);
  const starKey = usePoll(() => rot.current.starKey);
  const star = SPHERE_STARS.find((s) => s.key === starKey) ?? SPHERE_STARS[0]!;
  const rashi = lang === "ne" ? RASHI_NAMES_NE : RASHI_NAMES;
  const C = SPHERE_COLORS;
  const limit = lat >= 0 ? 90 - lat : -(90 + lat);
  return (
    <>
      {ROT_FIGURES.map((f) => label(`fig-${f.en}`, lang === "ne" ? f.ne : f.en, C.grid, { layer: "constellations" }))}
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
function Hud({ simRef, rot, pick, digits }: { simRef: SimRef; rot: RotRef; pick: Pick; digits: Digits }) {
  const snap = usePoll(
    () => {
      const ms = simRef.current.timeMs - rot.current.demoStartMs;
      return { ms: Math.round(ms / 60000) * 60000, turn: Math.round(skyTurnDeg(0, ms) * 100) / 100 };
    },
    (a, b) => a.ms === b.ms && a.turn === b.turn,
  );
  return (
    <div className={S.hud} aria-live="off">
      <div className={S.hudTitle}>{pick(ROT_UI.bigRate)}</div>
      <div className={S.hudFormula}>{pick(ROT_UI.formula)}</div>
      <div className={S.hudRow}>
        <div>
          <div className={S.hudLabel}>{pick(ROT_UI.elapsed)}</div>
          <div className={S.hudValue}>{digits(hm(snap.ms))}</div>
        </div>
        <div>
          <div className={S.hudLabel}>{pick(ROT_UI.turned)}</div>
          <div className={S.hudValue}>{digits(snap.turn.toFixed(2))}°</div>
        </div>
      </div>
    </div>
  );
}

/* ── Lesson controls ───────────────────────────────────────────────── */

function Toggle<T extends string>({ value, options, onPick, pick }: { value: T; options: { v: T; label: Bi }[]; onPick: (v: T) => void; pick: Pick }) {
  return (
    <div className={S.chips}>
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onPick(o.v)} className={cn(S.chip, value === o.v ? S.chipOn : S.chipOff)}>
          {pick(o.label)}
        </button>
      ))}
    </div>
  );
}

function StarChips({ value, onPick, pick }: { value: string; onPick: (k: string) => void; pick: Pick }) {
  return (
    <div>
      <div className={S.readLabel}>{pick(ROT_UI.pickStar)}</div>
      <div className={cn(S.chips, "mt-1.5")}>
        {SPHERE_STARS.map((st) => (
          <button key={st.key} type="button" aria-pressed={value === st.key} className={cn(S.chip, value === st.key ? S.chipOn : S.chipOff)} onClick={() => onPick(st.key)}>
            {pick(st.name)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Timeline({ simRef, rot, pick, digits, onScrub }: { simRef: SimRef; rot: RotRef; pick: Pick; digits: Digits; onScrub: () => void }) {
  const hours = usePoll(() => Math.round(((simRef.current.timeMs - rot.current.demoStartMs) / 3600000) * 20) / 20);
  const to = (h: number) => {
    simRef.current.timeMs = rot.current.demoStartMs + h * 3600000;
    onScrub();
  };
  return (
    <div className="space-y-3">
      <label className={S.field}>
        {pick(ROT_UI.timeline)}: {digits(hours.toFixed(2))} h → {digits((hours * SIDEREAL_RATE_DEG_PER_HOUR).toFixed(2))}°
        <input type="range" min={0} max={24} step={0.05} value={Math.min(24, Math.max(0, hours))} onChange={(e) => to(Number(e.target.value))} className="w-full accent-[var(--tm-teal)]" />
      </label>
      <div className={S.chips}>
        {PRESETS.map((h) => (
          <button key={h} type="button" onClick={() => to(h)} className={cn(S.chip, Math.abs(hours - h) < 0.03 ? S.chipOn : S.chipOff)}>
            {digits(h)}h · {digits(h === 24 ? (h * SIDEREAL_RATE_DEG_PER_HOUR).toFixed(2) : String(h * 15))}°
          </button>
        ))}
      </div>
      <div className={S.readGrid}>
        <Read label={pick(ROT_UI.perHour)} value={digits("15°")} />
        <Read label={pick(ROT_UI.starRate)} value={digits(`${SIDEREAL_RATE_DEG_PER_HOUR.toFixed(3)}°/h`)} />
      </div>
    </div>
  );
}

function DayCompare({ pick, digits, onStep, onRestart }: { pick: Pick; digits: Digits; onStep: (ms: number) => void; onRestart: () => void }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className={S.compareCard}>
          <div className={S.readLabel}>{pick(ROT_UI.solarDay)}</div>
          <div className={S.bigValue}>{pick(ROT_UI.solarDayValue)}</div>
          <button type="button" className={cn(S.chip, S.chipOff, "mt-2")} onClick={() => onStep(86400000)}>
            {pick(ROT_UI.stepSolar)}
          </button>
        </div>
        <div className={S.compareCard}>
          <div className={S.readLabel}>{pick(ROT_UI.siderealDay)}</div>
          <div className={S.bigValue}>{pick(ROT_UI.siderealDayValue)}</div>
          <button type="button" className={cn(S.chip, S.chipOff, "mt-2")} onClick={() => onStep(86164091)}>
            {pick(ROT_UI.stepSidereal)}
          </button>
        </div>
      </div>
      <p className={S.readLabel}>
        {pick(ROT_UI.stepHint)} {digits("360° ÷ 23h 56m 04s = 15.041°/h")}
      </p>
      <button type="button" className={cn(S.chip, S.chipOff)} onClick={onRestart}>
        {pick(ROT_UI.restart)}
      </button>
    </div>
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
    <table className={S.table}>
      <thead>
        <tr>
          <th>{pick(ROT_UI.day)}</th>
          <th>{pick(ROT_UI.transitTable)}</th>
          <th />
        </tr>
      </thead>
      <tbody className="font-num tabular-nums text-[var(--tm-ink)]">
        {rows.map((r) => (
          <tr key={r.date}>
            <td className="text-[var(--tm-ink-dim)]">{digits(r.date)}</td>
            <td>{digits(r.time)}</td>
            <td className="text-[var(--tm-ink-dim)]">{r.gain === null ? "" : `${digits(`${Math.floor(r.gain / 60000)}m ${String(Math.round((r.gain % 60000) / 1000)).padStart(2, "0")}s`)} ${pick(ROT_UI.earlier)}`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Circumpolar({ ui, set, pick, digits }: { ui: SphereUi; set: (p: Partial<SphereUi>) => void; pick: Pick; digits: Digits }) {
  const lat = ui.lat;
  const limit = lat >= 0 ? 90 - lat : -(90 + lat);
  return (
    <div className="space-y-3">
      <label className={S.field}>
        {pick(ROT_UI.latitude)}: {digits(formatDms(lat))}
        <input type="range" min={-89.9} max={89.9} step={0.1} value={lat} onChange={(e) => set({ lat: Number(e.target.value) })} className="w-full accent-[var(--tm-teal)]" />
      </label>
      <div className={S.chips}>
        {LAT_PRESETS.map((p) => (
          <button key={p.lat} type="button" onClick={() => set({ lat: p.lat })} className={cn(S.chip, Math.abs(lat - p.lat) < 0.05 ? S.chipOn : S.chipOff)}>
            {pick(p.label)}
          </button>
        ))}
      </div>
      <div className={S.readGrid}>
        <Read label={pick(ROT_UI.poleAlt)} value={digits(`${Math.abs(lat).toFixed(1)}° (${lat >= 0 ? "N" : "S"})`)} />
        <Read label={pick(ROT_UI.limit)} value={digits(`${limit >= 0 ? ">" : "<"} ${limit.toFixed(1)}°`)} />
      </div>
      <div className={S.chips}>
        {(["circumpolar", "risesSets", "neverRises"] as const).map((c) => (
          <span key={c} className={S.legend}>
            <span className="size-2.5 rounded-full" style={{ background: CLASS_COLOR[c] }} />
            {pick(ROT_UI[c])}
          </span>
        ))}
      </div>
      <table className={S.table}>
        <thead>
          <tr>
            <th>{pick(ROT_UI.classTable)}</th>
            <th>{pick(ROT_UI.hoursUp)}</th>
            <th>{pick(ROT_UI.maxAlt)}</th>
          </tr>
        </thead>
        <tbody className="font-num tabular-nums text-[var(--tm-ink)]">
          {SPHERE_STARS.map((st) => {
            const c = starClass(st.dec, lat);
            return (
              <tr key={st.key}>
                <td>
                  <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: CLASS_COLOR[c] }} />
                  {pick(st.name)}
                </td>
                <td>{digits(`${hoursAbove(st.dec, lat).toFixed(1)} ${pick(ROT_UI.hoursUnit)}`)}</td>
                <td>{digits(`${culminations(st.dec, lat).max.toFixed(1)}°`)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SpanTable({ pick, digits }: { pick: Pick; digits: Digits }) {
  const spans = useMemo(() => constellationSpans(new Date()), []);
  return (
    <div className="space-y-1.5">
      {spans.map((s) => {
        const w = wrap360(s.to - s.from);
        return (
          <div key={s.key} className={S.barRow}>
            <span className="truncate text-[var(--tm-ink)]">{pick(CONSTELLATION_NAMES[s.key]!)}</span>
            <div className={S.barTrack}>
              <div className={S.barFill} style={{ width: `${(w / 45) * 100}%`, background: w > 30 ? "var(--tm-amber)" : "var(--tm-teal)" }} />
            </div>
            <span className="text-right tabular-nums text-[var(--tm-ink-dim)]">{digits(`${w.toFixed(1)}°`)}</span>
          </div>
        );
      })}
    </div>
  );
}

function DatePick({ simRef, tzMin, pick, onChange, onSet }: { simRef: SimRef; tzMin: number; pick: Pick; onChange: () => void; onSet: () => void }) {
  const day = usePoll(() => localParts(simRef.current.timeMs, tzMin).date);
  const setTo = (ms: number) => {
    simRef.current.timeMs = ms;
    onChange();
    onSet();
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className={S.field}>
        {pick(ROT_UI.date)}
        <input
          type="date"
          value={day}
          min="1900-01-01"
          max="2100-12-31"
          onChange={(e) => {
            if (!e.target.value) return;
            const { time } = localParts(simRef.current.timeMs, tzMin);
            const ms = Date.parse(`${e.target.value}T${time}:00Z`) - tzMin * 60000;
            if (Number.isFinite(ms)) setTo(ms);
          }}
          className={S.input}
        />
      </label>
      <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => setTo(Date.now())}>
        {pick(ROT_UI.today)}
      </button>
    </div>
  );
}

function BodyChips({ rs, setRot, pick, selectOnly = false }: { rs: RotState; setRot: (p: Partial<RotState>) => void; pick: Pick; selectOnly?: boolean }) {
  const all = SKY_BODIES.every((k) => rs.bodies[k]);
  return (
    <div className="space-y-2">
      <div className={S.readLabel}>{pick(selectOnly ? ROT_UI.selected : ROT_UI.bodies)}</div>
      <div className={S.chips}>
        {SKY_BODIES.map((k) => {
          const on = selectOnly ? rs.selected === k : rs.bodies[k];
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              onClick={() =>
                selectOnly
                  ? setRot({ selected: k })
                  : setRot({ bodies: { ...rs.bodies, [k]: !rs.bodies[k] }, selected: rs.bodies[k] ? rs.selected : k, trailVersion: rs.trailVersion + 1 })
              }
              className={cn(S.chip, on ? S.chipOn : S.chipOff)}
            >
              <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: bodyColor(k) }} />
              {pick(BODY_NAMES[k])}
            </button>
          );
        })}
        {!selectOnly || !all ? (
          <button type="button" className={cn(S.chip, S.chipOff)} onClick={() => setRot({ bodies: Object.fromEntries(SKY_BODIES.map((k) => [k, true])) as Record<SkyBody, boolean>, trailDays: null, trailVersion: rs.trailVersion + 1 })}>
            {pick(ROT_UI.showAll)}
          </button>
        ) : null}
      </div>
      {!selectOnly ? (
        <div className={S.chips}>
          {SKY_BODIES.filter((k) => rs.bodies[k]).map((k) => (
            <button key={k} type="button" aria-pressed={rs.selected === k} onClick={() => setRot({ selected: k })} className={cn(S.chip, rs.selected === k ? S.chipOn : S.chipOff)}>
              {pick(ROT_UI.selected)}: {pick(BODY_NAMES[k])}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function BodyReadout({ simRef, rot, pick, digits, lang }: { simRef: SimRef; rot: RotRef; pick: Pick; digits: Digits; lang: string }) {
  const snap = usePoll(
    () => ({ key: rot.current.selected, hour: Math.floor(simRef.current.timeMs / 3600000) }),
    (a, b) => a.key === b.key && a.hour === b.hour,
  );
  const date = new Date(snap.hour * 3600000);
  const p = bodyAt(snap.key, date);
  const v = bodySpeed(snap.key, date);
  const sid = wrap360(p.lon - ayanamshaAt(date));
  const rashi = lang === "ne" ? RASHI_NAMES_NE : RASHI_NAMES;
  const sign = signOf(sid).sign;
  const cons = constellationSpans(date).find((s) => wrap360(p.lon - s.from) < wrap360(s.to - s.from));
  const retro = v < 0 && snap.key !== "sun" && snap.key !== "moon";
  return (
    <div className={S.readGrid}>
      <Read label={pick(ROT_UI.eclLon)} value={digits(formatDms(p.lon, false))} />
      <Read label={pick(ROT_UI.sidLon)} value={digits(formatDms(sid, false))} />
      <Read label={pick(ROT_UI.eclLat)} value={digits(formatDms(p.lat))} />
      <Read label={pick(ROT_UI.speed)} value={`${digits(v.toFixed(3))}${pick(ROT_UI.degPerDay)} · ${pick(retro ? ROT_UI.retro : ROT_UI.direct)}`} />
      <Read label={`${pick(ROT_UI.inSign)} (${pick(SPHERE_UI.sidereal)})`} value={`${SIGN_GLYPHS[sign]} ${rashi[sign]}`} />
      <Read label={pick(ROT_UI.inConstellation)} value={cons ? pick(CONSTELLATION_NAMES[cons.key]!) : "—"} />
    </div>
  );
}

function MotionCompare({ motion, onPick, pick }: { motion: RotState["motion"]; onPick: (m: RotState["motion"]) => void; pick: Pick }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(["daily", "stars"] as const).map((m) => (
        <button key={m} type="button" aria-pressed={motion === m} onClick={() => onPick(m)} className={cn(S.motionCard, motion === m ? S.motionOn : S.motionOff)}>
          <span className="block text-sm font-semibold text-[var(--tm-ink)]">
            {m === "daily" ? "A · " : "B · "}
            {pick(m === "daily" ? ROT_UI.dailyMode : ROT_UI.starsMode)}
          </span>
          <span className={S.motionMeta}>{pick(m === "daily" ? ROT_UI.dailyMeta : ROT_UI.starsMeta)}</span>
        </button>
      ))}
    </div>
  );
}
