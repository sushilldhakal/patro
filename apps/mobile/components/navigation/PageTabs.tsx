import { Pressable, View } from "react-native";
import { haptics } from "@vedic-patro/ui/motion";
import { AppNavIcon } from "@/components/icons/AppNavIcon";
import { Ionicons } from "@/components/icons/Ionicons";
import { LucideNative } from "@/components/icons/LucideNative";
import { Text } from "@/components/ui/Text";
import { usePageViewMenu, type PageViewOption } from "@/lib/page-view-menu";
import { inkOn } from "@/lib/theme";
import { useThemeColors } from "@/lib/theme-context";
import { ioniconName } from "@/lib/routes";

/** A page's tabs: one pill, icon and name in each, the current one filled. The only tab design in the app. */
export function TabPill({ options }: { options: PageViewOption[] }) {
  const colors = useThemeColors();
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-full border border-border bg-card p-1">
      {options.map((o) => {
        const ink = o.active ? inkOn(colors.secondary) : colors.mutedForeground;
        return (
          <Pressable
            key={o.key}
            onPress={() => {
              if (o.active) return;
              haptics.tick();
              o.onPress();
            }}
            accessibilityRole="tab"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: o.active }}
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-1 py-2.5"
            style={{ backgroundColor: o.active ? colors.secondary : "transparent" }}
          >
            {o.icon ? (
              <LucideNative node={o.icon} size={16} color={ink} strokeWidth={2} />
            ) : o.navIcon ? (
              <AppNavIcon name={o.navIcon} size={16} color={ink} />
            ) : o.ionicon ? (
              <Ionicons name={ioniconName(o.ionicon)} size={16} color={ink} />
            ) : null}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              className="shrink text-sm font-semibold"
              style={{ color: ink }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The page's tabs, fixed under its header while the page scrolls. */
export function PageTabs({ options }: { options: PageViewOption[] }) {
  usePageViewMenu([{ key: "page-tabs", placement: "tabs", options }]);
  return null;
}
