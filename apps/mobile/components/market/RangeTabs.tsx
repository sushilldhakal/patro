import { Pressable, View } from "react-native";
import type { NepseRange } from "@vedic-patro/features/home";
import { haptics } from "@vedic-patro/ui/motion";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";

/** The time-range switch under a market chart (Today, 1W … All), one pill per range. */
export function RangeTabs({
  ranges,
  value,
  onChange,
}: {
  ranges: NepseRange[];
  value: NepseRange;
  onChange: (range: NepseRange) => void;
}) {
  const { t } = useLocale();
  return (
    <View className="flex-row rounded-full border border-border bg-card p-1">
      {ranges.map((r) => {
        const on = r === value;
        return (
          <Pressable
            key={r}
            onPress={() => {
              if (on) return;
              haptics.tick();
              onChange(r);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            className={`flex-1 items-center rounded-full py-2 ${on ? "bg-secondary" : ""}`}
          >
            <Text
              className={`text-sm font-semibold ${on ? "text-secondary-foreground" : "text-muted-foreground"}`}
              numberOfLines={1}
            >
              {t(`market.range_${r}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
