/**
 * /learn/celestial-sphere: six lessons beside one 3D celestial sphere.
 *
 * The 3D view stays in view (sticky) while the lessons scroll; whichever
 * lesson is being read sets the scene's stage, and each stage adds its parts to
 * the same sphere. One simulation ref drives everything: the lessons' controls
 * write to it, the scene reads it every frame, and the readouts poll it.
 */
import { lazy, memo, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore, type MutableRefObject, type ReactNode } from "react";
import { ArrowDown, Check, X } from "lucide-react";
import { useLanguage } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import { tmChapterNav, tmChapterNavLabel, tmChapterTitle } from "@vedic-patro/design-tokens/classes/learn-classes";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import {
  SPHERE_INTRO,
  SPHERE_SECTIONS,
  SPHERE_STARS,
  SPHERE_UI,
  SPHERE_WHY,
  type SphereCheck,
  type SphereStage,
} from "@vedic-patro/domain/learn/celestial-sphere-copy";
import {
  equatorialVec,
  formatDms,
  formatHms,
  nextSunLongitude,
  signOf,
  signRisingHours,
  skyAt,
  vecToAltAz,
  vecToEcliptic,
} from "@vedic-patro/domain/learn/celestial-sphere";
import { RASHI_NAMES, RASHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { useLocaleDigits } from "@/i18n/digits";
import { importWithRetry } from "@/lib/lazy-route";
import { ArticleBody } from "@/lib/learn/article-render";
import { HOME, STAGE_SPEED, newSphereSim, type LabelRegistry, type SphereFrame, type SphereLayerKey, type SphereSim } from "./sphere-sim";
import { uiOf, usePoll, type SphereUi } from "./use-sphere";

const Viewport = lazy(() => importWithRetry(() => import("./SphereViewport")));

const noopSubscribe = () => () => {};
const TZ_OPTIONS = [-600, -480, -420, -360, -300, -240, -180, -60, 0, 60, 120, 180, 210, 240, 270, 300, 330, 345, 360, 390, 420, 480, 540, 570, 600, 660, 720, 780];
const tzLabel = (m: number) => `UTC${m < 0 ? "−" : "+"}${Math.floor(Math.abs(m) / 60)}${Math.abs(m) % 60 ? `:${String(Math.abs(m) % 60).padStart(2, "0")}` : ""}`;
const SIGN_TINTS = ["var(--tm-amber)", "var(--tm-teal)"];

/** The long-form chapter prose, untouched by the live readouts. */
const Prose = memo(function Prose({ slug }: { slug: string }) {
  const data = DATA_ARTICLES[slug];
  return data ? <ArticleBody article={data} hideSeeAlso /> : null;
});

export function CelestialSphereBody({ page }: { page: MergedPage }) {
  const lang = useLanguage();
  const pick = (v: Bi) => (lang === "ne" ? v.ne : v.en);
  const digits = useLocaleDigits();
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true, []);
  const [initial] = useState(() => newSphereSim(reducedMotion));
  const simRef = useRef(initial);
  const frame = useRef<SphereFrame>({ gmst: 0, lst: 0, eps: 23.44, sunLon: 0, ayanamsha: 24, asc: null });
  const registry = useMemo<LabelRegistry>(() => new Map(), []);
  const [ui, setUi] = useState<SphereUi>(() => uiOf(initial));
  const set = (patch: Partial<SphereUi>) => {
    Object.assign(simRef.current, patch);
    setUi(uiOf(simRef.current));
  };
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const titles = SPHERE_SECTIONS.map((s) => page.parts.find((p) => p.slug === s.slug)?.title ?? { ne: s.slug, en: s.slug });

  /** Entering a lesson: its stage, its clock speed, its view, and the camera glides to its pose. */
  /** The clock before the ecliptic lesson's fast year walk, put back when the reader leaves it. */
  const beforeYearWalk = useRef<number | null>(null);
  const enterStage = (stage: SphereStage) => {
    const s = simRef.current;
    if (s.stage === stage) return;
    if (stage === 3) beforeYearWalk.current = s.timeMs;
    else if (s.stage === 3 && beforeYearWalk.current !== null) {
      simRef.current.timeMs = beforeYearWalk.current;
      beforeYearWalk.current = null;
    }
    Object.assign(simRef.current, { stage, speed: STAGE_SPEED[stage], playing: !s.reducedMotion, view: stage === 1 || stage === 6 ? "ground" : "stars", cameraToken: s.cameraToken + 1 });
    setUi(uiOf(s));
  };

  /* The lesson being read is the last one whose top has passed the reading line. */
  const textCol = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const line = window.innerHeight * (window.innerWidth >= 1024 ? 0.4 : 0.68);
      let stage: SphereStage = 1;
      for (const sec of SPHERE_SECTIONS) {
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

  const goTo = (i: number) => document.getElementById(SPHERE_SECTIONS[i]?.slug ?? "")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  const reset = () => {
    const s = simRef.current;
    Object.assign(simRef.current, {
      timeMs: Date.now(),
      ...HOME,
      speed: STAGE_SPEED[s.stage],
      playing: !s.reducedMotion,
      view: s.stage === 1 || s.stage === 6 ? "ground" : "stars",
      coord: "equatorial",
      marker: { ra: 330, dec: 22 },
      markerVersion: s.markerVersion + 1,
      cameraToken: s.cameraToken + 1,
    });
    setUi(uiOf(s));
  };

  const chips = (keys: SphereLayerKey[]) => <LayerChips keys={keys} ui={ui} set={set} pick={pick} />;

  const controls: Record<SphereStage, ReactNode> = {
    1: null,
    2: chips(["earthEquator", "celestialEquator", "axis", "poles", "planes"]),
    3: (
      <>
        {chips(["ecliptic", "celestialEquator", "planes"])}
        <SunJumps simRef={simRef} pick={pick} digits={digits} tzMin={ui.tzMin} onJump={() => set({ playing: false })} />
      </>
    ),
    4: (
      <>
        {chips(["grid", "earthGrid", "starNames"])}
        <MarkerReadout simRef={simRef} frame={frame} pick={pick} digits={digits} mode="equatorial" />
        <StarPicker simRef={simRef} pick={pick} />
      </>
    ),
    5: (
      <>
        <div className={S.chips}>
          {(["equatorial", "ecliptic"] as const).map((c) => (
            <button key={c} type="button" aria-pressed={ui.coord === c} onClick={() => set({ coord: c })} className={cn(S.chip, ui.coord === c ? S.chipOn : S.chipOff)}>
              {pick(c === "equatorial" ? SPHERE_UI.equatorial : SPHERE_UI.eclipticSys)}
            </button>
          ))}
        </div>
        <MarkerReadout simRef={simRef} frame={frame} pick={pick} digits={digits} mode="both" />
        <StarPicker simRef={simRef} pick={pick} />
      </>
    ),
    6: <LagnaPanel simRef={simRef} ui={ui} set={set} pick={pick} digits={digits} lang={lang} />,
  };

  return (
    <div className={S.layout}>
      <div className={S.stageCol}>
        <div className={S.progressTrack} aria-hidden>
          <div ref={bar} className={S.progressBar} />
        </div>
        {mounted ? (
          <Suspense fallback={<div className={S.placeholder}>…</div>}>
            <Viewport sim={simRef} frame={frame} registry={registry} ui={ui} set={set} onReset={reset} onStep={(d) => goTo(ui.stage - 1 + d)} stageTitles={titles} />
          </Suspense>
        ) : (
          <div className={S.placeholder}>…</div>
        )}
      </div>

      <div ref={textCol} className={S.textCol}>
        <p className={S.intro}>{pick(SPHERE_INTRO)}</p>
        <nav className={tmChapterNav} aria-label={pick(SPHERE_UI.progress)}>
          <span className={tmChapterNavLabel}>{pick(SPHERE_UI.progress)}</span>
          <ol>
            {SPHERE_SECTIONS.map((sec, i) => (
              <li key={sec.slug}>
                <a href={`#${sec.slug}`} aria-current={ui.stage === sec.stage ? "step" : undefined}>
                  <span>{digits(i + 1)}</span>
                  {pick(titles[i]!)}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {SPHERE_SECTIONS.map((sec, i) => (
          <section key={sec.slug} id={sec.slug} className={S.section}>
            <h2 className={tmChapterTitle}>
              <span className={S.number}>{digits(String(i + 1).padStart(2, "0"))}</span>
              {pick(titles[i]!)}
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
              {controls[sec.stage] ? <div className="mt-4 space-y-4">{controls[sec.stage]}</div> : null}
            </div>
            <p className={S.note}>{pick(sec.note)}</p>
            {sec.stage === 6 ? (
              <>
                <h3 className="mt-8 text-lg font-semibold text-[var(--tm-ink)]">{pick(SPHERE_UI.whyTitle)}</h3>
                <div className={S.whyGrid}>
                  {SPHERE_WHY.map((w, k) => (
                    <div key={k} className={S.whyCard}>
                      <h4>{pick(w.title)}</h4>
                      <p>{pick(w.body)}</p>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            <Checkpoint check={sec.check} pick={pick} />
            <details className={S.details}>
              <summary>{pick(SPHERE_UI.readMore)}</summary>
              <div className="mt-3">
                <Prose slug={sec.slug} />
              </div>
            </details>
            {i < SPHERE_SECTIONS.length - 1 ? (
              <button type="button" className={S.nextBtn} onClick={() => goTo(i + 1)}>
                <ArrowDown className="size-4" /> {pick(SPHERE_UI.next)}: {pick(titles[i + 1]!)}
              </button>
            ) : null}
          </section>
        ))}
      </div>
    </div>
  );
}

type Pick = (v: Bi) => string;

function LayerChips({ keys, ui, set, pick }: { keys: SphereLayerKey[]; ui: SphereUi; set: (p: Partial<SphereUi>) => void; pick: Pick }) {
  return (
    <div className={S.chips}>
      {keys.map((k) => (
        <button key={k} type="button" aria-pressed={ui.layers[k]} onClick={() => set({ layers: { ...ui.layers, [k]: !ui.layers[k] } })} className={cn(S.chip, ui.layers[k] ? S.chipOn : S.chipOff)}>
          {pick(SPHERE_UI[k])}
        </button>
      ))}
    </div>
  );
}
type Digits = (v: string | number) => string;
type SimRef = MutableRefObject<SphereSim>;
type FrameRef = MutableRefObject<SphereFrame>;

function Checkpoint({ check, pick }: { check: SphereCheck; pick: Pick }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const right = chosen === check.answer;
  return (
    <div className={S.card}>
      <div className={S.cardTitle}>{pick(SPHERE_UI.checkpoint)}</div>
      <p className="mb-3 text-sm font-medium text-[var(--tm-ink)]">{pick(check.q)}</p>
      <div className="space-y-2">
        {check.options.map((o, k) => (
          <button
            key={k}
            type="button"
            onClick={() => setChosen(k)}
            className={cn(S.option, chosen === null || chosen !== k ? S.optionIdle : right ? S.optionRight : S.optionWrong, chosen !== null && k === check.answer && S.optionRight)}
          >
            {pick(o)}
          </button>
        ))}
      </div>
      {chosen !== null ? (
        <p className={S.verdict} role="status">
          {right ? <Check className="mt-0.5 size-4 shrink-0 text-[var(--tm-teal)]" /> : <X className="mt-0.5 size-4 shrink-0 text-destructive" />}
          <span>
            <b className="text-[var(--tm-ink)]">{pick(right ? SPHERE_UI.correct : SPHERE_UI.tryAgain)}</b> {pick(check.why)}
          </span>
        </p>
      ) : null}
    </div>
  );
}

function Read({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className={S.readLabel}>{label}</div>
      <div className={S.readValue}>{value}</div>
    </div>
  );
}

/** Local date and time on the reader's chosen clock. */
const localParts = (ms: number, tzMin: number) => {
  const iso = new Date(ms + tzMin * 60000).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
};

function SunJumps({ simRef, pick, digits, tzMin, onJump }: { simRef: SimRef; pick: Pick; digits: Digits; tzMin: number; onJump: () => void }) {
  // Re-read once per simulated hour; the Sun moves 0.04° in that time.
  const snap = usePoll(
    () => ({ hour: Math.floor(simRef.current.timeMs / 3600000), lat: simRef.current.lat, lon: simRef.current.lon }),
    (a, c) => a.hour === c.hour && a.lat === c.lat && a.lon === c.lon,
  );
  const hour = snap.hour;
  const sky = skyAt(new Date(hour * 3600000), snap.lat, snap.lon);
  const { date } = localParts(hour * 3600000, tzMin);
  const points: [number, Bi][] = [
    [0, SPHERE_UI.vernal],
    [90, SPHERE_UI.summer],
    [180, SPHERE_UI.autumnal],
    [270, SPHERE_UI.winter],
  ];
  return (
    <div className="space-y-3">
      <div className={S.readGrid}>
        <Read label={pick(SPHERE_UI.date)} value={digits(date)} />
        <Read label={`${pick(SPHERE_UI.sun)} · ${pick(SPHERE_UI.eclLon)}`} value={digits(formatDms(sky.sunLon, false))} />
        <Read label={pick(SPHERE_UI.obliquity)} value={digits(formatDms(sky.eps, false))} />
      </div>
      <div className={S.chips}>
        {points.map(([lon, name]) => (
          <button
            key={lon}
            type="button"
            className={cn(S.chip, S.chipOff)}
            onClick={() => {
              simRef.current.timeMs = nextSunLongitude(new Date(simRef.current.timeMs), lon).getTime();
              onJump();
            }}
          >
            {pick(SPHERE_UI.sun)} → {pick(name)}
          </button>
        ))}
      </div>
    </div>
  );
}

function StarPicker({ simRef, pick }: { simRef: SimRef; pick: Pick }) {
  return (
    <div>
      <div className={S.readLabel}>{pick(SPHERE_UI.pickStar)}</div>
      <div className={cn(S.chips, "mt-1.5")}>
        {SPHERE_STARS.map((st) => (
          <button
            key={st.key}
            type="button"
            className={cn(S.chip, S.chipOff)}
            onClick={() => {
              simRef.current.marker = { ra: st.ra, dec: st.dec };
              simRef.current.markerVersion++;
            }}
          >
            {pick(st.name)}
          </button>
        ))}
      </div>
    </div>
  );
}

function MarkerReadout({ simRef, frame, pick, digits, mode }: { simRef: SimRef; frame: FrameRef; pick: Pick; digits: Digits; mode: "equatorial" | "both" }) {
  const snap = usePoll(
    () => ({
      v: simRef.current.markerVersion,
      ...simRef.current.marker,
      lat: simRef.current.lat,
      eps: frame.current.eps,
      lst: Math.round(frame.current.lst * 10) / 10,
    }),
    (a, c) => a.v === c.v && a.lat === c.lat && a.lst === c.lst && Math.abs(a.eps - c.eps) < 1e-6,
  );
  const { ra, dec } = snap;
  const v = equatorialVec(ra, dec);
  const ecl = vecToEcliptic(v, snap.eps);
  const hor = vecToAltAz(v, snap.lat, snap.lst);
  return (
    <div className="space-y-3">
      <div className={S.readGrid}>
        <Read label={pick(SPHERE_UI.ra)} value={digits(formatHms(ra))} />
        <Read label={`${pick(SPHERE_UI.ra)} (°)`} value={digits(`${ra.toFixed(2)}° = ${(ra / 15).toFixed(3)} × 15°`)} />
        <Read label={pick(SPHERE_UI.dec)} value={digits(formatDms(dec))} />
      </div>
      {mode === "both" ? (
        <>
          <table className={S.table}>
            <thead>
              <tr>
                <th>{pick(SPHERE_UI.comparison)}</th>
                <th />
                <th />
              </tr>
            </thead>
            <tbody className="font-num tabular-nums text-[var(--tm-ink)]">
              <tr>
                <td className="text-[var(--tm-ink-dim)]">{pick(SPHERE_UI.equatorial)}</td>
                <td>{digits(formatHms(ra))}</td>
                <td>{digits(formatDms(dec))}</td>
              </tr>
              <tr>
                <td className="text-[var(--tm-ink-dim)]">{pick(SPHERE_UI.eclipticSys)}</td>
                <td>λ {digits(formatDms(ecl.lon, false))}</td>
                <td>β {digits(formatDms(ecl.lat))}</td>
              </tr>
              <tr>
                <td className="text-[var(--tm-ink-dim)]">
                  {pick(SPHERE_UI.alt)} / {pick(SPHERE_UI.az)}
                </td>
                <td>{digits(formatDms(hor.alt))}</td>
                <td>{digits(formatDms(hor.az, false))}</td>
              </tr>
            </tbody>
          </table>
          <p className={S.readLabel}>{pick(SPHERE_UI.horizontalNote)}</p>
        </>
      ) : (
        <p className={S.readLabel}>
          {pick(SPHERE_UI.hourIs15)} · {pick(SPHERE_UI.dragHint)}
        </p>
      )}
    </div>
  );
}

function LagnaPanel({
  simRef,
  ui,
  set,
  pick,
  digits,
  lang,
}: {
  simRef: SimRef;
  ui: SphereUi;
  set: (p: Partial<SphereUi>) => void;
  pick: Pick;
  digits: Digits;
  lang: string;
}) {
  const rashi = lang === "ne" ? RASHI_NAMES_NE : RASHI_NAMES;
  const tick = usePoll(() => Math.floor(simRef.current.timeMs / 1000));
  const date = new Date(tick * 1000);
  const sky = skyAt(date, ui.lat, ui.lon);
  const local = localParts(tick * 1000, ui.tzMin);
  const asc = ui.zodiac === "sidereal" ? sky.ascSidereal : sky.ascTropical;
  const rising = asc === null ? null : signOf(asc);
  const ayaKey = Math.round(sky.ayanamsha * 10) / 10;
  const hours = signRisingHours(ui.lat, sky.eps, ui.zodiac === "sidereal" ? ayaKey : 0, 1440);
  const maxH = Math.max(...hours, 0.01);

  const setLocal = (d: string, t: string) => {
    const ms = Date.parse(`${d}T${t}:00Z`);
    if (Number.isFinite(ms)) {
      simRef.current.timeMs = ms - ui.tzMin * 60000;
      set({ playing: false });
    }
  };
  const hm = (h: number) => `${Math.floor(h)}h ${String(Math.round((h % 1) * 60)).padStart(2, "0")}m`;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={S.field}>
          {pick(SPHERE_UI.latitude)}: {digits(formatDms(ui.lat))}
          <input type="range" min={-90} max={90} step={0.1} value={ui.lat} onChange={(e) => set({ lat: Number(e.target.value) })} />
        </label>
        <label className={S.field}>
          {pick(SPHERE_UI.longitude)}: {digits(formatDms(ui.lon))}
          <input type="range" min={-180} max={180} step={0.1} value={ui.lon} onChange={(e) => set({ lon: Number(e.target.value) })} />
        </label>
        <label className={S.field}>
          {pick(SPHERE_UI.date)}
          <input type="date" className={S.input} value={local.date} onChange={(e) => setLocal(e.target.value, local.time)} />
        </label>
        <label className={S.field}>
          {pick(SPHERE_UI.time)}
          <input type="time" className={S.input} value={local.time} onChange={(e) => setLocal(local.date, e.target.value)} />
        </label>
        <label className={S.field}>
          {pick(SPHERE_UI.timezone)}
          <select className={S.input} value={ui.tzMin} onChange={(e) => set({ tzMin: Number(e.target.value) })}>
            {TZ_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {tzLabel(m)}
              </option>
            ))}
          </select>
        </label>
        <div className={cn(S.chips, "items-end")}>
          <button
            type="button"
            className={cn(S.chip, S.chipOff)}
            onClick={() => {
              simRef.current.timeMs = Date.now();
              set({ speed: 1, playing: true });
            }}
          >
            {pick(SPHERE_UI.now)}
          </button>
          {(["tropical", "sidereal"] as const).map((z) => (
            <button key={z} type="button" aria-pressed={ui.zodiac === z} onClick={() => set({ zodiac: z })} className={cn(S.chip, ui.zodiac === z ? S.chipOn : S.chipOff)}>
              {pick(z === "tropical" ? SPHERE_UI.tropical : SPHERE_UI.sidereal)}
            </button>
          ))}
        </div>
      </div>

      <div className={S.card}>
        <div className={S.cardTitle}>{pick(SPHERE_UI.risingSign)}</div>
        <div className={S.bigValue}>{rising ? `${rashi[rising.sign]} ${digits(formatDms(rising.deg, false))}` : "—"}</div>
        {asc === null ? <p className={cn(S.readLabel, "mt-1")}>{pick(SPHERE_UI.noAsc)}</p> : null}
        <div className={cn(S.readGrid, "mt-4")}>
          <Read label={pick(SPHERE_UI.gst)} value={digits(formatHms(sky.gmst))} />
          <Read label={pick(SPHERE_UI.lst)} value={digits(formatHms(sky.lst))} />
          <Read label={pick(SPHERE_UI.meridianRa)} value={digits(`${formatHms(sky.meridianRa)} · ${sky.meridianRa.toFixed(2)}°`)} />
          <Read label={pick(SPHERE_UI.latitude)} value={digits(formatDms(ui.lat))} />
          <Read label={pick(SPHERE_UI.longitude)} value={digits(formatDms(ui.lon))} />
          <Read label={`${pick(SPHERE_UI.date)} · ${tzLabel(ui.tzMin)}`} value={digits(`${local.date} ${local.time}`)} />
          <Read label={pick(SPHERE_UI.ascTropical)} value={sky.ascTropical === null ? "—" : digits(formatDms(sky.ascTropical, false))} />
          <Read label={pick(SPHERE_UI.ascSidereal)} value={sky.ascSidereal === null ? "—" : digits(formatDms(sky.ascSidereal, false))} />
          <Read label={pick(SPHERE_UI.ayanamsha)} value={digits(formatDms(sky.ayanamsha, false))} />
        </div>
      </div>

      <div>
        <div className={S.cardTitle}>{pick(SPHERE_UI.risingTimes)}</div>
        <div className="space-y-1.5">
          {hours.map((h, k) => (
            <div key={k} className={S.barRow}>
              <span className={cn("truncate", rising?.sign === k ? "font-semibold text-[var(--tm-ink)]" : "text-[var(--tm-ink-dim)]")}>{rashi[k]}</span>
              <span className={S.barTrack}>
                <span className={cn(S.barFill, "block")} style={{ width: `${(h / maxH) * 100}%`, background: SIGN_TINTS[k % 2] }} />
              </span>
              <span className="text-right font-num tabular-nums text-[var(--tm-ink-dim)]">{h > 0 ? digits(hm(h)) : pick(SPHERE_UI.never)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
