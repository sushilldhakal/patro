import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDecay, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import Svg, { G, Path, Text as SvgText } from "react-native-svg";
import { useColorScheme } from "nativewind";
import { mobileRoles, withAlpha } from "@vedic-patro/design-tokens";
import { haptics, useReducedMotionPref } from "@vedic-patro/ui/motion";
import { useTranslation } from "@vedic-patro/i18n/react";
import type { PersonKind } from "@vedic-patro/domain/family/family-tree";
import { blockLabels, blockPaths, CARD_ZOOM, fitZoom, inSight, linePath, MAP_H, MAP_W, mapScale, MAX_ZOOM, RAIL_H, RAIL_WIDTH, railStep, READ_ZOOM, START_ZOOM } from "../canvas-view";
import type { CanvasRow, FamilyCanvasProps } from "../contract";
import { RailLabel, RoundButton } from "../parts";

const MOVE_MS = 260;
/** How far past the screen is drawn, as a share of it: a drag this long needs no redraw. */
const MARGIN = 0.35;
/** A zoom this different from the drawn one is redrawn. */
const REDRAW = 1.3;

const roles = { light: mobileRoles("light"), dark: mobileRoles("dark") };
const BLOCK: Record<PersonKind, "secondary" | "danger" | "slotSpiritual" | "mutedForeground"> = { male: "secondary", daughter: "danger", "married-in": "slotSpiritual", deceased: "mutedForeground" };

/** Where the drawing stands: a point of it is on the screen at `x + point * z`. */
type Stand = { x: number; y: number; z: number };

/** How far one axis may be moved: any part of the drawing can come to the middle, however small it is. */
function limit(value: number, content: number, view: number): number {
  "worklet";
  return Math.min(view / 2, Math.max(view / 2 - content, value));
}

/**
 * The tree's drawing in the app: one finger moves it, two zoom it from the whole family to one card.
 * Only what is near the screen is drawn. The lines (and, far out, the people as blocks) are one
 * screen-sized picture moved with the drawing and redrawn when it has gone far; a picture of the whole
 * tree would not fit in memory.
 */
export function FamilyCanvas({ width, height, lines, items, rows, target, home, labels, corner }: FamilyCanvasProps) {
  const { colorScheme } = useColorScheme();
  const role = roles[colorScheme === "dark" ? "dark" : "light"];
  const { t } = useTranslation();
  const reduced = useReducedMotionPref();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [mapOpen, setMapOpen] = useState(true);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const zoom = useSharedValue(START_ZOOM);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const startZoom = useSharedValue(1);
  /** The stand the picture was drawn for. */
  const [drawn, setDrawn] = useState<Stand>({ x: 0, y: 0, z: START_ZOOM });
  const drawnAt = useSharedValue<Stand>({ x: 0, y: 0, z: START_ZOOM });

  const w = size?.w ?? 0;
  const h = size?.h ?? 0;
  const least = size ? fitZoom(width, height, w, h) : START_ZOOM;

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: vw, height: vh } = e.nativeEvent.layout;
    setSize((was) => (was && was.w === vw && was.h === vh ? was : { w: vw, h: vh }));
  };

  useAnimatedReaction(
    () => ({ x: x.get(), y: y.get(), z: zoom.get() }),
    (now) => {
      if (w === 0) return;
      const was = drawnAt.get();
      const ratio = now.z / was.z;
      // The edges of what is on the screen now, in the picture's own screen points.
      const left = was.x - now.x / ratio;
      const top = was.y - now.y / ratio;
      const spare = 0.1;
      const far =
        left < -w * (MARGIN - spare) || left + w / ratio > w * (1 + MARGIN - spare) || top < -h * (MARGIN - spare) || top + h / ratio > h * (1 + MARGIN - spare);
      if (!far && ratio < REDRAW && ratio > 1 / REDRAW) return;
      drawnAt.set(now);
      scheduleOnRN(setDrawn, now);
    },
    [w, h],
  );

  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .minDistance(8)
      .averageTouches(true)
      .onBegin(() => {
        cancelAnimation(x);
        cancelAnimation(y);
        cancelAnimation(zoom);
      })
      .onStart(() => {
        startX.set(x.get());
        startY.set(y.get());
      })
      .onUpdate((e) => {
        x.set(limit(startX.get() + e.translationX, width * zoom.get(), w));
        y.set(limit(startY.get() + e.translationY, height * zoom.get(), h));
      })
      .onEnd((e) => {
        const cw = width * zoom.get();
        const ch = height * zoom.get();
        x.set(withDecay({ velocity: e.velocityX, clamp: [w / 2 - cw, w / 2] }));
        y.set(withDecay({ velocity: e.velocityY, clamp: [h / 2 - ch, h / 2] }));
      });
    const pinch = Gesture.Pinch()
      .onStart(() => {
        startZoom.set(zoom.get());
      })
      .onUpdate((e) => {
        const next = Math.min(MAX_ZOOM, Math.max(least, startZoom.get() * e.scale));
        // The point between the fingers stays under them.
        const by = next / zoom.get();
        const nx = limit(e.focalX - (e.focalX - x.get()) * by, width * next, w);
        const ny = limit(e.focalY - (e.focalY - y.get()) * by, height * next, h);
        zoom.set(next);
        x.set(nx);
        y.set(ny);
        startX.set(nx);
        startY.set(ny);
      });
    return Gesture.Simultaneous(pan, pinch);
  }, [width, height, w, h, least, x, y, zoom, startX, startY, startZoom]);

  /** Moves so the drawing's point (px, py) is at the middle, at this zoom. */
  const goTo = (px: number, py: number, z: number, jump = false) => {
    if (!size) return;
    cancelAnimation(x);
    cancelAnimation(y);
    const tx = limit(w / 2 - px * z, width * z, w);
    const ty = limit(h * 0.5 - py * z, height * z, h);
    if (jump || reduced) {
      zoom.set(z);
      x.set(tx);
      y.set(ty);
      return;
    }
    const timing = { duration: MOVE_MS };
    zoom.set(withTiming(z, timing));
    x.set(withTiming(tx, timing));
    y.set(withTiming(ty, timing));
  };

  /** The generation last tapped on the rail, lit until the tree is moved by something else. */
  const [went, setWent] = useState<string | null>(null);
  const goToRow = (r: CanvasRow) => {
    haptics.tick();
    setWent(r.key);
    goTo(r.x, r.y, zoom.get());
  };

  const places = useMemo(() => new Map(items.map((i) => [i.key, i])), [items]);
  // Something was added or the screen turned: what was in view stays, inside the new edges.
  useEffect(() => {
    if (w === 0) return;
    const z = Math.max(least, zoom.get());
    zoom.set(z);
    x.set(limit(x.get(), width * z, w));
    y.set(limit(y.get(), height * z, h));
  }, [width, height, w, h, least, x, y, zoom]);

  // Bring the asked-for card into the middle, once its place is known.
  const done = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs after every render on purpose; the done ref lets it act once per target
  useEffect(() => {
    const item = target ? places.get(target.key) : undefined;
    if (!size || !target || !item || done.current === target.n) return;
    const first = done.current === 0;
    done.current = target.n;
    setWent(null);
    goTo(item.x + item.width / 2 + target.shift, item.y + item.height / 2, first ? Math.max(least, START_ZOOM) : zoom.get(), first);
  });

  const region = {
    x1: (-drawn.x - w * MARGIN) / drawn.z,
    y1: (-drawn.y - h * MARGIN) / drawn.z,
    x2: (-drawn.x + w * (1 + MARGIN)) / drawn.z,
    y2: (-drawn.y + h * (1 + MARGIN)) / drawn.z,
  };
  const asBlocks = drawn.z < CARD_ZOOM;
  const near = inSight(items, region);
  const step = railStep(rows, drawn.z);

  // A block is too small to be a button: a tap finds it and comes close.
  const tapBlock = (tx: number, ty: number) => {
    const px = (tx - x.get()) / zoom.get();
    const py = (ty - y.get()) / zoom.get();
    const spare = 12 / zoom.get();
    const hit = items.find((i) => i.tone && px >= i.x - spare && px <= i.x + i.width + spare && py >= i.y - spare && py <= i.y + i.height + spare);
    if (hit) goTo(hit.x + hit.width / 2, hit.y + hit.height / 2, READ_ZOOM);
  };
  const tap = Gesture.Tap()
    .enabled(asBlocks)
    .maxDistance(8)
    .onEnd((e) => {
      scheduleOnRN(tapBlock, e.x, e.y);
    });

  const worldStyle = useAnimatedStyle(() => ({
    // Everything in the one animated style: a plain style beside it in an array is dropped, and without
    // its size the drawing would not take touches outside the first screenful.
    position: "absolute",
    left: 0,
    top: 0,
    width,
    height,
    transformOrigin: "0 0",
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: zoom.get() }],
  }));
  const pictureStyle = useAnimatedStyle(() => {
    const by = zoom.get() / drawn.z;
    return {
      position: "absolute",
      left: 0,
      top: 0,
      width: w * (1 + 2 * MARGIN),
      height: h * (1 + 2 * MARGIN),
      transformOrigin: "0 0",
      transform: [{ translateX: x.get() - (drawn.x + w * MARGIN) * by }, { translateY: y.get() - (drawn.y + h * MARGIN) * by }, { scale: by }],
    };
  });

  const homeItem = home ? places.get(home.key) : undefined;
  const bigger = size !== null && (width > w * 1.2 || height > h * 1.2);
  return (
    <View style={styles.fill}>
      <View style={styles.row}>
        <View style={{ width: RAIL_WIDTH, overflow: "hidden" }}>
          {rows.map((r, i) =>
            i % step === 0 ? (
              <RailSlot key={r.key} at={r.y} y={y} zoom={zoom}>
                <RailLabel title={r.title} label={r.label} word={step === 1 ? t("banshabali.generation") : null} current={went === null ? r.current : went === r.key} onPress={() => goToRow(r)} />
              </RailSlot>
            ) : null,
          )}
        </View>
        <GestureDetector gesture={Gesture.Simultaneous(gesture, tap)}>
          <View style={styles.view} onLayout={onLayout} accessibilityLabel={labels.drawing} collapsable={false}>
            {size ? (
              <Animated.View style={pictureStyle} pointerEvents="none">
                <Svg width={w * (1 + 2 * MARGIN)} height={h * (1 + 2 * MARGIN)}>
                  <G transform={`translate(${drawn.x + w * MARGIN} ${drawn.y + h * MARGIN}) scale(${drawn.z})`}>
                    <Path d={linePath(lines, region)} fill="none" stroke={role.mutedForeground} strokeWidth={1.4 / drawn.z} />
                    {asBlocks ? blockPaths(near).map((b) => <Path key={b.key} d={b.d} fill={role[BLOCK[b.tone]]} fillOpacity={b.opacity} />) : null}
                    {asBlocks
                      ? blockLabels(near, drawn.z).map((l) => (
                          <SvgText key={l.key} x={l.x} y={l.y + l.size * 0.35} fontSize={l.size} fontWeight="600" textAnchor="middle" fill={role.foreground}>
                            {l.text}
                          </SvgText>
                        ))
                      : null}
                  </G>
                </Svg>
              </Animated.View>
            ) : null}
            <Animated.View style={worldStyle} pointerEvents="box-none">
              {asBlocks
                ? null
                : near.map((i) => (
                    <View key={i.key} style={{ position: "absolute", left: i.x, top: i.y, width: i.width, height: i.height }}>
                      {i.render()}
                    </View>
                  ))}
            </Animated.View>
          </View>
        </GestureDetector>
      </View>
      <View className="absolute bottom-2.5 right-2.5 items-end gap-2" pointerEvents="box-none">
        {corner}
        <RoundButton icon="fit" label={labels.fit} onPress={() => goTo(width / 2, height / 2, least)} />
        {homeItem && home ? <RoundButton icon="locate" label={labels.locate} onPress={() => goTo(homeItem.x + homeItem.width / 2 + home.shift, homeItem.y + homeItem.height / 2, Math.max(least, START_ZOOM))} /> : null}
        {bigger ? (
          mapOpen ? (
            <TreeMap width={width} height={height} items={items} size={{ w, h }} x={x} y={y} zoom={zoom} label={labels.map} onClose={() => setMapOpen(false)} />
          ) : (
            <RoundButton icon="map" label={labels.map} onPress={() => setMapOpen(true)} />
          )
        ) : null}
      </View>
    </View>
  );
}

function RailSlot({ at, y, zoom, children }: { at: number; y: SharedValue<number>; zoom: SharedValue<number>; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({
    position: "absolute",
    left: 6,
    top: 0,
    width: RAIL_WIDTH - 10,
    height: RAIL_H,
    transform: [{ translateY: y.get() + at * zoom.get() - RAIL_H / 2 }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** The whole family, small: where the screen is in it, and a finger on it goes there. */
function TreeMap({ width, height, items, size, x, y, zoom, label, onClose }: { width: number; height: number; items: FamilyCanvasProps["items"]; size: { w: number; h: number }; x: SharedValue<number>; y: SharedValue<number>; zoom: SharedValue<number>; label: string; onClose: () => void }) {
  const { colorScheme } = useColorScheme();
  const role = roles[colorScheme === "dark" ? "dark" : "light"];
  const scale = mapScale(width, height);
  const paths = useMemo(() => blockPaths(items), [items]);
  const { w, h } = size;
  const ox = (MAP_W - width * scale) / 2;
  const oy = (MAP_H - height * scale) / 2;
  const move = Gesture.Pan()
    .minDistance(0)
    .onUpdate((e) => {
      const z = zoom.get();
      cancelAnimation(x);
      cancelAnimation(y);
      x.set(limit(w / 2 - ((e.x - ox) / scale) * z, width * z, w));
      y.set(limit(h / 2 - ((e.y - oy) / scale) * z, height * z, h));
    });
  const border = role.primary;
  const tint = withAlpha(role.primary, 0.12);
  const frame = useAnimatedStyle(() => {
    const z = zoom.get();
    const left = Math.max(0, -x.get() / z) * scale;
    const top = Math.max(0, -y.get() / z) * scale;
    return {
      position: "absolute",
      left: ox + left,
      top: oy + top,
      width: Math.min(width * scale - left, (w / z) * scale),
      height: Math.min(height * scale - top, (h / z) * scale),
      borderWidth: 1.5,
      borderColor: border,
      backgroundColor: tint,
    };
  });
  return (
    <View className="rounded-2xl border border-border bg-card p-1.5">
      <GestureDetector gesture={move}>
        <View style={{ width: MAP_W, height: MAP_H, overflow: "hidden" }} accessibilityLabel={label} collapsable={false}>
          <Svg width={MAP_W} height={MAP_H}>
            <G transform={`translate(${ox} ${oy}) scale(${scale})`}>
              {paths.map((b) => (
                <Path key={b.key} d={b.d} fill={role[BLOCK[b.tone]]} fillOpacity={b.opacity} stroke={role[BLOCK[b.tone]]} strokeOpacity={b.opacity} strokeWidth={0.8 / scale} />
              ))}
            </G>
          </Svg>
          <Animated.View style={frame} pointerEvents="none" />
        </View>
      </GestureDetector>
      <View className="absolute -left-3 -top-3">
        <RoundButton icon="chevronDown" label={label} onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
  row: { flex: 1, flexDirection: "row", minHeight: 0 },
  view: { flex: 1, overflow: "hidden" },
});
