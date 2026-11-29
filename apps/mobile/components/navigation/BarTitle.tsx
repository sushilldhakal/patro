import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";

/** A page's title in the middle of its top bar's row, whatever keys sit on either side (`side`: their width). */
export function BarTitle({ title, subtitle, side = 56 }: { title: string; subtitle?: string | null; side?: number }) {
  return (
    <View pointerEvents="none" className="absolute inset-0 items-center justify-center" style={{ paddingHorizontal: side }}>
      <Text numberOfLines={1} accessibilityRole="header" className="text-center text-lg font-bold text-foreground" style={nepaliTextStyle(18)}>
        {title}
      </Text>
      {subtitle ? (
        <Text numberOfLines={1} className="text-center text-caption font-semibold text-secondary" style={nepaliTextStyle(13)}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
