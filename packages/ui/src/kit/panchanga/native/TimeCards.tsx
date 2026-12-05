import type { ReactNode } from "react";
import { Platform, Text, View, useWindowDimensions, type TextStyle } from "react-native";
import { useColorScheme } from "nativewind";
import { illustration, withAlpha } from "@vedic-patro/design-tokens";
import { cn } from "@vedic-patro/design-tokens/cn";
import { fontFamily, mobileRoles } from "@vedic-patro/design-tokens";
import { useLocale } from "@vedic-patro/i18n/react";
import { Card } from "@vedic-patro/ui";

function nepaliTextStyle(): TextStyle {
  return { fontFamily: fontFamily.native.regular, ...(Platform.OS === "android" ? { includeFontPadding: true } : {}) };
}

/** good = शुभ (green), bad = अशुभ (red), neutral = a plain fact (a direction, a place). */
export type TimeTone = "good" | "bad" | "neutral";

/** Page width from which a card's rows sit in two columns (iPad, a phone on its side). */
const TWO_COLUMN_MIN_WIDTH = 600;

export function useToneColors() {
  const { colorScheme } = useColorScheme();
  const colors = mobileRoles(colorScheme === "dark" ? "dark" : "light");
  const tone = (k: TimeTone) => (k === "good" ? colors.success : k === "bad" ? colors.danger : colors.mutedForeground);
  const tint = (k: TimeTone, a: number) =>
    k === "neutral" ? withAlpha(colors.mutedForeground, a * 0.8) : withAlpha(k === "good" ? illustration.green40 : illustration.red57, a);
  return { tone, tint, colors };
}

/** A card of time rows: a bold title, an optional note under it, and the good / bad key. */
export function TimeCard({ title, note, legend = true, children }: { title: string; note?: string; legend?: boolean; children: ReactNode }) {
  const { t } = useLocale();
  const { tone } = useToneColors();
  return (
    <Card className="p-2">
      <View className="flex-row items-center justify-between gap-3 px-2 pb-2 pt-1">
        <View className="min-w-0 flex-1">
          <Text className="text-base font-bold text-foreground" style={nepaliTextStyle()}>
            {title}
          </Text>
          {note ? (
            <Text className="text-xs text-muted-foreground" style={nepaliTextStyle()}>
              {note}
            </Text>
          ) : null}
        </View>
        {legend ? (
          <View className="flex-row items-center gap-3">
            {(["good", "bad"] as const).map((k) => (
              <View key={k} className="flex-row items-center gap-1">
                <View className="size-2.5 rounded-full" style={{ backgroundColor: tone(k) }} />
                <Text className="text-xs text-muted-foreground" style={nepaliTextStyle()}>
                  {t(k === "good" ? "ui.panchanga.kind_good" : "ui.panchanga.kind_bad")}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      {children}
    </Card>
  );
}

/**
 * Rows in one column on a phone, two side by side when the page is wide. Filled down the first
 * column, then the second, so a list in time order still reads top to bottom.
 */
export function TimeColumns<T>({ items, render }: { items: T[]; render: (item: T) => ReactNode }) {
  const { width } = useWindowDimensions();
  if (width < TWO_COLUMN_MIN_WIDTH || items.length < 4) return <>{items.map(render)}</>;
  const half = Math.ceil(items.length / 2);
  return (
    <View className="flex-row gap-2">
      <View className="min-w-0 flex-1">{items.slice(0, half).map(render)}</View>
      <View className="min-w-0 flex-1">{items.slice(half).map(render)}</View>
    </View>
  );
}

/**
 * One row: a coloured bar for its tone, the name (and a "Now" badge while it is on), the time or
 * value under it. Rows already over are faded; `right` holds an action such as a reminder bell.
 */
export function TimeRow({
  tone: kind,
  name,
  time,
  sub,
  icon,
  now,
  past,
  right,
}: {
  tone: TimeTone;
  name: string;
  time?: string;
  sub?: string;
  icon?: ReactNode;
  now?: boolean;
  past?: boolean;
  right?: ReactNode;
}) {
  const { t } = useLocale();
  const { tone, tint } = useToneColors();
  return (
    <View
      className={cn("flex-row items-center gap-3 rounded-xl px-2 py-2.5", past && "opacity-45")}
      style={now ? { backgroundColor: tint(kind, 0.12) } : undefined}
    >
      <View className="w-1 self-stretch rounded-full" style={{ backgroundColor: tone(kind) }} />
      {icon ? <View className="shrink-0">{icon}</View> : null}
      <View className="min-w-0 flex-1">
        <View className="flex-row items-center gap-2">
          <Text className="shrink text-base font-semibold text-foreground" style={nepaliTextStyle()} numberOfLines={2}>
            {name}
          </Text>
          {now ? (
            <View className="rounded-full px-2 py-0.5" style={{ backgroundColor: tone(kind === "neutral" ? "good" : kind) }}>
              <Text className="text-xs font-bold text-white" style={nepaliTextStyle()}>
                {t("panchanga.day_cycle.now")}
              </Text>
            </View>
          ) : null}
        </View>
        {time ? <Text className="font-num text-sm text-muted-foreground">{time}</Text> : null}
        {sub ? (
          <Text className="text-sm text-muted-foreground" style={nepaliTextStyle()}>
            {sub}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
