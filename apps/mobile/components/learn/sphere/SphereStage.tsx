/**
 * The app's 3D view for the Learn pages built on the shared celestial-sphere
 * scene (`@vedic-patro/ui/sphere3d`): the canvas, the names that ride over it
 * as real type, and the controls over the canvas. The website's counterpart is
 * `SphereViewport`; the scene, its parts and their numbers are one copy in the
 * UI kit, and this file only draws the native shell around them.
 *
 * - Names are native `Text` moved on the UI thread: the scene hands each
 *   label its opacity and canvas position every frame through a `LabelSink`,
 *   which writes Reanimated shared values (no React render per frame).
 * - Touch turns and pinches the camera through `useTouchOrbit` (the website
 *   uses OrbitControls on its DOM canvas).
 * - The Sun, Earth, cloud and Moon pictures are the app's bundled copies.
 */
import { memo, Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { Asset } from "expo-asset";
import type * as THREE from "three";
import { useLanguage } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { illustration, neutral } from "@vedic-patro/design-tokens";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import { SPHERE_STARS, SPHERE_UI } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { signOf } from "@vedic-patro/domain/learn/celestial-sphere";
import { RASHI_NAMES, RASHI_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import { SphereScene } from "@vedic-patro/ui/sphere3d/SphereScene";
import { SphereControlsProvider } from "@vedic-patro/ui/sphere3d/sim/controls";
import { SphereTexturesProvider, type SphereTextureSources } from "@vedic-patro/ui/sphere3d/sim/textures";
import { usePoll, type SphereUi } from "@vedic-patro/ui/sphere3d/sim/use-sphere";
import { SPHERE_COLORS, type LabelRegistry, type LabelSink, type SphereFrame, type SphereLayerKey, type SphereSim } from "@vedic-patro/ui/sphere3d/sim/sphere-sim";
import { Canvas } from "@/components/learn/diagrams/LearnCanvas";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { useLocaleDigits } from "@/components/learn/study/study-digits";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useTouchOrbit } from "./touch-orbit";

/** The pictures, as the native texture loader takes them (a module id) or, on Expo web, a URL. */
const source = (mod: number): string | number => (Platform.OS === "web" ? Asset.fromModule(mod).uri : mod);
const TEXTURES: SphereTextureSources = {
  sun: source(require("@/assets/sky3d/sun.jpg")),
  earth: source(require("@/assets/sky3d/earth.jpg")),
  earthclouds: source(require("@/assets/sky3d/earthclouds.jpg")),
  moon: source(require("@/assets/sky3d/moon.jpg")),
};

// U+FE0E asks for the text glyph, not the emoji picture.
const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"].map((g) => `${g}︎`);

export const SPHERE_SPEEDS: { value: number; label: Bi }[] = [
  { value: 1, label: SPHERE_UI.speedReal },
  { value: 60, label: SPHERE_UI.speedMinute },
  { value: 600, label: SPHERE_UI.speedTen },
  { value: 3600, label: SPHERE_UI.speedHour },
  { value: 14400, label: SPHERE_UI.speedFour },
  { value: 432000, label: SPHERE_UI.speedWeek },
];

export const SPHERE_LAYER_KEYS: { key: SphereLayerKey; label: Bi }[] = [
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

export type LabelOpts = { layer?: SphereLayerKey; strong?: boolean; dim?: boolean; lift?: boolean };
export type LabelFn = (id: string, text: string, color: string, opts?: LabelOpts) => ReactNode;

/** One name over the canvas: registers a sink the scene places every frame. */
const SphereLabel = memo(function SphereLabel({
  id,
  text,
  color,
  layer,
  strong,
  dim,
  lift,
  registry,
}: { id: string; text: string; color: string; registry: LabelRegistry } & LabelOpts) {
  const pose = useSharedValue([0, 0, 0]);
  const size = useSharedValue([0, 0]);
  const last = useRef([0, -1, -1]);
  useEffect(() => {
    const sink: LabelSink = {
      layer,
      noDim: dim === false,
      lift,
      place: (a, x, y) => {
        const p = last.current;
        // Hidden and still hidden, or moved less than half a pixel: nothing to send to the UI thread.
        if (a <= 0.01 && p[0]! <= 0.01) return;
        if (Math.abs(a - p[0]!) < 0.02 && Math.abs(x - p[1]!) < 0.5 && Math.abs(y - p[2]!) < 0.5) return;
        last.current = [a, x, y];
        pose.value = [a, x, y];
      },
    };
    const e = registry.get(id) ?? {};
    e.el = sink;
    registry.set(id, e);
    return () => {
      const cur = registry.get(id);
      if (cur?.el === sink) cur.el = null;
    };
  }, [id, layer, dim, lift, registry, pose]);
  const style = useAnimatedStyle(() => {
    const [a, x, y] = pose.value;
    const [w, h] = size.value;
    return {
      opacity: a!,
      // A lifted label sits above its point, clear of the labels around it.
      transform: [{ translateX: x! - w! / 2 }, { translateY: y! - h! * (lift ? 1.7 : 0.5) }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      onLayout={(e) => {
        size.value = [e.nativeEvent.layout.width, e.nativeEvent.layout.height];
      }}
      style={[styles.label, style]}
      className={cn("rounded-full px-1.5", strong && "border border-white/15 bg-black/55")}
    >
      <Text numberOfLines={1} className={cn("font-medium", strong ? "text-xs" : "text-diagram-sm")} style={[nepaliTextStyle(), styles.labelText, { color }]}>
        {text}
      </Text>
    </Animated.View>
  );
});

type Props = {
  sim: MutableRefObject<SphereSim>;
  frame: MutableRefObject<SphereFrame>;
  registry: LabelRegistry;
  ui: SphereUi;
  set: (patch: Partial<SphereUi>) => void;
  onReset: () => void;
  onStep: (dir: 1 | -1) => void;
  stageTitles: Bi[];
  /** Height of the view in the page (the full-screen view fills the window). */
  height: number;
  layerKeys?: { key: SphereLayerKey; label: Bi }[];
  speeds?: { value: number; label: Bi }[];
  /** Page-specific parts of the model, drawn in the equatorial frame. */
  scene?: (glow: THREE.Texture) => ReactNode;
  /** Page-specific labels, made with the same label helper. */
  labels?: (label: LabelFn) => ReactNode;
  /** Readout over the canvas. */
  hud?: ReactNode;
  /** The page's own world-space scene, shown while `sim.space` is on. */
  space?: (glow: THREE.Texture) => ReactNode;
  /** Replaces the stars/ground switch. */
  viewToggle?: ReactNode;
};

const GLASS = "border border-white/10 bg-black/55";
const BTN = "size-9 items-center justify-center rounded-full active:bg-white/10";

export function SphereStage(props: Props) {
  const [full, setFull] = useState(false);
  return (
    <>
      {full ? (
        <View style={{ height: props.height }} className="items-center justify-center rounded-2xl border border-dashed border-border px-4">
          <FullscreenNote />
        </View>
      ) : (
        <StageBody {...props} full={false} onFull={() => setFull(true)} />
      )}
      {full ? (
        <Modal visible animationType="fade" supportedOrientations={["portrait", "landscape"]} onRequestClose={() => setFull(false)} statusBarTranslucent>
          <View style={styles.fill}>
            <StageBody {...props} full onFull={() => setFull(false)} />
          </View>
        </Modal>
      ) : null}
    </>
  );
}

function FullscreenNote() {
  const ne = useLanguage() === "ne";
  return (
    <Text className="text-center text-sm text-muted-foreground" style={nepaliTextStyle()}>
      {ne ? SPHERE_UI.fullscreenNotice.ne : SPHERE_UI.fullscreenNotice.en}
    </Text>
  );
}

function StageBody({
  sim,
  frame,
  registry,
  ui,
  set,
  onReset,
  onStep,
  stageTitles,
  height,
  layerKeys = SPHERE_LAYER_KEYS,
  speeds = SPHERE_SPEEDS,
  scene,
  labels,
  hud,
  space,
  viewToggle,
  full,
  onFull,
}: Props & { full: boolean; onFull: () => void }) {
  const lang = useLanguage();
  const pick = (v: Bi) => (lang === "ne" ? v.ne : v.en);
  const digits = useLocaleDigits();
  const [panel, setPanel] = useState<"layers" | "speed" | null>(null);
  const [box, setBox] = useState({ w: 0, h: height });
  const orbit = useTouchOrbit(box.h);
  const rashi = lang === "ne" ? RASHI_NAMES_NE : RASHI_NAMES;
  const lagna = usePoll(() => {
    const f = frame.current;
    if (f.asc === null) return "";
    const { sign, deg } = signOf(f.asc - (sim.current.zodiac === "sidereal" ? f.ayanamsha : 0));
    return `${SIGN_GLYPHS[sign]} ${rashi[sign]} ${digits(Math.floor(deg))}°`;
  });
  // The full-screen view mounts a second canvas: its labels re-register under the same ids.
  const label: LabelFn = (id, text, color, opts = {}) => <SphereLabel key={id} id={id} text={text} color={color} registry={registry} {...opts} />;
  const C = SPHERE_COLORS;
  const gridLabel = (i: number) => (ui.coord === "ecliptic" ? `${digits(i * 30)}°` : `${digits(i * 2)}h`);
  const stageIdx = ui.stage - 1;
  const speedLabel = speeds.find((s) => s.value === ui.speed)?.label;

  const camera = useMemo(() => ({ position: [22, 12, 28] as [number, number, number], fov: 42, near: 0.05, far: 600 }), []);

  return (
    <View
      style={[full ? styles.fill : { height }, { backgroundColor: illustration.sky5 }]}
      className={cn("overflow-hidden", !full && "rounded-2xl border border-border")}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {/* The gesture view holds only the canvas and what is drawn over it without taking a touch;
          the buttons are its siblings so a tap never turns the camera. */}
      <View style={StyleSheet.absoluteFill} {...orbit.handlers}>
        <Canvas camera={camera} gl={{ antialias: true }} dpr={[1, 1.75]} onCreated={({ gl }) => gl.setClearColor(illustration.sky5)}>
          <SphereControlsProvider value={orbit.factory}>
            <SphereTexturesProvider value={TEXTURES}>
              <Suspense fallback={null}>
                <SphereScene sim={sim} frame={frame} registry={registry} space={space}>
                  {scene}
                </SphereScene>
              </Suspense>
            </SphereTexturesProvider>
          </SphereControlsProvider>
        </Canvas>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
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
        </View>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {hud}
        </View>
      </View>

      {/* Lesson, full screen and zoom. */}
      <View className="absolute inset-x-2 top-2 flex-row items-center gap-1.5" pointerEvents="box-none">
        <View className={cn(GLASS, "min-w-0 flex-1 flex-row items-center rounded-full pr-1")}>
          <Pressable className={BTN} onPress={() => onStep(-1)} disabled={ui.stage === 1} accessibilityRole="button" accessibilityLabel={pick(SPHERE_UI.prev)}>
            <Ionicons name="chevron-back" size={16} color={ui.stage === 1 ? illustration.gray45 : neutral.white} />
          </Pressable>
          <Text numberOfLines={1} className="min-w-0 flex-1 text-xs font-semibold text-white" style={nepaliTextStyle()}>
            <Text className="text-xs font-semibold text-ill-amber70">
              {digits(ui.stage)}/{digits(stageTitles.length)}{" "}
            </Text>
            {stageTitles[stageIdx] ? pick(stageTitles[stageIdx]) : ""}
          </Text>
          <Pressable
            className={BTN}
            onPress={() => onStep(1)}
            disabled={ui.stage === stageTitles.length}
            accessibilityRole="button"
            accessibilityLabel={pick(SPHERE_UI.next)}
          >
            <Ionicons name="chevron-forward" size={16} color={ui.stage === stageTitles.length ? illustration.gray45 : neutral.white} />
          </Pressable>
        </View>
        <View className={cn(GLASS, "flex-row items-center rounded-full")}>
          <Pressable className={BTN} onPress={onFull} accessibilityRole="button" accessibilityLabel={pick(full ? SPHERE_UI.exitFullscreen : SPHERE_UI.fullscreen)}>
            <Ionicons name={full ? "contract" : "expand"} size={16} color={neutral.white} />
          </Pressable>
        </View>
      </View>

      {/* Time, view and layers. */}
      <View className="absolute inset-x-2 bottom-2 flex-row items-end justify-center gap-1.5" pointerEvents="box-none">
        <View className={cn(GLASS, "flex-row items-center rounded-full")}>
          <Pressable className={BTN} onPress={() => set({ playing: !ui.playing })} accessibilityRole="button" accessibilityLabel={pick(ui.playing ? SPHERE_UI.pause : SPHERE_UI.play)}>
            <Ionicons name={ui.playing ? "pause" : "play"} size={16} color={neutral.white} />
          </Pressable>
          <Pressable className={BTN} onPress={onReset} accessibilityRole="button" accessibilityLabel={pick(SPHERE_UI.reset)}>
            <Ionicons name="refresh" size={16} color={neutral.white} />
          </Pressable>
          <Pressable
            className="h-9 justify-center rounded-full px-2 active:bg-white/10"
            onPress={() => setPanel((p) => (p === "speed" ? null : "speed"))}
            accessibilityRole="button"
            accessibilityLabel={pick(SPHERE_UI.speed)}
          >
            <Text className="text-xs text-white" style={nepaliTextStyle()}>
              {speedLabel ? pick(speedLabel) : `×${digits(ui.speed)}`}
            </Text>
          </Pressable>
          {layerKeys.length ? (
            <Pressable className={BTN} onPress={() => setPanel((p) => (p === "layers" ? null : "layers"))} accessibilityRole="button" accessibilityLabel={pick(SPHERE_UI.layers)}>
              <Ionicons name="layers-outline" size={16} color={neutral.white} />
            </Pressable>
          ) : null}
        </View>
        {viewToggle ?? (
          <View className={cn(GLASS, "flex-row rounded-full p-0.5")}>
            {(["stars", "ground"] as const).map((v) => (
              <Pressable
                key={v}
                onPress={() => set({ view: v })}
                accessibilityRole="button"
                accessibilityState={{ selected: ui.view === v }}
                accessibilityLabel={pick(v === "stars" ? SPHERE_UI.viewStars : SPHERE_UI.viewGround)}
                className={cn("h-8 flex-row items-center gap-1 rounded-full px-2.5", ui.view === v ? "bg-white/90" : "")}
              >
                <Ionicons name={v === "stars" ? "sparkles" : "earth"} size={14} color={ui.view === v ? neutral.black : neutral.white} />
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {panel ? (
        <>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPanel(null)} accessibilityLabel={pick(SPHERE_UI.layers)} />
          <View className={cn(GLASS, "absolute bottom-14 left-2 w-56 rounded-xl p-1")} style={{ maxHeight: Math.max(120, box.h - 80) }}>
            <ScrollView>
              {panel === "speed"
                ? speeds.map((s) => (
                    <Pressable
                      key={s.value}
                      onPress={() => {
                        set({ speed: s.value, playing: true });
                        setPanel(null);
                      }}
                      className={cn("rounded-lg px-3 py-2 active:bg-white/10", s.value === ui.speed && "bg-white/15")}
                    >
                      <Text className="text-xs text-white" style={nepaliTextStyle()}>
                        {pick(s.label)}
                      </Text>
                    </Pressable>
                  ))
                : layerKeys.map(({ key, label: l }) => (
                    <Pressable
                      key={key}
                      onPress={() => set({ layers: { ...ui.layers, [key]: !ui.layers[key] } })}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: ui.layers[key] }}
                      className="flex-row items-center gap-2 rounded-lg px-3 py-2 active:bg-white/10"
                    >
                      <Ionicons name={ui.layers[key] ? "checkbox" : "square-outline"} size={16} color={neutral.white} />
                      <Text className="flex-1 text-xs text-white" style={nepaliTextStyle()}>
                        {pick(l)}
                      </Text>
                    </Pressable>
                  ))}
            </ScrollView>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: illustration.sky5 },
  label: { position: "absolute", left: 0, top: 0, opacity: 0 },
  labelText: { textShadowColor: neutral.black, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
});
