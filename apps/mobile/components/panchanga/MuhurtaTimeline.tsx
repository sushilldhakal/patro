import { Pressable, View } from "react-native";
import type { PanchangaDay } from "@vedic-patro/api-client";

import { useMuhurtaDay, type MuhurtaDayRow } from "@vedic-patro/features/panchanga";
import { NowAccordion, type TimelinePeriod } from "@vedic-patro/ui/kit/panchanga";
import { AccordionChevron } from "./DayElementBoard";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import { TimeColumns, TimeRow } from "@vedic-patro/ui/kit/panchanga";

/**
 * The day's शुभ / अशुभ windows as one list in time order: what is on now at the top, then every
 * window from sunrise to the next sunrise, the ones already over faded, the current one marked.
 */
export function MuhurtaTimeline({
  p,
  nowMin,
  isVedicToday,
  remindLabel,
  onRemind,
}: {
  p?: PanchangaDay;
  nowMin?: number;
  isVedicToday: boolean;
  remindLabel: string;
  onRemind: (period: TimelinePeriod) => void;
}) {
  const { t } = useLocale();
  const colors = useThemeColors();
  const day = useMuhurtaDay(p, nowMin, isVedicToday);
  if (!day) return <View className="h-[320px] rounded-2xl bg-muted/40" />;

  const tone = (kind: MuhurtaDayRow["kind"]) => (kind === "shubh" ? colors.success : colors.danger);
  const period = (r: MuhurtaDayRow): TimelinePeriod => ({ kind: r.kind, key: r.key, ne: r.ne, en: r.en, time: r.time, remindId: `${r.kind}:${r.id}:${r.key ?? ""}` });

  const summary = day.live ? (
    <View className="gap-0.5">
      {day.current.length ? (
        day.current.map((r) => (
          <View key={r.id} className="flex-row flex-wrap items-baseline gap-x-2">
            <Text className="text-sm font-bold" style={[nepaliTextStyle(), { color: tone(r.kind) }]}>
              {r.name}
            </Text>
            <Text className="font-num text-sm text-muted-foreground">{`${r.time} · ${r.left ?? ""}`}</Text>
          </View>
        ))
      ) : (
        <Text className="text-sm text-muted-foreground" style={nepaliTextStyle()}>
          {t("ui.panchanga.nothing_now")}
        </Text>
      )}
      {day.nextGood ? (
        <Text className="text-sm text-muted-foreground" style={nepaliTextStyle()}>
          {`${t("ui.panchanga.muhurta_next_good")}: `}
          <Text className="text-sm font-semibold" style={{ color: colors.success }}>{day.nextGood.name}</Text>
          {` ${day.nextGood.time}`}
        </Text>
      ) : null}
    </View>
  ) : undefined;

  return (
    <NowAccordion title={t("ui.panchanga.muhurta_day")} summary={summary} chevron={(open) => <AccordionChevron open={open} />}>
        <TimeColumns
          items={day.rows}
          render={(r) => (
            <TimeRow
              key={r.id}
              tone={r.kind === "shubh" ? "good" : "bad"}
              name={r.name}
              time={r.time}
              now={r.now}
              past={r.past}
              right={
                !r.past ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${remindLabel}: ${r.name}`}
                    onPress={() => onRemind(period(r))}
                    hitSlop={8}
                    className="size-9 items-center justify-center rounded-full active:bg-muted"
                  >
                    <Ionicons name="alarm-outline" size={20} color={tone(r.kind)} />
                  </Pressable>
                ) : undefined
              }
            />
          )}
        />
    </NowAccordion>
  );
}
