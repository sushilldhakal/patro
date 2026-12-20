import { Stack } from "expo-router";
import { useRailPageAnimation } from "@/components/panchanga/PanchangaSplitShell";
import { useTheme } from "@/lib/theme-context";
import { screenStatusBar } from "@/lib/status-bar";

export default function DocumentsLayout() {
  const { colors, isDark } = useTheme();
  const fade = useRailPageAnimation();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { flex: 1, backgroundColor: colors.background },
        ...screenStatusBar(isDark ? "light" : "dark"),
        ...(fade ?? {}),
      }}
    />
  );
}

export { ScreenErrorBoundary as ErrorBoundary } from "@/components/ScreenErrorBoundary";
