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
import { ArrowRight, Maximize2, Minimize2, Pause, Play, Rewind, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "@vedic-patro/i18n/react";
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
import { useLocaleDigits } from "@/i18n/digits";
import { useFullscreen } from "@/lib/use-fullscreen";
import LabScene, { type LabOverlay } from "./LabScene";
import { MoonFromEarth } from "./MoonFromEarth";
import { LabInfoPanel } from "./LabInfoPanel";
import { emptyLabFrame, newLabSim, type LabSim, type LabView } from "./lab-sim";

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
        "grid size-9 shrink-0 place-items-center rounded-full transition-colors",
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

export function MoonLabStudy() {
  const { t } = useTranslation();
  const digits = useLocaleDigits();
  const reducedMotion = useMemo(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true,
    [],
  );
  const sim = useRef<LabSim>(newLabSim(reducedMotion));
  const frame = useRef(emptyLabFrame());
  const overlay = useRef<LabOverlay>({ sun: null, earth: null, moon: null, sunPointer: null, sunArrow: null });
  const [ui, setUi] = useState<LabSim>(() => newLabSim(reducedMotion));
  const set = (patch: Partial<LabSim>) => {
    Object.assign(sim.current, patch);
    setUi((u) => ({ ...u, ...patch }));
  };
  const [state, setState] = useState(() => labStateAt(0));
  useEffect(() => {
    const id = window.setInterval(() => {
      const d = sim.current.day;
      setState((prev) => (Math.abs(prev.day - d) < 1e-5 ? prev : labStateAt(d)));
    }, 125);
    return () => window.clearInterval(id);
  }, []);
  const [resetToken, setResetToken] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { active: fullscreen, ref: overlayRef, toggle: toggleFullscreen } = useFullscreen();

  const jumpTo = (day: number) => {
    sim.current.day = day;
    setState(labStateAt(day));
  };
  const reset = () => {
    set({ day: 0, frame: "helio", view: "overview", followEarth: false, playing: !reducedMotion, speed: 1 });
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
          <LabScene sim={sim} frame={frame} overlay={overlay} resetToken={resetToken} />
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
      </div>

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
      <div className={cn(GLASS, "absolute right-3 top-3 w-28 overflow-hidden rounded-2xl sm:w-36")}>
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
        <p className={cn(GLASS, "hidden max-w-xl rounded-xl px-3 py-2 text-xs leading-relaxed text-white/85 sm:block")} aria-live="polite">
          {t(`learn.moon_lab.note_${state.phase}`)}
        </p>
        <div className={cn(GLASS, "relative rounded-2xl p-2")}>
          <div className="flex flex-wrap items-center gap-2">
            <RoundButton label={t(ui.playing ? "learn.moon_lab.pause" : "learn.moon_lab.play")} onClick={() => set({ playing: !ui.playing })}>
              {ui.playing ? <Pause size={16} /> : <Play size={16} />}
            </RoundButton>
            <RoundButton label={t("learn.moon_lab.reverse")} active={reverse} onClick={() => set({ speed: -ui.speed })}>
              <Rewind size={16} />
            </RoundButton>
            <select
              aria-label={t("learn.moon_lab.speed")}
              value={speedAbs}
              onChange={(e) => set({ speed: Number(e.target.value) * (reverse ? -1 : 1) })}
              className="h-9 rounded-full border-0 bg-white/10 px-3 text-xs text-white"
            >
              {SPEEDS.map((s) => (
                <option key={s.key} value={s.days} className="text-black">
                  {t(`learn.moon_lab.${s.key}`)}
                </option>
              ))}
            </select>
            <div className="order-last flex w-full min-w-0 items-center gap-2 sm:order-none sm:w-auto sm:flex-1">
              <input
                type="range"
                aria-label={t("learn.moon_lab.timeline")}
                min={0}
                max={SYNODIC_MONTH_DAYS}
                step={0.01}
                value={state.age}
                onPointerDown={() => set({ playing: false })}
                onChange={(e) => jumpTo(monthStart(sim.current.day) + Number(e.target.value))}
                className="min-w-0 flex-1 accent-white"
              />
              <span className="font-num w-28 shrink-0 text-right text-xs text-white/75">
                {t("learn.moon_lab.age", { days: fix(state.age) })}
              </span>
            </div>
            <div className="ml-auto flex items-center gap-2 sm:ml-0">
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

          <div role="group" aria-label={t("learn.moon_lab.pick_phase")} className="mt-2 grid grid-cols-8 gap-1">
            {PHASE_KEYS.map((p, i) => (
              <button
                key={p}
                type="button"
                title={t(`learn.moon_lab.phase_${p}`)}
                aria-label={t(`learn.moon_lab.phase_${p}`)}
                aria-pressed={state.phase === p}
                onClick={() => {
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

  if (!fullscreen) {
    return (
      <div className="mt-5">
        <div className="overflow-hidden rounded-2xl border border-[var(--tm-border)]" style={{ height: "clamp(520px, 76vh, 800px)" }}>
          {body}
        </div>
        <LabInfoPanel state={state} sim={ui} />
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
