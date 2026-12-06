import type { ReactNode } from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "@/components/ui/Text";
import { AppNavIcon } from "@/components/icons/AppNavIcon";
import { Ionicons } from "@/components/icons/Ionicons";
import { normalizeMobilePathname } from "@/lib/mobile-nav";
import { HUBS, HUB_BAR, isHubActive } from "@/lib/nav-hubs";
import { isJoinedAway, joinedLabelKey, primaryHref } from "@/lib/joined-pages";
import { useNavPress } from "@/lib/use-nav-press";
import { useLocale } from "@/lib/i18n";
import { requestOpenMenu } from "@/lib/menu-request";
import { canSlimNav, navSideWidth, setSlimNav, type NavMode } from "@/lib/responsive";
import { useThemeColors } from "@/lib/theme-context";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { withAlpha } from "@vedic-patro/design-tokens";
import { haptics } from "@vedic-patro/ui/motion";
import { ioniconName } from "@/lib/routes";

/**
 * The fixed main menu on a big screen, in place of the floating bottom bar: a sidebar with the icon
 * and name side by side (wide window, iPad landscape), or a slim rail with the name under the icon
 * (iPad portrait). Same tabs as the bar, and "More" opens the side menu for everything else.
 */
export function AppSidebar({ mode }: { mode: Extract<NavMode, "sidebar" | "rail"> }) {
  const pathname = usePathname();
  const navPress = useNavPress();
  const { t } = useLocale();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const wide = mode === "sidebar";
  // Only a window wide enough for the full sidebar (iPad landscape) can be switched; a portrait rail stays a rail.
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const switchable = canSlimNav(windowWidth, windowHeight);
  const iconSize = wide ? 22 : 24;
  // The active hub opens under its tab with its pages as children, so a neighbour is one tap away.
  const path = normalizeMobilePathname(pathname);
  const pagePath = primaryHref(path);
  const hub = HUBS.find((h) => isHubActive(path, h.href));
  const hubLinks = hub ? hub.sections.flatMap((sec) => sec.links.filter((l) => !isJoinedAway(l.href))) : [];
  // Several links can prefix the path (/panchanga, /panchanga/year): the longest one is the page.
  const matches = (href: string) => pagePath === href.split("?")[0] || pagePath.startsWith(`${href.split("?")[0]}/`);
  const current = hubLinks.filter((l) => matches(l.href)).sort((x, y) => y.href.length - x.href.length)[0]?.href;

  const item = (key: string, label: string, icon: ReactNode, active: boolean, onPress: () => void, child = false) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      className={wide ? `flex-row items-center gap-3 rounded-xl active:opacity-70 ${child ? "px-2 py-1.5" : "px-3 py-3"}` : `items-center gap-0.5 rounded-xl px-1 active:opacity-70 ${child ? "py-1.5" : "py-2.5"}`}
      style={active ? { backgroundColor: withAlpha(colors.foreground, 0.08) } : undefined}
    >
      {icon}
      <Text
        numberOfLines={1}
        // One line, English or Nepali: a long name shrinks a little instead of breaking in two.
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        className={`${wide ? (child ? "flex-1 text-sm" : "flex-1 text-base") : (child ? "text-center text-caption" : "text-center text-caption")} font-semibold ${active ? "text-foreground" : "text-muted-foreground"}`}
        style={nepaliTextStyle()}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View
      className="border-r border-border bg-card"
      style={{ width: navSideWidth(mode), paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12, paddingLeft: insets.left }}
    >
      <ScrollView contentContainerClassName={wide ? "gap-1 px-3" : "gap-1 px-1.5"} showsVerticalScrollIndicator={false}>
        {switchable ? (
          <Pressable
            onPress={() => {
              haptics.tick();
              setSlimNav(wide);
            }}
            accessibilityRole="button"
            accessibilityLabel={t(wide ? "ui.more.collapse_menu" : "ui.more.expand_menu")}
            className={`h-9 flex-row items-center rounded-xl active:opacity-70 ${wide ? "justify-end px-3" : "justify-center"}`}
          >
            <Ionicons name={wide ? "chevron-back" : "chevron-forward"} size={20} color={colors.mutedForeground} />
          </Pressable>
        ) : null}
        {HUB_BAR.map((nav) => {
          const active = isHubActive(path, nav.href);
          const row = item(
            nav.href,
            t(nav.tabKey),
            <AppNavIcon name={nav.icon} size={iconSize} color={active ? colors.foreground : colors.mutedForeground} />,
            active,
            () => navPress(nav.href),
          );
          return nav.href === hub?.href ? (
            <View key={nav.href} className="gap-0.5">
              {row}
              <View className={wide ? "ml-6 gap-0.5 border-l border-border pl-2" : "mx-1 gap-0.5 border-t border-border pt-1"}>
              {hubLinks.map((l) =>
                item(
                  l.href,
                  t(joinedLabelKey(l.href) ?? l.labelKey),
                  l.icon ? (
                    <AppNavIcon name={l.icon} size={iconSize - 7} color={current === l.href ? colors.foreground : colors.mutedForeground} />
                  ) : (
                    <Ionicons name={ioniconName(l.ion)} size={iconSize - 7} color={current === l.href ? colors.foreground : colors.mutedForeground} />
                  ),
                  current === l.href,
                  () => navPress(l.href),
                  true,
                ),
              )}
              </View>
              <View className="mx-2 my-2 h-px bg-border" />
            </View>
          ) : (
            row
          );
        })}
        {item(
          "more",
          t("ui.more.more"),
          <Ionicons name="grid-outline" size={iconSize} color={colors.mutedForeground} />,
          false,
          () => {
            haptics.tick();
            requestOpenMenu();
          },
        )}
      </ScrollView>
    </View>
  );
}
