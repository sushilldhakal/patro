import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import { Card } from "@/components/ui/Card";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import { cn } from "@vedic-patro/design-tokens/cn";
import { grahaClasses } from "@vedic-patro/design-tokens/classes/graha-classes";
import type { EclipseCardView } from "@vedic-patro/features/graha";

/** One eclipse — drawn from the shared card data (@vedic-patro/features/graha). */
export function EclipseCard({ card }: { card: EclipseCardView }) {
  const colors = useThemeColors();
  return (
    <Card className={cn(grahaClasses.eclipseCard, "p-0")}>
      <View className={cn("flex-row", grahaClasses.eclipseHead, card.visible ? grahaClasses.eclipseHeadVisible : grahaClasses.eclipseHeadHidden)}>
        <Text className={cn("min-w-0 flex-1", grahaClasses.eclipseType)} style={nepaliTextStyle(16)}>
          {card.type}
        </Text>
        <View className={cn(grahaClasses.eclipseBadge, card.visible ? grahaClasses.eclipseBadgeVisible : grahaClasses.eclipseBadgeHidden)}>
          <Text
            className={grahaClasses.eclipseBadgeText}
            style={{ color: card.visible ? colors.success : colors.mutedForeground, ...nepaliTextStyle(11) }}
          >
            {card.visibility}
          </Text>
        </View>
      </View>
      <View className={grahaClasses.eclipseBody}>
        {card.rows.map((row) => (
          <EclipseDetailRow key={row.label} label={row.label} value={row.value} strong={row.strong} />
        ))}
      </View>
    </Card>
  );
}

function EclipseDetailRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View className={cn("flex-row", grahaClasses.eclipseRow)}>
      <Text className={grahaClasses.eclipseLabel} style={nepaliTextStyle(13)}>
        {label}
      </Text>
      <Text className={strong ? cn(grahaClasses.eclipseValue, "font-semibold") : grahaClasses.eclipseValue}>{value}</Text>
    </View>
  );
}

export function EmptyHint({ text }: { text: string }) {
  return (
    <View className={grahaClasses.emptyHint}>
      <Text className={grahaClasses.emptyHintText}>{text}</Text>
    </View>
  );
}
