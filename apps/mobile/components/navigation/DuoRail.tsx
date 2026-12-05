import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { AppNavIcon } from "@/components/icons/AppNavIcon";
import { Ionicons } from "@/components/icons/Ionicons";
import { useLocale } from "@/lib/i18n";
import { requestOpenMenu } from "@/lib/menu-request";
import { normalizeMobilePathname } from "@/lib/mobile-nav";
import { HUB_BAR, isHubActive } from "@/lib/nav-hubs";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useDuoEdge } from "@/lib/responsive";
import { useThemeColors } from "@/lib/theme-context";
import { useNavPress } from "@/lib/use-nav-press";
import { withAlpha } from "@vedic-patro/design-tokens";
import { haptics } from "@vedic-patro/ui/motion";

/**
 * The iPhone Duo folded or in landscape: the bottom bar's five tabs (same icons, names and order) standing
 * in the column iOS keeps for the camera and status, at its foot, clear of the status above them.
 */
export function DuoRail() {
  const edge = useDuoEdge();
  const insets = useSafeAreaInsets();
  const path = normalizeMobilePathname(usePathname());
  const navPress = useNavPress();
  const { t } = useLocale();
  const colors = useThemeColors();
  if (!edge) return null;

  const item = (key: string, label: string, icon: (color: string) => ReactNode, active: boolean, onPress: () => void) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      className="items-center justify-center gap-1 rounded-full px-0.5 py-2 active:opacity-70"
      style={{ minHeight: 64, backgroundColor: withAlpha(colors.foreground, active ? 0.08 : 0) }}
    >
      {icon(active ? colors.foreground : colors.mutedForeground)}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        className={`text-center text-caption font-semibold ${active ? "text-foreground" : "text-muted-foreground"}`}
        style={nepaliTextStyle()}
      >
        {label}
      </Text>
    </Pressable>
  );
  const tabs = HUB_BAR.map((nav) =>
    item(nav.href, t(nav.tabKey), (color) => <AppNavIcon name={nav.icon} size={24} color={color} />, isHubActive(path, nav.href), () => navPress(nav.href)),
  );
  const more = item("more", t("ui.more.more"), (color) => <Ionicons name="grid-outline" size={24} color={color} />, false, () => {
    haptics.tick();
    requestOpenMenu();
  });
  const middle = Math.floor(tabs.length / 2);

  return (
    // Nearer the page than the glass, so the tabs stand right under the camera and clock.
    <View
      className={`justify-end bg-background ${edge.side === "right" ? "pl-1 pr-4" : "pl-4 pr-1"}`}
      style={{ width: edge.width, paddingBottom: Math.max(insets.bottom, 12) }}
    >
      <View className="rounded-full border border-border bg-card p-1">
        {tabs.slice(0, middle)}
        {more}
        {tabs.slice(middle)}
      </View>
    </View>
  );
}
