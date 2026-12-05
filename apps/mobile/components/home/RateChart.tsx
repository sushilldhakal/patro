import { useEffect, useRef, useState } from "react";
import { View, type GestureResponderEvent } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import { withAlpha } from "@vedic-patro/design-tokens";
import { haptics, useReducedMotionPref } from "@vedic-patro/ui/motion";
import { Text } from "@/components/ui/Text";
import { smoothPath } from "@/components/home/smooth-path";
import { useLocale } from "@/lib/i18n";
import { useThemeColors } from "@/lib/theme-context";

export type ChartSeries = { label: string; color: string; values: number[] };

const PAD_TOP = 22;
const PAD_BOTTOM = 18;
/** The price labels' column on the right, so they never sit on the line. */
const GUTTER = 64;
const TOOLTIP_W = 150;

/**
 * The price chart of the gold/silver, forex and share pages, on react-native-svg (no native module
 * beyond the app's own, so it ships by OTA). Smooth lines with a glow and a fading fill, the change
 * over the shown days, the period's high and low marked on the line, an optional reference line (a
 * share's previous close), and a finger scrub with a floating card and a haptic tick per day. It
 * rises in when its days change; still when the reader asked for reduced motion.
 */
export function RateChart({
  labels,
  series,
  format,
  height = 220,
  baseline,
}: {
  /** One label per point (the day), oldest first. */
  labels: string[];
  series: ChartSeries[];
  format: (v: number) => string;
  height?: number;
  /** A dashed reference level, e.g. a share's previous close. */
  baseline?: number;
}) {
  const colors = useThemeColors();
  const { digits } = useLocale();
  const reduced = useReducedMotionPref();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const lastTick = useRef<number | null>(null);
  const n = labels.length;
  const first = series[0];

  // Rise in whenever the shown days change (a new range, a new currency).
  const reveal = useSharedValue(reduced ? 1 : 0);
  const dataKey = `${n}:${labels[0] ?? ""}:${labels[n - 1] ?? ""}:${first?.values[n - 1] ?? ""}`;
  useEffect(() => {
    if (reduced) {
      reveal.set(1);
      return;
    }
    reveal.set(0);
    reveal.set(withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
  }, [dataKey, reduced, reveal]);
  const revealStyle = useAnimatedStyle(() => ({
    opacity: reveal.get(),
    transform: [{ translateY: (1 - reveal.get()) * 10 }, { scaleY: 0.92 + 0.08 * reveal.get() }],
  }));

  const all = series.flatMap((s) => s.values).filter(Number.isFinite);
  if (n === 0 || all.length === 0 || !first) return null;

  const levels = baseline !== undefined && Number.isFinite(baseline) ? [...all, baseline] : all;
  const lo = Math.min(...levels);
  const hi = Math.max(...levels);
  const span = hi - lo || Math.max(1, Math.abs(hi) * 0.01);
  const min = lo - span * 0.1;
  const max = hi + span * 0.1;
  const plotH = height - PAD_TOP - PAD_BOTTOM;
  const plotW = Math.max(1, width - GUTTER);
  const x = (i: number) => (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => PAD_TOP + (1 - (v - min) / (max - min)) * plotH;
  const line = (values: number[]) => smoothPath(values.map((v, i) => [x(i), y(v)]));
  const grid = [0, 1, 2, 3].map((k) => hi - ((hi - lo) * k) / 3);

  const pick = (e: GestureResponderEvent) => {
    if (width <= 0) return;
    const i = n === 1 ? 0 : Math.round((Math.min(Math.max(0, e.nativeEvent.locationX), plotW) / plotW) * (n - 1));
    const at = Math.max(0, Math.min(n - 1, i));
    if (at !== lastTick.current) {
      lastTick.current = at;
      haptics.tick();
    }
    setActive(at);
  };
  const release = () => {
    lastTick.current = null;
    setActive(null);
  };
  const shown = active ?? n - 1;

  // Change from the first shown day to the shown one (the latest, or the scrubbed day).
  const start = first.values[0]!;
  const delta = first.values[shown]! - start;
  const pct = start ? (delta / start) * 100 : 0;
  const deltaTone = delta === 0 ? colors.mutedForeground : delta > 0 ? colors.success : colors.destructive;
  const sign = delta > 0 ? "+" : delta < 0 ? "−" : "";

  // The period's high and low on the first line, when there is room to mark them.
  const vals = first.values;
  const hiAt = vals.indexOf(Math.max(...vals));
  const loAt = vals.indexOf(Math.min(...vals));
  const marks = n > 4 && hiAt !== loAt && active === null ? [hiAt, loAt] : [];

  const tipLeft = Math.min(Math.max(0, x(shown) - TOOLTIP_W / 2), Math.max(0, plotW - TOOLTIP_W));
  const gradId = `rate-fill-${first.label.replace(/\W/g, "")}`;

  return (
    <View className="gap-2">
      <View className="min-h-12 flex-row flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <View className="flex-row flex-wrap items-end gap-x-4">
          {series.map((s) => (
            <View key={s.label} className="gap-0.5">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                <Text className="text-xs text-muted-foreground">{s.label}</Text>
              </View>
              <Text className="text-lg font-bold tabular-nums text-foreground">{format(s.values[shown]!)}</Text>
            </View>
          ))}
        </View>
        {n > 1 ? (
          <View className="items-end">
            <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: withAlpha(deltaTone, 0.12) }}>
              <Text className="text-sm font-semibold tabular-nums" style={{ color: deltaTone }}>
                {sign}
                {format(Math.abs(delta))} ({sign}
                {digits(Math.abs(pct).toFixed(2))}%)
              </Text>
            </View>
            <Text className="mt-0.5 text-xs text-muted-foreground">{labels[shown]}</Text>
          </View>
        ) : null}
      </View>

      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={pick}
        onResponderMove={pick}
        onResponderRelease={release}
        onResponderTerminate={release}
        accessibilityLabel={series.map((s) => `${s.label} ${format(s.values[n - 1]!)}`).join(", ")}
        style={{ height }}
      >
        {width > 0 ? (
          <Animated.View style={[{ width, height }, revealStyle]}>
            <Svg width={width} height={height}>
              <Defs>
                {series.map((s, k) => (
                  <LinearGradient key={s.label} id={`${gradId}-${k}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={s.color} stopOpacity={k === 0 ? 0.32 : 0.12} />
                    <Stop offset="0.7" stopColor={s.color} stopOpacity={k === 0 ? 0.06 : 0.02} />
                    <Stop offset="1" stopColor={s.color} stopOpacity={0} />
                  </LinearGradient>
                ))}
              </Defs>
              {grid.map((g, i) => (
                <Line
                  key={i}
                  x1={0}
                  x2={plotW}
                  y1={y(g)}
                  y2={y(g)}
                  stroke={colors.border}
                  strokeDasharray={i === 0 || i === 3 ? undefined : "2 6"}
                  strokeOpacity={i === 0 || i === 3 ? 0.5 : 1}
                  strokeWidth={1}
                />
              ))}
              {baseline !== undefined && Number.isFinite(baseline) ? (
                <Line
                  x1={0}
                  x2={plotW}
                  y1={y(baseline)}
                  y2={y(baseline)}
                  stroke={colors.mutedForeground}
                  strokeDasharray="5 5"
                  strokeWidth={1}
                  strokeOpacity={0.7}
                />
              ) : null}
              {n > 1
                ? series.map((s, k) => (
                    <Path
                      key={`fill-${s.label}`}
                      d={`${line(s.values)} L${x(n - 1).toFixed(1)},${height - PAD_BOTTOM} L${x(0).toFixed(1)},${height - PAD_BOTTOM} Z`}
                      fill={`url(#${gradId}-${k})`}
                    />
                  ))
                : null}
              {n > 1
                ? series.map((s) => (
                    <Path
                      key={`glow-${s.label}`}
                      d={line(s.values)}
                      stroke={s.color}
                      strokeOpacity={0.18}
                      strokeWidth={8}
                      fill="none"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  ))
                : null}
              {n > 1
                ? series.map((s) => (
                    <Path
                      key={`line-${s.label}`}
                      d={line(s.values)}
                      stroke={s.color}
                      strokeWidth={2.5}
                      fill="none"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  ))
                : null}
              {marks.map((i) => (
                <Circle
                  key={`mark-${i}`}
                  cx={x(i)}
                  cy={y(vals[i]!)}
                  r={3.5}
                  fill={colors.card}
                  stroke={first.color}
                  strokeWidth={2}
                />
              ))}
              {active !== null ? (
                <Line
                  x1={x(active)}
                  x2={x(active)}
                  y1={PAD_TOP - 6}
                  y2={height - PAD_BOTTOM}
                  stroke={colors.mutedForeground}
                  strokeDasharray="3 4"
                  strokeWidth={1}
                />
              ) : null}
              {series.map((s) => (
                <Circle key={`halo-${s.label}`} cx={x(shown)} cy={y(s.values[shown]!)} r={10} fill={s.color} fillOpacity={0.18} />
              ))}
              {series.map((s) => (
                <Circle
                  key={`dot-${s.label}`}
                  cx={x(shown)}
                  cy={y(s.values[shown]!)}
                  r={5}
                  fill={s.color}
                  stroke={colors.card}
                  strokeWidth={2}
                />
              ))}
            </Svg>
            {marks.map((i) => (
              <Text
                key={`mark-label-${i}`}
                className="absolute text-xs font-semibold tabular-nums text-muted-foreground"
                style={{
                  top: i === hiAt ? y(vals[i]!) - 20 : y(vals[i]!) + 6,
                  left: Math.min(Math.max(0, x(i) - 40), plotW - 80),
                  width: 80,
                  textAlign: "center",
                }}
                numberOfLines={1}
              >
                {format(vals[i]!)}
              </Text>
            ))}
          </Animated.View>
        ) : null}
        {width > 0
          ? grid.map((g, i) => (
              <Text
                key={i}
                className="absolute text-xs tabular-nums text-muted-foreground"
                style={{ top: y(g) - 9, left: plotW + 6, width: GUTTER - 6 }}
                numberOfLines={1}
              >
                {format(g)}
              </Text>
            ))
          : null}
        {width > 0 && active !== null ? (
          <View
            pointerEvents="none"
            className="absolute rounded-xl border border-border bg-card px-3 py-2 shadow-md"
            style={{ top: 0, left: tipLeft, width: TOOLTIP_W }}
          >
            <Text className="text-xs text-muted-foreground" numberOfLines={1}>
              {labels[active]}
            </Text>
            {series.map((s) => (
              <View key={s.label} className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                <Text className="flex-1 text-sm font-bold tabular-nums text-foreground" numberOfLines={1}>
                  {format(s.values[active]!)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <View className="flex-row justify-between" style={{ paddingRight: GUTTER }}>
        <Text className="text-xs text-muted-foreground">{labels[0]}</Text>
        {n > 2 ? <Text className="text-xs text-muted-foreground">{labels[Math.floor((n - 1) / 2)]}</Text> : null}
        {n > 1 ? <Text className="text-xs text-muted-foreground">{labels[n - 1]}</Text> : null}
      </View>
    </View>
  );
}
