import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActionSheetIOS, Animated as RNAnimated, Platform, Pressable, Share, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle } from "react-native-reanimated";
import { cssInterop } from "nativewind";
import { Text } from "@/components/ui/Text";
import { usePathname, useRouter } from "expo-router";
import { useNavPress } from "@/lib/use-nav-press";
import { AppNavIcon } from "@/components/icons/AppNavIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocale } from "@/lib/i18n";
import { FLOATING_NAV_FOLD_SHRINK, normalizeMobilePathname } from "@/lib/mobile-nav";
import type { NavIconName } from "@vedic-patro/icons";
import { IS_IPHONE_DUO } from "@/lib/iphone-duo";
import { useDuoRail } from "@/lib/duo-rail";
import { useBreakpoint, useNavMode } from "@/lib/responsive";
import { useThemeColors } from "@/lib/theme-context";
import { cn } from "@vedic-patro/design-tokens/cn";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { requireOptionalNativeModule } from "expo";
import { GlassView, isGlassEffectAPIAvailable } from "expo-glass-effect";
import { nativeShadow, radius, space, withAlpha } from "@vedic-patro/design-tokens";
import { shellClasses } from "@vedic-patro/design-tokens/classes/shell-classes";
import { CSS_EASE_OUT, DURATION, PRESS_SCALE, haptics, useReducedMotionPref } from "@vedic-patro/ui/motion";
import { Ionicons } from "@/components/icons/Ionicons";
import { requestOpenMenu } from "@/lib/menu-request";
import { pageLink } from "@/components/navigation/DuoToolbar";
import { navFold, resetNavCompact } from "@/lib/nav-compact";
import { useBarAccessoryHeight } from "@/lib/bar-accessory";
import { useTabletUi } from "@/lib/tablet-ui";
import { HUB_BAR, isHubActive } from "@/lib/nav-hubs";

/** One tab of the bar. */
type BarItem = { key: string; label: string; icon: NavIconName; active: boolean; onPress: () => void };

/**
 * What the bar shows: Home and the three hubs, the same on every page. Inner pages never swap in
 * tabs of their own (kundali, panchanga and sait keep their section switchers in the page); the hub a
 * page belongs to stays lit. The side menu ("More") reaches the rest.
 */
function useBarItems(rawPathname: string): BarItem[] {
  const navPress = useNavPress();
  const { t } = useLocale();
  const pathname = normalizeMobilePathname(rawPathname);
  return HUB_BAR.map((item) => ({
    key: item.href,
    label: t(item.tabKey),
    icon: item.icon,
    active: isHubActive(pathname, item.href),
    onPress: () => navPress(item.href),
  }));
}

const ScalePressable = cssInterop(Animated.createAnimatedComponent(Pressable), { className: "style" });

/** Full bar → icons only (lib/nav-compact.ts). */
/** Height of the row of tabs inside the pill (the pill adds 4pt above and below: 60pt full, 46pt folded, like the
 *  reference bar). */
const TABS_HEIGHT = 56;
const TABS_HEIGHT_COMPACT = TABS_HEIGHT - FLOATING_NAV_FOLD_SHRINK;
/** How far in from each side the tab pill draws when folded, so it reads as a shorter capsule (about 80% wide). */
const GROUP_INSET_COMPACT = 40;
const LABEL_MAX_HEIGHT = 16;
/** iOS 26+ draws the bar as Liquid Glass (the page shows through, blurred); elsewhere it is the solid card. */
// Checked only when the build has the glass module: the check throws in a build made before it was added.
const GLASS = Platform.OS === "ios" && requireOptionalNativeModule("ExpoGlassEffect") != null && isGlassEffectAPIAvailable();

/**
 * The bottom bar, the same on every phone, tablet and Android, and on the iPhone Duo in portrait:
 * the tabs across the bottom (a highlight slides to the current one), with search and place as round buttons
 * stacked on the right just above it ("…" too on the Duo; "+" is at the header's top right everywhere); home, panchanga, daily transit and the profile; place on
 * the right ("…" too on the Duo). Settings are inside the profile page. On the Duo in landscape and folded the side rail carries all of it.
 */
export function FloatingNavBar({ duoPortrait }: { duoPortrait?: boolean } = {}) {
  const { horizontal } = useDuoRail();
  // A big screen has the fixed sidebar or rail instead (AppSidebar).
  const navMode = useNavMode();
  if (IS_IPHONE_DUO && !(duoPortrait && horizontal)) return null;
  if (navMode !== "floating") return null;
  return <FloatingNavBarView />;
}

function FloatingNavBarView() {
  const pathname = usePathname();
  const { t } = useLocale();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { isTablet } = useBreakpoint();
  const tablet = useTabletUi();
  const reduced = useReducedMotionPref();

  // Scrolling a page down folds the bar to its icons, Revolut-style; back up (or a new page) unfolds it.
  // The fold runs on the UI thread (navFold, lib/nav-compact.ts): driven from JS it stalled whenever
  // JS was busy (scrolling, a page mounting). Every bit of layout stays on plain Views with classes;
  // the Reanimated views carry only the animated style (with classes on them, iOS dropped the layout).
  useEffect(() => {
    resetNavCompact();
  }, [pathname]);
  const insetStyle = useAnimatedStyle(() => ({ marginHorizontal: navFold.value * GROUP_INSET_COMPACT }));
  const tabsHeightStyle = useAnimatedStyle(() => ({
    height: interpolate(navFold.value, [0, 1], [TABS_HEIGHT, TABS_HEIGHT_COMPACT]),
  }));

  // The highlight behind the current tab slides (springs) from tab to tab, like the system tab bar's.
  const tabs = useBarItems(pathname);
  // "More" sits in the middle of the bar and opens the side menu — the home header
  // has no menu button of its own, so this is how the menu is reached from home.
  type BarEntry = { kind: "tab"; item: BarItem } | { kind: "more" };
  const moreAt = Math.floor(tabs.length / 2);
  const entries: BarEntry[] = [
    ...tabs.slice(0, moreAt).map((item) => ({ kind: "tab" as const, item })),
    { kind: "more" as const },
    ...tabs.slice(moreAt).map((item) => ({ kind: "tab" as const, item })),
  ];
  const tabCount = entries.length;
  const [rowWidth, setRowWidth] = useState(0);
  const activeIndex = entries.findIndex((entry) => entry.kind === "tab" && entry.item.active);
  const slot = rowWidth / tabCount;
  const slide = useRef(new RNAnimated.Value(0)).current;
  const placed = useRef(false);
  useEffect(() => {
    if (activeIndex < 0 || slot === 0) return;
    const to = activeIndex * slot;
    // First placement (and Reduce Motion) jumps; later tab changes spring across.
    if (!placed.current || reduced) {
      placed.current = true;
      slide.setValue(to);
      return;
    }
    const anim = RNAnimated.spring(slide, { toValue: to, damping: 18, stiffness: 220, mass: 0.8, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [activeIndex, slot, reduced, slide]);

  /* The bar's icon size; the current tab's icon is a touch bigger, and its
     highlight rises a few points above the row with a curved top, so the tab
     in use reads as the one that is raised. */
  const iconSize = 24;
  const activeIconSize = 26;
  const renderMore = () => (
    <NavItem
      key="more"
      active={false}
      onPress={() => {
        haptics.tick();
        requestOpenMenu();
      }}
    >
      <Ionicons name="grid-outline" size={iconSize} color={colors.mutedForeground} />
      <NavLabel active={false}>
        {t("ui.more.more")}
      </NavLabel>
    </NavItem>
  );

  const renderTab = (item: BarItem) => (
    <NavItem
      key={item.key}
      active={item.active}
      onPress={item.onPress}
    >
      <AppNavIcon
        name={item.icon}
        size={item.active ? activeIconSize : iconSize}
        color={item.active ? colors.foreground : colors.mutedForeground}
      />
      <NavLabel active={item.active}>
        {item.label}
      </NavLabel>
    </NavItem>
  );

  return (
    <View
      pointerEvents="box-none"
      style={{ paddingBottom: Math.max(insets.bottom, isTablet ? 10 : 6) }}
      className={cn("absolute bottom-0 left-0 right-0", shellClasses.navOuter, "px-4")}
    >
      {/* On the iPhone Duo only, a "…" button floats above the bar (share, reminders, rashifal).
          On a tablet the same actions sit in the top bar instead (AppHeader). The place button
          used to float here too; it lives in the header now. */}
      {!tablet && IS_IPHONE_DUO ? <FloatingActions /> : null}
      <View pointerEvents="box-none">
      <View className={shellClasses.navRow}>
      <View style={{ flex: 1, minWidth: 0 }}>
      <Animated.View style={insetStyle}>
      <View
        style={nativeShadow("md")}
        className={cn(shellClasses.navGroup, "h-auto overflow-hidden px-1 py-1.5", GLASS && "bg-transparent")}
      >
      {GLASS ? (
        <GlassView
          pointerEvents="none"
          glassEffectStyle="regular"
          style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, borderRadius: radius.pill }}
        />
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }} onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={tabsHeightStyle}>
        {/* Always drawn (hidden when no tab is current) and the row never flattened: views moving in and
            out around the tabs is what Android failed on ("child already has a parent", Sentry PATRO-14). */}
        <RNAnimated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            top: -4,
            bottom: -2,
            width: slot,
            borderRadius: radius.pill,
            backgroundColor: withAlpha(colors.foreground, activeIndex >= 0 && slot > 0 ? 0.08 : 0),
            transform: [{ translateX: slide }],
          }}
        />
        <View collapsable={false} style={{ flex: 1, flexDirection: "row", alignItems: "stretch" }}>
        {entries.map((entry) => (entry.kind === "more" ? renderMore() : renderTab(entry.item)))}
        </View>
      </Animated.View>
      </View>
      </View>
      </Animated.View>
      </View>
      </View>
      </View>
    </View>
  );
}

/** A tab's label: folds away (height and opacity) while the bar is compact. */
function NavLabel({ active, children }: { active: boolean; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({
    overflow: "hidden",
    maxHeight: interpolate(navFold.value, [0, 1], [LABEL_MAX_HEIGHT, 0]),
    opacity: interpolate(navFold.value, [0, 0.6, 1], [1, 0, 0]),
  }));
  return (
    <Animated.View style={style}>
      <Text
        numberOfLines={1}
        className={cn(
          "text-center",
          shellClasses.navLabel,
          "text-caption font-semibold",
          active ? "text-foreground" : shellClasses.navLabelIdle,
        )}
        style={nepaliTextStyle()}
      >
        {children}
      </Text>
    </Animated.View>
  );
}

/** On the iPhone Duo also "…" (share, reminders, rashifal), which its portrait top bar has no room
 *  for beside the status bar. The place button used to float here too; it lives in the header now. */
function FloatingActions() {
  const { t, lang } = useLocale();
  const accessory = useBarAccessoryHeight();
  const router = useRouter();
  const pathname = usePathname();
  const more = () => {
    const options = [t("ui.more.share_the_app"), t("ui.reminders.reminders"), t("nav.jyotish_rashifal"), t("common.cancel")];
    ActionSheetIOS.showActionSheetWithOptions({ options, cancelButtonIndex: options.length - 1 }, (index) => {
      if (index === 0) {
        void pageLink(pathname, lang).then((url) => Share.share({ message: url, url }).catch(() => {}));
      } else if (index === 1) router.push("/reminders" as never);
      else if (index === 2) router.push("/rashifal" as never);
    });
  };
  return (
    // Above the audio player when one is docked over the bar, so neither crowds the other.
    <View pointerEvents="box-none" className={shellClasses.navFabStack} style={accessory > 0 ? { marginBottom: space.sm + accessory + space.md } : undefined}>
      {IS_IPHONE_DUO ? <ActionButton icon="ellipsis-horizontal" label={t("menu_open")} onPress={more} /> : null}
    </View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
}: {
  icon: "search-outline" | "location-outline" | "add" | "ellipsis-horizontal";
  label: string;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  return (
    <View style={nativeShadow("md")} className="rounded-full">
      <Pressable
        onPress={() => {
          haptics.tick();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={4}
        className={shellClasses.navFab}
      >
        <Ionicons name={icon} size={22} color={colors.foreground} />
      </Pressable>
    </View>
  );
}

/** Press scale; the highlight behind the current tab is drawn (and slid) by the bar. */
function NavItem({
  active,
  onPress,
  children,
}: {
  active: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const reduced = useReducedMotionPref();
  const [pressed, setPressed] = useState(false);
  return (
    <ScalePressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      // Fills the row of tabs' height, so the active pill shrinks with the bar when it folds.
      className={cn(shellClasses.navTab, "h-full")}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      pressRetentionOffset={16}
      style={{
        transform: [{ scale: !reduced && pressed ? PRESS_SCALE : 1 }],
        transitionProperty: "transform",
        transitionDuration: reduced ? 0 : DURATION.fast,
        transitionTimingFunction: CSS_EASE_OUT,
      }}
    >
      {children}
    </ScalePressable>
  );
}
