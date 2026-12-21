import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { withAlpha } from "@vedic-patro/design-tokens";
import { haptics } from "@vedic-patro/ui/motion";
import { smoothPath } from "@/components/home/smooth-path";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { HAS_WEBVIEW } from "@/lib/open-in-app";
import { useThemeColors } from "@/lib/theme-context";
import { TradingViewChart, type ChartPick } from "./TradingViewChart";
import {
  barSpan,
  bucketCandles,
  clampWindow,
  lastWindow,
  niceTicks,
  panWindow,
  thinIndices,
  zoomWindow,
  type Candle,
  type Window,
} from "./chart-math";

export type { Candle } from "./chart-math";
export type ChartLine = { label: string; color: string; values: number[] };

/** Narrowest the price axis may be; it widens to fit the longest price on it. */
const MIN_GUTTER = 66;
/** Rough width of one digit of text-xs, for sizing the price axis before it is drawn. */
const CHAR_PX = 7.5;
const AXIS_H = 20;
const PAD_TOP = 10;
/** Narrowest a bar may be (px) before days merge into weeks or months. */
const MIN_BAR_PX = 5;
/** Most points a line draws per view; longer views keep each stretch's high and low. */
const MAX_LINE_POINTS = 240;
/** Share of the plot the volume bars may fill, at its foot. */
const VOLUME_SHARE = 0.18;

/**
 * A trading-app price chart: pinch to zoom, drag to pan, long-press (or tap) for a crosshair that
 * reads the day's price under the finger, double-tap to go back to the chosen range. Candles with
 * volume when the data has a day's open/high/low/close, else smooth lines. The price axis follows
 * what is on screen; long views merge days into weekly or monthly bars, and a line keeps every
 * stretch's high and low, so years of history stay quick. react-native-svg and gesture-handler only:
 * it ships by OTA.
 */
export function MarketChart({
  labels,
  candles,
  lines,
  format,
  visible,
  resetKey,
  height = 300,
  baseline,
  upColor,
  downColor,
  copy,
  formatVolume,
}: {
  /** One label per day (or tick), oldest first; the crosshair and axis read it. */
  labels: string[];
  /** A day's open/high/low/close/volume, aligned with `labels`. With it the chart can draw candles. */
  candles?: Candle[];
  /** Lines over the same days (forex buy/sell, gold), aligned with `labels`. Used when no candles. */
  lines?: ChartLine[];
  format: (v: number) => string;
  /** How many of the latest days the view opens on (a time-range button). */
  visible: number;
  /** When it changes the view goes back to the latest `visible` days. */
  resetKey: string;
  height?: number;
  /** A dashed level, e.g. yesterday's close on the one-day view. */
  baseline?: number;
  upColor?: string;
  downColor?: string;
  /** The crosshair's O H L C V labels, the candle/line switch and the gesture hint. */
  copy: { o: string; h: string; l: string; c: string; v: string; candles: string; line: string; hint: string; hintTouch: string };
  /** A day's traded volume, as the page prints it. */
  formatVolume?: (v: number) => string;
}) {
  const colors = useThemeColors();
  const { digits } = useLocale();
  const up = upColor ?? colors.success;
  const down = downColor ?? colors.destructive;
  const n = labels.length;
  const [width, setWidth] = useState(0);
  const [mode, setMode] = useState<"candle" | "line">(candles ? "candle" : "line");
  const [view, setView] = useState<Window>(() => lastWindow(n, visible));
  const [cross, setCross] = useState<{ x: number; y: number } | null>(null);
  // The TradingView chart (builds with a web view): what its finger(s) point at.
  const [pick, setPick] = useState<ChartPick>(null);
  // Two fingers held on the chart: the x of each, for the change between those two days.
  const [range, setRange] = useState<[number, number] | null>(null);
  const fingers = useRef<[number, number]>([0, 0]);
  const startView = useRef(view);
  const lastIdx = useRef<number | null>(null);

  useEffect(() => {
    setView(lastWindow(n, visible));
    setCross(null);
    setRange(null);
    setPick(null);
  }, [resetKey, n, visible]);
  // Candles whenever the data has them (Today's ticks have none; a range's days do).
  const hasCandles = !!candles;
  useEffect(() => {
    setMode(hasCandles ? "candle" : "line");
  }, [hasCandles]);

  const closes = useMemo(() => candles?.map((c) => c.c) ?? lines?.[0]?.values ?? [], [candles, lines]);
  // Sized from the dearest price in the data, so the axis does not jump while panning.
  const dearest = useMemo(() => closes.reduce((m, c) => Math.max(m, c), 0), [closes]);
  const GUTTER = Math.max(MIN_GUTTER, Math.ceil(format(dearest * 1.1).length * CHAR_PX) + 10);
  const plotW = Math.max(1, width - GUTTER);
  const showVolume = mode === "candle" && !!candles;
  const priceH = height - AXIS_H - PAD_TOP;
  const volTop = PAD_TOP + priceH * (1 - VOLUME_SHARE);
  const priceBottom = showVolume ? volTop - 6 : PAD_TOP + priceH;

  const v = clampWindow(view, n);
  const span = v.end - v.start;
  const i0 = Math.max(0, Math.floor(v.start) - 1);
  const i1 = Math.min(n, Math.ceil(v.end) + 1);
  const xOf = (i: number) => ((i + 0.5 - v.start) / span) * plotW;
  const idxAt = (px: number) => Math.max(0, Math.min(n - 1, Math.floor(v.start + (px / plotW) * span)));

  const bars = mode === "candle" && candles ? bucketCandles(candles, i0, i1, barSpan(span, plotW / MIN_BAR_PX)) : [];
  const shownLines: ChartLine[] = mode === "candle" ? [] : (lines ?? (candles ? [{ label: "", color: colors.primary, values: closes }] : []));
  const lineIdx = shownLines.length ? thinIndices(shownLines[0]!.values, i0, i1, MAX_LINE_POINTS) : [];

  // The price axis follows what is on screen.
  let lo = Infinity;
  let hi = -Infinity;
  for (const b of bars) {
    if (b.l < lo) lo = b.l;
    if (b.h > hi) hi = b.h;
  }
  for (const s of shownLines)
    for (const i of lineIdx) {
      const val = s.values[i]!;
      if (val < lo) lo = val;
      if (val > hi) hi = val;
    }
  if (baseline !== undefined && Number.isFinite(baseline)) {
    lo = Math.min(lo, baseline);
    hi = Math.max(hi, baseline);
  }
  if (!Number.isFinite(lo)) {
    lo = 0;
    hi = 1;
  }
  const pad = (hi - lo || Math.abs(hi) * 0.01 || 1) * 0.08;
  const min = lo - pad;
  const max = hi + pad;
  const yOf = (p: number) => PAD_TOP + (1 - (p - min) / (max - min)) * (priceBottom - PAD_TOP);
  const priceAt = (py: number) => min + (1 - (py - PAD_TOP) / (priceBottom - PAD_TOP)) * (max - min);
  const maxVol = bars.reduce((m, b) => Math.max(m, b.v), 0) || 1;
  const ticks = niceTicks(lo, hi, 4);

  // ── Gestures ─────────────────────────────────────────────────────────────
  // The handlers read the latest layout and view from here, so the gestures are built once and a
  // pinch or drag in progress is never cancelled by the re-render it causes.
  const live = useRef({ view: v, n, plotW, visible, priceBottom, crossOn: false });
  useEffect(() => {
    live.current = { view: v, n, plotW, visible, priceBottom, crossOn: cross !== null };
  });
  const gesture = useMemo(() => {
    const showCross = (x: number, y: number) => {
      const { view: w, n: count, plotW: pw, priceBottom: pb } = live.current;
      const cx = Math.max(0, Math.min(pw, x));
      const i = Math.max(0, Math.min(count - 1, Math.floor(w.start + (cx / pw) * (w.end - w.start))));
      if (i !== lastIdx.current) {
        lastIdx.current = i;
        haptics.tick();
      }
      setCross({ x: cx, y: Math.max(PAD_TOP, Math.min(pb, y)) });
    };
    const begin = () => {
      startView.current = live.current.view;
      setCross(null);
    };
    const scrub = Gesture.Pan()
      .runOnJS(true)
      .activateAfterLongPress(220)
      .onStart((e) => showCross(e.x, e.y))
      .onUpdate((e) => showCross(e.x, e.y))
      .onFinalize(() => {
        lastIdx.current = null;
      });
    const pan = Gesture.Pan()
      .runOnJS(true)
      .maxPointers(1)
      .activeOffsetX([-8, 8])
      .failOffsetY([-14, 14])
      .onStart(begin)
      .onUpdate((e) => setView(panWindow(startView.current, live.current.n, e.translationX / live.current.plotW)));
    const pinch = Gesture.Pinch()
      .runOnJS(true)
      .onStart(begin)
      .onUpdate((e) => setView(zoomWindow(startView.current, live.current.n, e.scale, e.focalX / live.current.plotW)));
    // Two fingers held still (as in Apple Stocks): the change from one finger's day to the other's.
    // Moving them before the hold fails this, so a pinch still zooms.
    let measuring = false;
    const keep = (touches: { x: number }[]) => {
      if (touches.length < 2) return;
      const pw = live.current.plotW;
      const [a, b] = [touches[0]!.x, touches[1]!.x].map((x) => Math.max(0, Math.min(pw, x)));
      fingers.current = a! <= b! ? [a!, b!] : [b!, a!];
      if (measuring) setRange(fingers.current);
    };
    const measure = Gesture.Pan()
      .runOnJS(true)
      .minPointers(2)
      .maxPointers(2)
      .activateAfterLongPress(250)
      .onTouchesDown((e) => keep(e.allTouches))
      .onTouchesMove((e) => keep(e.allTouches))
      .onStart(() => {
        measuring = true;
        setCross(null);
        setRange(fingers.current);
        haptics.snap();
      })
      .onFinalize(() => {
        measuring = false;
        setRange(null);
      });
    const doubleTap = Gesture.Tap()
      .runOnJS(true)
      .numberOfTaps(2)
      .onEnd(() => {
        setView(lastWindow(live.current.n, live.current.visible));
        setCross(null);
        haptics.snap();
      });
    const tap = Gesture.Tap()
      .runOnJS(true)
      .onEnd((e) => (live.current.crossOn ? setCross(null) : showCross(e.x, e.y)));
    return Gesture.Race(measure, scrub, Gesture.Simultaneous(pinch, pan), Gesture.Exclusive(doubleTap, tap));
  }, []);

  if (n === 0 || closes.length === 0) return null;

  // ── What the header reads: the crosshair's day, else the latest; change over the view ──
  const latest = Math.min(n - 1, Math.max(0, Math.ceil(v.end) - 1));
  const from = HAS_WEBVIEW ? (pick?.from ?? null) : range ? idxAt(range[0]) : null;
  const at = HAS_WEBVIEW ? (pick?.at ?? latest) : range ? idxAt(range[1]) : cross ? idxAt(cross.x) : latest;
  const firstShown = Math.max(0, Math.floor(v.start));
  const ref = closes[from ?? firstShown]!;
  const delta = closes[at]! - ref;
  const pct = ref ? (delta / ref) * 100 : 0;
  const tone = delta === 0 ? colors.mutedForeground : delta > 0 ? up : down;
  const sign = delta > 0 ? "+" : delta < 0 ? "−" : "";
  const day = from !== null ? undefined : candles?.[at];
  const lastClose = closes[n - 1]!;
  const lastTone = n > 1 && lastClose < closes[n - 2]! ? down : up;
  // Three dates without the year (the crosshair tag shows it), so they never run into each other.
  const xTicks = [1 / 6, 1 / 2, 5 / 6].map((f) => idxAt(f * plotW));
  const tickW = plotW / 3;
  const clipId = `plot-${resetKey.replace(/\W/g, "")}`;

  return (
    <View className="gap-2">
      {/* Readout: the crosshair's day (O H L C V for candles), else the latest and the change in view. */}
      <View className="min-h-12 flex-row items-end justify-between gap-3">
        <View className="flex-1">
          <Text className="text-xs text-muted-foreground" numberOfLines={1}>
            {from !== null ? `${labels[from]} → ${labels[at]}` : labels[at]}
          </Text>
          {from !== null ? (
            <Text className="text-base font-bold tabular-nums text-foreground" numberOfLines={1} adjustsFontSizeToFit>
              {format(closes[from]!)} → {format(closes[at]!)}
            </Text>
          ) : day ? (
            <View className="flex-row flex-wrap gap-x-3">
              {(
                [
                  [copy.o, day.o],
                  [copy.h, day.h],
                  [copy.l, day.l],
                  [copy.c, day.c],
                ] as const
              ).map(([k, val]) => (
                <Text key={k} className="text-sm tabular-nums text-foreground">
                  <Text className="text-xs text-muted-foreground">{k} </Text>
                  {format(val)}
                </Text>
              ))}
              {formatVolume ? (
                <Text className="text-sm tabular-nums text-foreground">
                  <Text className="text-xs text-muted-foreground">{copy.v} </Text>
                  {formatVolume(day.v)}
                </Text>
              ) : null}
            </View>
          ) : (
            <View className="flex-row flex-wrap gap-x-3">
              {(lines ?? []).map((s) => (
                <View key={s.label} className="flex-row items-center gap-1.5">
                  <View className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                  <Text className="text-xs text-muted-foreground">{s.label}</Text>
                  <Text className="text-base font-bold tabular-nums text-foreground">{format(s.values[at]!)}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
        {n > 1 ? (
          <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: withAlpha(tone, 0.12) }}>
            <Text className="text-sm font-semibold tabular-nums" style={{ color: tone }}>
              {sign}
              {format(Math.abs(delta))} ({sign}
              {digits(Math.abs(pct).toFixed(2))}%)
            </Text>
          </View>
        ) : null}
      </View>

      {HAS_WEBVIEW ? (
        <TradingViewChart
          labels={labels}
          candles={candles}
          lines={lines ?? [{ color: colors.primary, values: closes }]}
          mode={mode}
          visible={visible}
          height={height}
          baseline={baseline}
          up={up}
          down={down}
          decimals={decimalsOf(format(lastClose))}
          onPick={setPick}
        />
      ) : (
      <GestureDetector gesture={gesture}>
        <View
          collapsable={false}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={{ height }}
          accessibilityLabel={`${labels[n - 1]} ${format(lastClose)}`}
        >
          {width > 0 ? (
            <Svg width={width} height={height}>
              <Defs>
                <ClipPath id={clipId}>
                  <Rect x={0} y={0} width={plotW} height={height - AXIS_H} />
                </ClipPath>
                {shownLines.map((s, k) => (
                  <LinearGradient key={s.label || k} id={`${clipId}-fill-${k}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={s.color} stopOpacity={k === 0 ? 0.3 : 0.1} />
                    <Stop offset="1" stopColor={s.color} stopOpacity={0} />
                  </LinearGradient>
                ))}
              </Defs>

              {ticks.map((t) => (
                <Line key={t} x1={0} x2={plotW} y1={yOf(t)} y2={yOf(t)} stroke={colors.border} strokeWidth={1} strokeOpacity={0.7} />
              ))}
              {xTicks.map((i, k) => (
                <Line key={k} x1={xOf(i)} x2={xOf(i)} y1={PAD_TOP} y2={height - AXIS_H} stroke={colors.border} strokeWidth={1} strokeOpacity={0.35} />
              ))}

              <G clipPath={`url(#${clipId})`}>
                {baseline !== undefined && Number.isFinite(baseline) ? (
                  <Line x1={0} x2={plotW} y1={yOf(baseline)} y2={yOf(baseline)} stroke={colors.mutedForeground} strokeDasharray="5 5" strokeWidth={1} />
                ) : null}

                {bars.map((b) => {
                  const cx = (xOf(b.at) + xOf(b.to)) / 2;
                  const bw = Math.max(1.5, ((b.to - b.at + 1) / span) * plotW * 0.7);
                  const rising = b.c >= b.o;
                  const col = rising ? up : down;
                  const top = yOf(Math.max(b.o, b.c));
                  const bodyH = Math.max(1, Math.abs(yOf(b.o) - yOf(b.c)));
                  const vh = (b.v / maxVol) * (PAD_TOP + priceH - volTop);
                  return (
                    <G key={b.at}>
                      <Rect x={cx - bw / 2} y={PAD_TOP + priceH - vh} width={bw} height={vh} fill={col} fillOpacity={0.28} />
                      <Line x1={cx} x2={cx} y1={yOf(b.h)} y2={yOf(b.l)} stroke={col} strokeWidth={1} />
                      <Rect x={cx - bw / 2} y={top} width={bw} height={bodyH} fill={col} rx={bw > 6 ? 1 : 0} />
                    </G>
                  );
                })}

                {shownLines.map((s, k) => {
                  const pts = lineIdx.map((i) => [xOf(i), yOf(s.values[i]!)] as [number, number]);
                  const d = smoothPath(pts);
                  if (!d) return null;
                  return (
                    <G key={s.label || k}>
                      <Path d={`${d} L${pts.at(-1)![0].toFixed(1)},${priceBottom} L${pts[0]![0].toFixed(1)},${priceBottom} Z`} fill={`url(#${clipId}-fill-${k})`} />
                      <Path d={d} stroke={s.color} strokeOpacity={0.16} strokeWidth={7} fill="none" strokeLinejoin="round" strokeLinecap="round" />
                      <Path d={d} stroke={s.color} strokeWidth={2.2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
                    </G>
                  );
                })}

                {/* The latest price, across the plot, as trading apps mark it. */}
                <Line x1={0} x2={plotW} y1={yOf(lastClose)} y2={yOf(lastClose)} stroke={lastTone} strokeDasharray="2 4" strokeWidth={1} />

                {from !== null ? (
                  <G>
                    <Rect x={xOf(from)} y={PAD_TOP} width={Math.max(1, xOf(at) - xOf(from))} height={priceBottom - PAD_TOP} fill={tone} fillOpacity={0.12} />
                    {[from, at].map((i, k) => (
                      <G key={k}>
                        <Line x1={xOf(i)} x2={xOf(i)} y1={PAD_TOP} y2={height - AXIS_H} stroke={tone} strokeWidth={1.5} />
                        <Circle cx={xOf(i)} cy={yOf(closes[i]!)} r={4.5} fill={tone} stroke={colors.background} strokeWidth={2} />
                      </G>
                    ))}
                  </G>
                ) : null}

                {cross ? (
                  <G>
                    <Line x1={xOf(at)} x2={xOf(at)} y1={PAD_TOP} y2={height - AXIS_H} stroke={colors.foreground} strokeOpacity={0.55} strokeDasharray="4 4" strokeWidth={1} />
                    <Line x1={0} x2={plotW} y1={cross.y} y2={cross.y} stroke={colors.foreground} strokeOpacity={0.55} strokeDasharray="4 4" strokeWidth={1} />
                  </G>
                ) : null}
              </G>
            </Svg>
          ) : null}

          {/* Price axis on the right. */}
          {width > 0
            ? ticks.map((t) => (
                <Text
                  key={t}
                  className="absolute text-xs tabular-nums text-muted-foreground"
                  style={{ top: yOf(t) - 8, left: plotW + 6, width: GUTTER - 8 }}
                  numberOfLines={1}
                >
                  {format(t)}
                </Text>
              ))
            : null}
          {/* Date axis. */}
          {width > 0
            ? xTicks.map((i, k) => (
                <Text
                  key={k}
                  className="absolute text-xs text-muted-foreground"
                  style={{ top: height - AXIS_H + 3, left: Math.min(Math.max(0, xOf(i) - tickW / 2), plotW - tickW), width: tickW, textAlign: "center" }}
                  numberOfLines={1}
                >
                  {labels[i]!.replace(/,\s*[^,]+$/, "")}
                </Text>
              ))
            : null}
          {/* Latest-price tag. */}
          {width > 0 && yOf(lastClose) >= PAD_TOP && yOf(lastClose) <= priceBottom ? (
            <View className="absolute rounded px-1" style={{ top: yOf(lastClose) - 9, left: plotW + 2, width: GUTTER - 4, backgroundColor: lastTone }}>
              <Text className="text-xs font-semibold tabular-nums" style={{ color: colors.background }} numberOfLines={1}>
                {format(lastClose)}
              </Text>
            </View>
          ) : null}
          {/* Crosshair tags: the price under the finger, and the day. */}
          {cross ? (
            <>
              <View className="absolute rounded bg-foreground px-1" style={{ top: cross.y - 9, left: plotW + 2, width: GUTTER - 4 }}>
                <Text className="text-xs font-semibold tabular-nums text-background" numberOfLines={1}>
                  {format(priceAt(cross.y))}
                </Text>
              </View>
              <View
                className="absolute rounded bg-foreground px-1.5"
                style={{ top: height - AXIS_H + 1, left: Math.min(Math.max(0, xOf(at) - 55), plotW - 110), width: 110 }}
              >
                <Text className="text-center text-xs font-semibold text-background" numberOfLines={1}>
                  {labels[at]}
                </Text>
              </View>
            </>
          ) : null}
        </View>
      </GestureDetector>
      )}

      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-xs text-muted-foreground">{HAS_WEBVIEW ? copy.hintTouch : copy.hint}</Text>
      {candles ? (
        <View className="flex-row rounded-full border border-border bg-card p-0.5">
          {(["candle", "line"] as const).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === m }}
              accessibilityLabel={m === "candle" ? copy.candles : copy.line}
              className={`rounded-full px-3 py-1 ${mode === m ? "bg-secondary" : ""}`}
            >
              <Text className={`text-xs font-semibold ${mode === m ? "text-secondary-foreground" : "text-muted-foreground"}`}>
                {m === "candle" ? copy.candles : copy.line}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      </View>
    </View>
  );
}

/** The chart's readout labels, switch and hint in the reader's language. */
export function useMarketChartCopy() {
  const { t } = useLocale();
  return useMemo(
    () => ({
      o: t("market.chart_o"),
      h: t("market.chart_h"),
      l: t("market.chart_l"),
      c: t("market.chart_c"),
      v: t("market.chart_v"),
      candles: t("market.chart_candles"),
      line: t("market.chart_line"),
      hint: t("market.chart_hint"),
      hintTouch: t("market.chart_hint_touch"),
    }),
    [t],
  );
}

/** Decimals the page prints a price with (its digits may be Devanagari), for the chart's axis. */
function decimalsOf(text: string): number {
  return /\.([0-9०-९]+)\D*$/.exec(text)?.[1]?.length ?? 0;
}
