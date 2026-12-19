import { View } from "react-native";
import { AppShell } from "@/components/AppShell";
import { RituSeasons } from "@/components/RituSeasons";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { usePanchangaLocation } from "@/lib/use-panchanga-location";
import { useRituScreen } from "@vedic-patro/features/ritu";

export default function RituScreen() {
  const { location } = usePanchangaLocation();
  const ritu = useRituScreen(location);

  return (
    <AppShell title="" showHeader={false}>
      {/* The seasons follow the place (hemisphere, latitude). */}
      <PageBackBar title={ritu.title} fallback="/" withPlace />
      <Text className="mb-4 text-center text-sm text-muted-foreground" style={nepaliTextStyle(14)}>
        {ritu.subtitle}
      </Text>
      <View className="mb-8">
        <RituSeasons location={location} />
      </View>
    </AppShell>
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
