/**
 * The 3D view of the celestial-sphere page: the canvas, the labels that ride
 * over it as real type, and the toolbar. Code-split (three.js is paid for only
 * here) and client-only; the page body owns the simulation and the words.
 */
import { Suspense, useState, type MutableRefObject, type ReactNode } from "react";
import type * as THREE from "three";
import { createPortal } from "react-dom";
import { Canvas } from "@react-three/fiber";
import { ChevronLeft, ChevronRight, Earth, Layers, Maximize2, Minimize2, Minus, Pause, Play, Plus, RotateCcw, Sparkles } from "lucide-react";
import { useLanguage } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { illustration } from "@vedic-patro/design-tokens";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import { SPHERE_STARS, SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { signOf } from "@vedic-patro/domain/learn/celestial-sphere";
import { RASHI_NAMES, RASHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { useLocaleDigits } from "@/i18n/digits";
import { useFullscreen } from "@/lib/use-fullscreen";
import { SphereScene } from "@vedic-patro/ui/sphere3d/SphereScene";
import { usePoll, type SphereUi } from "./use-sphere";
import { SPHERE_COLORS, type LabelRegistry, type LabelSink, type SphereFrame, type SphereLayerKey, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { SphereTexturesProvider, type SphereTextureSources } from "@vedic-patro/ui/sphere3d/sim/textures";
import { SceneBoundary } from "../SceneBoundary";

const LAB_TEXTURE_SOURCES: SphereTextureSources = {
  sun: `${import.meta.env.BASE_URL}sky3d/sun.jpg`,
  earth: `${import.meta.env.BASE_URL}sky3d/earth.jpg`,
  earthclouds: `${import.meta.env.BASE_URL}sky3d/earthclouds.jpg`,
  moon: `${import.meta.env.BASE_URL}sky3d/moon.jpg`,
};

const GLASS = "border border-white/10 bg-black/45 backdrop-blur-md";
const BTN = "grid size-8 sm:size-9 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white";
// U+FE0E asks for the text glyph, not the emoji picture.
const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"].map((g) => `${g}\uFE0E`);

const SPHERE_SPEEDS: { value: number; label: Bi }[] = [
  { value: 1, label: SPHERE_UI.speedReal },
  { value: 60, label: SPHERE_UI.speedMinute },
  { value: 600, label: SPHERE_UI.speedTen },
  { value: 3600, label: SPHERE_UI.speedHour },
  { value: 14400, label: SPHERE_UI.speedFour },
  { value: 432000, label: SPHERE_UI.speedWeek },
];

const SPHERE_LAYER_KEYS: { key: SphereLayerKey; label: Bi }[] = [
  { key: "earthEquator", label: SPHERE_UI.earthEquator },
  { key: "celestialEquator", label: SPHERE_UI.celestialEquator },
  { key: "axis", label: SPHERE_UI.axis },
  { key: "poles", label: SPHERE_UI.poles },
  { key: "planes", label: SPHERE_UI.planes },
  { key: "ecliptic", label: SPHERE_UI.ecliptic },
  { key: "grid", label: SPHERE_UI.grid },
  { key: "earthGrid", label: SPHERE_UI.earthGrid },
  { key: "horizon", label: SPHERE_UI.horizon },
  { key: "labels", label: SPHERE_UI.labels },
  { key: "starNames", label: SPHERE_UI.starNames },
];

type Props = {
  sim: MutableRefObject<SphereSim>;
  frame: MutableRefObject<SphereFrame>;
  registry: LabelRegistry;
  ui: SphereUi;
  set: (patch: Partial<SphereUi>) => void;
  onReset: () => void;
  onStep: (dir: 1 | -1) => void;
  stageTitles: Bi[];
  /** Layer switches offered in the toolbar. */
  layerKeys?: { key: SphereLayerKey; label: Bi }[];
  speeds?: { value: number; label: Bi }[];
  /** Page-specific parts of the model, drawn in the equatorial frame. */
  scene?: (glow: THREE.Texture) => ReactNode;
  /** Page-specific labels, made with the same label helper. */
  labels?: (label: LabelFn) => ReactNode;
  /** Overlay drawn over the canvas (a big readout). */
  hud?: ReactNode;
  /** The page's own world-space scene, shown while `sim.space` is on. */
  space?: (glow: THREE.Texture) => ReactNode;
  /** Replaces the stars/ground switch. */
  viewToggle?: ReactNode;
};

/** A DOM label as the scene's label sink: moved with a transform, faded with opacity. */
function domLabel(el: HTMLElement, opts: LabelOpts): LabelSink {
  const lift = opts.lift ? "-170%" : "-50%";
  return {
    layer: opts.layer,
    noDim: opts.dim === false,
    lift: opts.lift,
    place: (a, x, y) => {
      el.style.opacity = a.toFixed(3);
      // A lifted label sits above its point, clear of the labels around it.
      if (a > 0.01) el.style.transform = `translate(${x}px, ${y}px) translate(-50%, ${lift})`;
    },
  };
}

export type LabelOpts = { layer?: SphereLayerKey; strong?: boolean; dim?: boolean; lift?: boolean };
export type LabelFn = (id: string, text: string, color: string, opts?: LabelOpts) => ReactNode;

export default function SphereViewport({ sim, frame, registry, ui, set, onReset, onStep, stageTitles, layerKeys = SPHERE_LAYER_KEYS, speeds = SPHERE_SPEEDS, scene, labels, hud, space, viewToggle }: Props) {
  const lang = useLanguage();
  const pick = (v: Bi) => (lang === "ne" ? v.ne : v.en);
  const digits = useLocaleDigits();
  const [layersOpen, setLayersOpen] = useState(false);
  const { active: fullscreen, ref: fullscreenRef, toggle: toggleFullscreen } = useFullscreen();
  const rashi = lang === "ne" ? RASHI_NAMES_NE : RASHI_NAMES;
  const lagna = usePoll(() => {
    const f = frame.current;
    if (f.asc === null) return "";
    const { sign, deg } = signOf(f.asc - (sim.current.zodiac === "sidereal" ? f.ayanamsha : 0));
    return `${SIGN_GLYPHS[sign]} ${rashi[sign]} ${digits(Math.floor(deg))}°`;
  });

  /** One label: a DOM node the scene moves to its anchor each frame. */
  const label: LabelFn = (id, text, color, opts = {}) => (
    <div
      key={id}
      ref={(el) => {
        const e = registry.get(id) ?? {};
        e.el = el ? domLabel(el, opts) : null;
        registry.set(id, e);
      }}
      className={cn(
        "absolute left-0 top-0 whitespace-nowrap rounded-full px-1.5 py-px font-medium opacity-0 [text-shadow:0_1px_3px_black] will-change-transform",
        opts.strong ? "border border-white/15 bg-black/55 text-xs" : "text-diagram-sm",
      )}
      style={{ color }}
    >
      {text}
    </div>
  );
  const C = SPHERE_COLORS;
  const gridLabel = (i: number) => (ui.coord === "ecliptic" ? `${digits(i * 30)}°` : `${digits(i * 2)}h`);
  const stageIdx = ui.stage - 1;

  const body = (
    <div
      className={cn("relative size-full overflow-hidden", !fullscreen && "rounded-2xl border border-[var(--tm-border)]")}
      style={{ background: illustration.sky5 }}
    >
      <SceneBoundary>
        <Canvas
          camera={{ position: [22, 12, 28], fov: 42, near: 0.05, far: 600 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => gl.setClearColor(illustration.sky5)}
          aria-label={pick(stageTitles[stageIdx]!)}
        >
          <Suspense fallback={null}>
            <SphereTexturesProvider value={LAB_TEXTURE_SOURCES}>
              <SphereScene sim={sim} frame={frame} registry={registry} space={space}>
                {scene}
              </SphereScene>
            </SphereTexturesProvider>
          </Suspense>
        </Canvas>
      </SceneBoundary>

      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {label("ncp", pick(SPHERE_UI.ncp), C.axis)}
        {label("scp", pick(SPHERE_UI.scp), C.axis)}
        {label("axis", pick(SPHERE_UI.axis), C.axis)}
        {label("zenith", pick(SPHERE_UI.zenith), C.horizon, { strong: true })}
        {label("nadir", pick(SPHERE_UI.nadir), C.horizon)}
        {label("north", pick(SPHERE_UI.north), C.horizon, { strong: true })}
        {label("east", pick(SPHERE_UI.east), C.lagna, { strong: true })}
        {label("south", pick(SPHERE_UI.south), C.horizon, { strong: true })}
        {label("west", pick(SPHERE_UI.west), C.horizon, { strong: true })}
        {label("horizon", pick(SPHERE_UI.horizon), C.horizon)}
        {label("meridian", pick(SPHERE_UI.meridian), C.meridian)}
        {label("observer", pick(SPHERE_UI.observer), C.horizon, { strong: true })}
        {label("celestialEquator", pick(SPHERE_UI.celestialEquator), C.celestialEquator)}
        {label("earthEquator", pick(SPHERE_UI.earthEquator), C.earthEquator)}
        {label("primeMeridian", pick(SPHERE_UI.primeMeridian), C.marker)}
        {label("ecliptic", pick(SPHERE_UI.ecliptic), C.ecliptic)}
        {label("vernal", pick(SPHERE_UI.vernal), C.celestialEquator, { strong: true })}
        {label("autumnal", pick(SPHERE_UI.autumnal), C.celestialEquator)}
        {label("summer", pick(SPHERE_UI.summer), C.ecliptic)}
        {label("winter", pick(SPHERE_UI.winter), C.ecliptic)}
        {label("tilt", pick(SPHERE_UI.tilt), C.sun, { strong: true, dim: false })}
        {label("nep", pick(SPHERE_UI.nep), C.ecliptic)}
        {label("sep", pick(SPHERE_UI.sep), C.ecliptic)}
        {label("sun", pick(SPHERE_UI.sun), C.sun, { strong: true })}
        {label("marker", pick(SPHERE_UI.marker), C.marker, { strong: true, dim: false, lift: true })}
        {label("lagna", `${pick(SPHERE_UI.lagna)} · ${lagna}`, C.lagna, { strong: true, dim: false, lift: true })}
        {SPHERE_STARS.map((s) => label(`star-${s.key}`, pick(s.name), C.sun, { layer: "starNames" }))}
        {rashi.map((n, k) => label(`sign-${k}`, `${SIGN_GLYPHS[k]} ${n}`, k % 2 ? C.zodiacB : C.zodiacA, { layer: "starNames" }))}
        {Array.from({ length: 12 }, (_, i) => label(`grid-${i}`, gridLabel(i), C.grid))}
        {labels?.(label)}
      </div>
      {hud}

      {/* Lesson and progress. */}
      <div className="absolute inset-x-3 top-3 flex items-center gap-2">
        <div className={cn(GLASS, "flex min-w-0 items-center rounded-full pr-3 text-white")}>
          <button type="button" className={BTN} onClick={() => onStep(-1)} disabled={ui.stage === 1} aria-label={pick(SPHERE_UI.prev)}>
            <ChevronLeft className="size-4" />
          </button>
          <span className="truncate text-xs font-semibold">
            <span className="mr-1.5 text-[var(--tm-amber)]">{digits(ui.stage)}/{digits(stageTitles.length)}</span>
            {pick(stageTitles[stageIdx]!)}
          </span>
          <button type="button" className={BTN} onClick={() => onStep(1)} disabled={ui.stage === stageTitles.length} aria-label={pick(SPHERE_UI.next)}>
            <ChevronRight className="size-4" />
          </button>
        </div>
        {/* Long pages (more than a dozen lessons) skip the dots: they would crowd out the lesson title. */}
        <div className={cn("ml-auto hidden gap-1", stageTitles.length <= 12 && "xl:flex")} aria-hidden>
          {stageTitles.map((_, i) => (
            <span key={i} className={cn("h-1.5 w-5 rounded-full transition-colors", i <= stageIdx ? "bg-[var(--tm-amber)]" : "bg-white/20")} />
          ))}
        </div>
        {/* Full screen and zoom sit up here so the bottom bar always fits on one row. */}
        <div className={cn("ml-auto flex shrink-0 items-center gap-1.5", stageTitles.length <= 12 && "xl:ml-0")}>
          <div className={cn(GLASS, "flex items-center rounded-full p-0.5")}>
            <button type="button" className={BTN} onClick={toggleFullscreen} aria-label={pick(fullscreen ? SPHERE_UI.exitFullscreen : SPHERE_UI.fullscreen)} title={pick(fullscreen ? SPHERE_UI.exitFullscreen : SPHERE_UI.fullscreen)}>
              {fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>
          </div>
          {/* Pinch and wheel zoom everywhere; the buttons only where there is room. */}
          <div className={cn(GLASS, "hidden items-center rounded-full p-0.5 sm:flex")}>
            <button type="button" className={BTN} onClick={() => (sim.current.zoomRequest = 1.25)} aria-label={pick(SPHERE_UI.zoomOut)}>
              <Minus className="size-4" />
            </button>
            <button type="button" className={BTN} onClick={() => (sim.current.zoomRequest = 0.8)} aria-label={pick(SPHERE_UI.zoomIn)}>
              <Plus className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Time, view and layers. */}
      <div className="absolute inset-x-2 bottom-3 flex flex-nowrap items-end justify-center gap-1.5 sm:inset-x-3 sm:gap-2">
        <div className={cn(GLASS, "relative flex shrink-0 items-center rounded-full p-0.5")}>
          <button type="button" className={BTN} onClick={() => set({ playing: !ui.playing })} aria-label={pick(ui.playing ? SPHERE_UI.pause : SPHERE_UI.play)}>
            {ui.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          <button type="button" className={BTN} onClick={onReset} aria-label={pick(SPHERE_UI.reset)}>
            <RotateCcw className="size-4" />
          </button>
          <select
            value={ui.speed}
            onChange={(e) => set({ speed: Number(e.target.value), playing: true })}
            aria-label={pick(SPHERE_UI.speed)}
            className="h-8 rounded-full bg-transparent px-1 text-xs text-white outline-none sm:px-2 [&>option]:text-black"
          >
            {speeds.map((s) => (
              <option key={s.value} value={s.value}>
                {pick(s.label)}
              </option>
            ))}
          </select>
          <button type="button" className={BTN} onClick={() => setLayersOpen((o) => !o)} aria-expanded={layersOpen} aria-label={pick(SPHERE_UI.layers)}>
            <Layers className="size-4" />
          </button>
          {layersOpen ? (
            <div className={cn(GLASS, "absolute bottom-11 left-0 z-10 w-56 rounded-xl p-2 text-xs text-white")}>
              {layerKeys.map(({ key, label: l }) => (
                <label key={key} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 hover:bg-white/10">
                  <input type="checkbox" checked={ui.layers[key]} onChange={(e) => set({ layers: { ...ui.layers, [key]: e.target.checked } })} />
                  {pick(l)}
                </label>
              ))}
            </div>
          ) : null}
        </div>
        {viewToggle ?? <div className={cn(GLASS, "flex shrink-0 rounded-full p-0.5 text-xs")}>
          {(["stars", "ground"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={ui.view === v}
              title={pick(v === "stars" ? SPHERE_UI.viewStars : SPHERE_UI.viewGround)}
              onClick={() => set({ view: v })}
              className={cn("rounded-full px-2 py-1.5 transition-colors sm:px-3", ui.view === v ? "bg-white/90 text-black" : "text-white/80 hover:text-white")}
            >
              <span className="flex items-center gap-1.5">
                {v === "stars" ? <Sparkles className="size-3.5" /> : <Earth className="size-3.5" />}
                <span className="sr-only sm:not-sr-only">{pick(v === "stars" ? SPHERE_UI.viewStars : SPHERE_UI.viewGround)}</span>
              </span>
            </button>
          ))}
        </div>}
      </div>
    </div>
  );

  if (!fullscreen) return body;
  // The page keeps a note where the view was; the view itself fills the screen above everything.
  return (
    <>
      <div className="grid size-full place-items-center rounded-2xl border border-dashed border-[var(--tm-border)] px-4 text-center text-sm text-[var(--tm-ink-faint)]">
        {pick(SPHERE_UI.fullscreenNotice)}
      </div>
      {createPortal(
        <div ref={fullscreenRef} className="tm-tokens fixed inset-0 z-[100] overscroll-contain" style={{ background: illustration.sky5 }}>
          {body}
        </div>,
        document.body,
      )}
    </>
  );
}
