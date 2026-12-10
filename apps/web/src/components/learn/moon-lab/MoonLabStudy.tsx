/**
 * Sun–Earth–Moon lab: the controls, overlays and panels around the 3D scene.
 *
 * Simulation state lives in one ref ({@link LabSim}) that the render loop
 * reads and advances every frame; React state here mirrors only what the
 * controls show, and the readouts are refreshed eight times a second rather
 * than every frame, so playing the simulation does not re-render React.
 */
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Canvas } from "@react-three/fiber";
import { ArrowRight, ChevronLeft, ChevronRight, Maximize2, Minimize2, Pause, Play, Repeat, Rewind, RotateCcw, SlidersHorizontal, ZoomIn, ZoomOut } from "lucide-react";
import { useLanguage, useTranslation } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { illustration } from "@vedic-patro/design-tokens";
import {
  PHASE_KEYS,
  SYNODIC_MONTH_DAYS,
  dayOfPhase,
  labStateAt,
  monthStart,
  type Frame,
} from "@vedic-patro/domain/learn/moon-lab";
import { moonLitPath } from "@vedic-patro/domain/learn/tour-kit";
import type { LabPage } from "@vedic-patro/domain/learn/lab-scenes";
import { NAKSHATRA_NAMES, NAKSHATRA_NAMES_NE, RASHI_NAMES, RASHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { ChapterOverlay } from "../ChapterOverlay";
import { useLocaleDigits } from "@/i18n/digits";
import { useFullscreen } from "@/lib/use-fullscreen";
import LabScene, { type LabOverlay } from "./LabScene";
import { MoonFromEarth } from "./MoonFromEarth";
import { LabInfoPanel } from "./LabInfoPanel";
import { LAB_PRESETS, emptyLabFrame, newLabSim, type LabSim, type LabView } from "./lab-sim";

const SPACE = illustration.sky5;
const GLASS = "border border-white/10 bg-black/40 backdrop-blur-md";
const SPEEDS = [
  { days: 1 / 24, key: "speed_hour" },
  { days: 0.25, key: "speed_6hours" },
  { days: 1, key: "speed_day" },
  { days: 5, key: "speed_5days" },
  { days: 30, key: "speed_month" },
] as const;

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className={cn(GLASS, "flex rounded-full p-0.5 text-xs")}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full px-3 py-1.5 transition-colors",
            value === o.value ? "bg-white/90 font-semibold text-black" : "text-white/75 hover:text-white",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function RoundButton({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full transition-colors sm:size-9",
        active ? "bg-white/90 text-black" : "bg-white/10 text-white hover:bg-white/20",
      )}
    >
      {children}
    </button>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-1 text-sm text-white/85">
      {label}
      <input type="checkbox" className="size-4 accent-white" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/**
 * `side`: the lab fills a sticky column beside the page's text, and its info panel goes to `infoSlot`
 * (an element in the text column) so the scene keeps the column's full height;
 * `stepRequest`: the part the reader has scrolled to, played when it changes.
 */
export function MoonLabStudy({ page, side = false, stepRequest, infoSlot }: { page?: LabPage; side?: boolean; stepRequest?: number; infoSlot?: HTMLElement | null }) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const pick = (b: { ne: string; en: string }) => (lang === "ne" ? b.ne : b.en);
  const rashiNames = lang === "ne" ? RASHI_NAMES_NE : RASHI_NAMES;
  const nakshatraNames = lang === "ne" ? NAKSHATRA_NAMES_NE : NAKSHATRA_NAMES;
  const digits = useLocaleDigits();
  const reducedMotion = useMemo(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true,
    [],
  );
  const sim = useRef<LabSim>(newLabSim(reducedMotion));
  const frame = useRef(emptyLabFrame());
  const overlay = useRef<LabOverlay>({ sun: null, earth: null, moon: null, sunPointer: null, sunArrow: null, sunlight: null });
  const [ui, setUi] = useState<LabSim>(() => newLabSim(reducedMotion));
  const set = (patch: Partial<LabSim>) => {
    Object.assign(sim.current, patch);
    setUi((u) => ({ ...u, ...patch }));
  };
  const [state, setState] = useState(() => labStateAt(0));

  /* ── The page's own parts, played as steps ───────────────────────── */
  const steps = page?.steps ?? [];
  const [stepIdx, setStepIdx] = useState(0);
  const step = steps[stepIdx];
  /** Which narration line is current, whether the step is still playing, and the picture up (if any). */
  const [script, setScript] = useState({ line: 0, active: false, picture: "" });
  const closedPictures = useRef(new Set<string>());
  /** The current step, for the poll below (a closure made on mount would see only the first). */
  const stepIdxRef = useRef(0);
  useEffect(() => {
    stepIdxRef.current = stepIdx;
  }, [stepIdx]);

  const startStep = (i: number) => {
    const st = steps[i];
    if (!st) return;
    const end = Math.max(1 + st.lines.length * st.gap, ...st.walks.map((w) => w.to));
    sim.current.script = reducedMotion
      ? null
      : { active: true, elapsed: 0, startDay: st.startDay, walks: st.walks, end };
    closedPictures.current.clear();
    set({
      frame: LAB_PRESETS[st.preset].frame,
      view: "overview",
      followEarth: false,
      playing: false,
      layers: st.layers,
      cameraPreset: st.preset,
      cameraToken: sim.current.cameraToken + 1,
    });
    sim.current.day = st.startDay;
    setState(labStateAt(st.startDay));
    setStepIdx(i);
    setScript({ line: 0, active: !reducedMotion, picture: "" });
  };
  /** The reader takes the clock: the step stops driving time (its words stay). */
  const takeOver = () => {
    if (sim.current.script) sim.current.script.active = false;
  };
  useEffect(() => {
    if (steps.length) startStep(0);
    // Once, on open: the page's first part.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      const d = sim.current.day;
      setState((prev) => (Math.abs(prev.day - d) < 1e-5 ? prev : labStateAt(d)));
      const sc = sim.current.script;
      const st = steps[stepIdxRef.current];
      if (!st) return;
      const elapsed = sc ? sc.elapsed : Infinity;
      const line = Math.min(st.lines.length - 1, Math.floor(elapsed / st.gap));
      const due = st.overlays.filter((o) => o.at <= elapsed && !closedPictures.current.has(o.id)).at(-1)?.id ?? "";
      const active = Boolean(sc?.active);
      setScript((prev) => (prev.line === line && prev.active === active && prev.picture === due ? prev : { line, active, picture: due }));
    }, 125);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stepRequest !== undefined && stepRequest !== stepIdxRef.current) startStep(stepRequest);
    // Only when the reader scrolls to another part.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepRequest]);

  const [resetToken, setResetToken] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { active: fullscreen, ref: overlayRef, toggle: toggleFullscreen } = useFullscreen();

  const jumpTo = (day: number) => {
    sim.current.day = day;
    setState(labStateAt(day));
  };
  const reset = () => {
    set({ speed: 1 });
    if (steps.length) {
      startStep(0);
      return;
    }
    set({ day: 0, frame: "helio", view: "overview", followEarth: false, playing: !reducedMotion });
    jumpTo(0);
    setResetToken((n) => n + 1);
  };

  const reverse = ui.speed < 0;
  const speedAbs = Math.abs(ui.speed);
  const fix = (n: number) => digits(n.toFixed(1));
  const sunWest = state.elongation < 180;
  const sunGap = sunWest ? state.elongation : 360 - state.elongation;
  const label = "pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full bg-black/45 px-2 py-0.5 text-xs text-white/90 opacity-0 backdrop-blur-sm";

  const body = (
    <div className="relative h-full w-full touch-none select-none overflow-hidden" style={{ background: SPACE }}>
      <Canvas
        camera={{ position: [0, 92, 128], fov: 45, near: 0.05, far: 2400 }}
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(SPACE)}
      >
        <Suspense fallback={null}>
          <LabScene sim={sim} frame={frame} overlay={overlay} resetToken={resetToken} rashiNames={rashiNames} nakshatraNames={nakshatraNames} />
        </Suspense>
      </Canvas>

      {/* Labels and the Sun pointer, moved by the scene each frame. */}
      <div className="pointer-events-none absolute inset-0">
        <div ref={(el) => void (overlay.current.sun = el)} className={label}>
          {t("learn.moon_lab.sun")}
        </div>
        <div ref={(el) => void (overlay.current.earth = el)} className={label}>
          {t("learn.moon_lab.earth")}
        </div>
        <div ref={(el) => void (overlay.current.moon = el)} className={label}>
          {t("learn.moon_lab.moon")}
        </div>
        <div
          ref={(el) => void (overlay.current.sunPointer = el)}
          className="absolute left-0 top-0 flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-xs text-white/90 opacity-0 backdrop-blur-sm"
          style={{ color: illustration.amber77 }}
        >
          <span ref={(el) => void (overlay.current.sunArrow = el)} className="inline-flex">
            <ArrowRight size={14} />
          </span>
          {t("learn.moon_lab.sun")}
        </div>
        {/* Sunlight arriving at the Moon (From Earth), set beside the disc by the scene. */}
        <div ref={(el) => void (overlay.current.sunlight = el)} className="absolute left-0 top-0 opacity-0" style={{ color: illustration.amber70 }}>
          <ArrowRight size={26} strokeWidth={2.5} />
        </div>
      </div>

      {/* A picture the current part raises. */}
      {script.picture ? (
        <ChapterOverlay
          id={script.picture}
          onClose={() => {
            closedPictures.current.add(script.picture);
            setScript((p) => ({ ...p, picture: "" }));
          }}
        />
      ) : null}

      {/* Frame and view. */}
      <div className="absolute left-3 top-3 flex max-w-[60%] flex-col items-start gap-2">
        <Segmented<Frame>
          value={ui.frame}
          onChange={(frame) => set({ frame })}
          options={[
            { value: "helio", label: t("learn.moon_lab.frame_helio") },
            { value: "geo", label: t("learn.moon_lab.frame_geo") },
          ]}
        />
        <Segmented<LabView>
          value={ui.view}
          onChange={(view) => set({ view })}
          options={[
            { value: "overview", label: t("learn.moon_lab.view_overview") },
            { value: "observe", label: t("learn.moon_lab.view_observe") },
          ]}
        />
        {ui.view === "observe" && (
          <div className={cn(GLASS, "rounded-xl px-3 py-2 text-xs leading-relaxed text-white/85")}>
            <div>
              {t("learn.moon_lab.separation")}: <span className="font-num text-white">{fix(state.separation)}°</span>
            </div>
            <div style={{ color: illustration.amber77 }}>
              {t(sunWest ? "learn.moon_lab.sun_west" : "learn.moon_lab.sun_east", { deg: fix(sunGap) })}
            </div>
          </div>
        )}
      </div>

      {/* The Moon as seen from Earth. */}
      <div className={cn(GLASS, "absolute right-3 top-3 overflow-hidden rounded-2xl", side ? "w-20 lg:w-36" : "w-28 sm:w-36")}>
        <div className="aspect-square">
          <Suspense fallback={null}>
            <MoonFromEarth frame={frame} />
          </Suspense>
        </div>
        <div className="px-2 pb-2 text-center">
          <div className="text-diagram-xs uppercase tracking-wider text-white/55">{t("learn.moon_lab.from_earth")}</div>
          <div className="text-xs font-semibold text-white">{t(`learn.moon_lab.phase_${state.phase}`)}</div>
          <div className="font-num text-xs text-white/70">{digits(Math.round(state.illuminated * 100))}%</div>
        </div>
      </div>

      {/* Running annotation and the control bar. */}
      <div className="absolute inset-x-2 bottom-2 flex flex-col gap-2 sm:inset-x-3 sm:bottom-3">
        {step ? (
          <div className={cn(GLASS, "max-w-2xl rounded-xl px-3 py-2")} aria-live="polite">
            <div className="text-diagram-xs font-semibold uppercase tracking-wider" style={{ color: illustration.amber77 }}>
              {digits(stepIdx + 1)}/{digits(steps.length)} · {pick(step.title)}
            </div>
            <p className="mt-0.5 text-sm leading-snug text-white">{pick(step.lines[script.line] ?? step.lines[0]!)}</p>
            {step.lines.length > 1 && (
              <div className="mt-1.5 flex gap-1">
                {step.lines.map((_, i) => (
                  <span key={i} className={cn("h-1 flex-1 rounded-full", i <= script.line ? "bg-white/80" : "bg-white/20")} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className={cn(GLASS, "hidden max-w-xl rounded-xl px-3 py-2 text-xs leading-relaxed text-white/85 sm:block")} aria-live="polite">
            {t(`learn.moon_lab.note_${state.phase}`)}
          </p>
        )}
        <div className={cn(GLASS, "relative rounded-2xl p-2")}>
          {steps.length > 0 && (
            // In the pinned phone view the reader's scroll picks the part, so the part row, timeline and phase row give the scene their room.
            <div className={cn("mb-2 flex items-center gap-2", side && "max-lg:hidden")}>
              <RoundButton label={t("learn.moon_lab.prev_step")} onClick={() => startStep(Math.max(0, stepIdx - 1))}>
                <ChevronLeft size={16} />
              </RoundButton>
              <select
                aria-label={t("learn.moon_lab.steps")}
                value={stepIdx}
                onChange={(e) => startStep(Number(e.target.value))}
                className="h-9 min-w-0 flex-1 truncate rounded-full border-0 bg-white/10 px-3 text-xs text-white"
              >
                {steps.map((st, i) => (
                  <option key={st.id} value={i} className="text-black">
                    {digits(i + 1)}. {pick(st.title)}
                  </option>
                ))}
              </select>
              <RoundButton label={t("learn.moon_lab.replay_step")} onClick={() => startStep(stepIdx)}>
                <Repeat size={16} />
              </RoundButton>
              <RoundButton label={t("learn.moon_lab.next_step")} onClick={() => startStep(Math.min(steps.length - 1, stepIdx + 1))}>
                <ChevronRight size={16} />
              </RoundButton>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <RoundButton label={t(ui.playing ? "learn.moon_lab.pause" : "learn.moon_lab.play")} onClick={() => {
                const resume = !ui.playing || script.active;
                takeOver();
                setScript((p) => ({ ...p, active: false }));
                set({ playing: resume });
              }}>
              {ui.playing || script.active ? <Pause size={16} /> : <Play size={16} />}
            </RoundButton>
            <RoundButton label={t("learn.moon_lab.reverse")} active={reverse} onClick={() => set({ speed: -ui.speed })}>
              <Rewind size={16} />
            </RoundButton>
            <select
              aria-label={t("learn.moon_lab.speed")}
              value={speedAbs}
              onChange={(e) => set({ speed: Number(e.target.value) * (reverse ? -1 : 1) })}
              className="h-8 shrink-0 rounded-full border-0 bg-white/10 px-2 text-xs text-white sm:h-9 sm:px-3"
            >
              {SPEEDS.map((s) => (
                <option key={s.key} value={s.days} className="text-black">
                  {t(`learn.moon_lab.${s.key}`)}
                </option>
              ))}
            </select>
            <div className={cn("order-last flex w-full min-w-0 items-center gap-2 sm:order-none sm:w-auto sm:flex-1", side && "max-lg:hidden")}>
              <input
                type="range"
                aria-label={t("learn.moon_lab.timeline")}
                min={0}
                max={SYNODIC_MONTH_DAYS}
                step={0.01}
                value={state.age}
                onPointerDown={() => {
                  takeOver();
                  set({ playing: false });
                }}
                onChange={(e) => jumpTo(monthStart(sim.current.day) + Number(e.target.value))}
                className="min-w-0 flex-1 accent-white"
              />
              <span className="font-num w-28 shrink-0 text-right text-xs text-white/75">
                {t("learn.moon_lab.age", { days: fix(state.age) })}
              </span>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:ml-0 sm:gap-2">
              {/* Pinch zooms on phones; the buttons only where the row has room, so the controls stay on one row. */}
              <div className="hidden items-center gap-2 sm:flex">
                <RoundButton label={t("learn.moon_lab.zoom_in")} onClick={() => void (sim.current.zoomRequest *= 0.75)}>
                  <ZoomIn size={16} />
                </RoundButton>
                <RoundButton label={t("learn.moon_lab.zoom_out")} onClick={() => void (sim.current.zoomRequest /= 0.75)}>
                  <ZoomOut size={16} />
                </RoundButton>
              </div>
              <RoundButton label={t("learn.moon_lab.settings")} active={settingsOpen} onClick={() => setSettingsOpen((o) => !o)}>
                <SlidersHorizontal size={16} />
              </RoundButton>
              <RoundButton label={t("learn.moon_lab.reset")} onClick={reset}>
                <RotateCcw size={16} />
              </RoundButton>
              <RoundButton label={t("learn.moon_lab.fullscreen")} onClick={toggleFullscreen}>
                {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </RoundButton>
            </div>
          </div>

          <div role="group" aria-label={t("learn.moon_lab.pick_phase")} className={cn("mt-2 grid grid-cols-8 gap-1", side && "max-lg:hidden")}>
            {PHASE_KEYS.map((p, i) => (
              <button
                key={p}
                type="button"
                title={t(`learn.moon_lab.phase_${p}`)}
                aria-label={t(`learn.moon_lab.phase_${p}`)}
                aria-pressed={state.phase === p}
                onClick={() => {
                  takeOver();
                  set({ playing: false });
                  jumpTo(dayOfPhase(sim.current.day, p));
                }}
                className={cn(
                  "grid place-items-center rounded-lg py-1 transition-colors",
                  state.phase === p ? "bg-white/20" : "hover:bg-white/10",
                )}
              >
                <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
                  <circle cx={12} cy={12} r={10} fill={illustration.sky27} />
                  <path d={moonLitPath(i / 8, 12, 10)} fill={illustration.amber89} />
                </svg>
              </button>
            ))}
          </div>

          {settingsOpen && (
            <div className={cn(GLASS, "absolute bottom-full right-0 mb-2 w-60 rounded-2xl p-3")}>
              <Toggle label={t("learn.moon_lab.orbits")} checked={ui.orbits} onChange={(orbits) => set({ orbits })} />
              <Toggle label={t("learn.moon_lab.labels")} checked={ui.labels} onChange={(labels) => set({ labels })} />
              <Toggle label={t("learn.moon_lab.tilt")} checked={ui.tilt} onChange={(tilt) => set({ tilt })} />
              <Toggle label={t("learn.moon_lab.stars")} checked={ui.stars} onChange={(stars) => set({ stars })} />
              {ui.frame === "helio" && (
                <Toggle label={t("learn.moon_lab.follow_earth")} checked={ui.followEarth} onChange={(followEarth) => set({ followEarth })} />
              )}
              <label className="mt-2 block text-sm text-white/85">
                {t("learn.moon_lab.body_size")}
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={ui.bodySize}
                  onChange={(e) => set({ bodySize: Number(e.target.value) })}
                  className="mt-1 w-full accent-white"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (!fullscreen && side) {
    return (
      <>
        <div className="h-full overflow-hidden rounded-2xl border border-[var(--tm-border)]">{body}</div>
        {infoSlot ? createPortal(<LabInfoPanel state={state} sim={ui} rashiNames={rashiNames} nakshatraNames={nakshatraNames} />, infoSlot) : null}
      </>
    );
  }
  if (!fullscreen) {
    return (
      <div className="mt-5">
        <div className="overflow-hidden rounded-2xl border border-[var(--tm-border)]" style={{ height: "clamp(520px, 76vh, 800px)" }}>
          {body}
        </div>
        <LabInfoPanel state={state} sim={ui} rashiNames={rashiNames} nakshatraNames={nakshatraNames} />
      </div>
    );
  }
  return (
    <div className="mt-5">
      <div className="rounded-2xl border border-dashed border-[var(--tm-border)] px-4 py-8 text-center text-sm text-[var(--tm-ink-faint)]">
        {t("learn.playground.fullscreen_notice")}
      </div>
      {createPortal(
        <div ref={overlayRef} className="tm-tokens fixed inset-0 z-[100] overscroll-contain" style={{ background: SPACE }}>
          {body}
        </div>,
        document.body,
      )}
    </div>
  );
}
