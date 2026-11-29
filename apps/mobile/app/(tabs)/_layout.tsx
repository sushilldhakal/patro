import { useState } from "react";
import { Tabs, usePathname } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppHeader } from "@/components/AppHeader";
import { FloatingNavBar } from "@/components/FloatingNavBar";
import { UnloadWhenAway } from "@/components/navigation/UnloadWhenAway";
import { PanchangaTabsShell } from "@/components/panchanga/PanchangaTabsShell";
import { floatingNavTabBarHeight, normalizeMobilePathname } from "@/lib/mobile-nav";
import { requestOpenMenu } from "@/lib/menu-request";
import { useBreakpoint } from "@/lib/responsive";
import { IS_IPHONE_DUO } from "@/lib/iphone-duo";
import { DuoNativeTabs } from "@/components/navigation/DuoNativeTabs";
import { useThemeColors } from "@/lib/theme-context";
import { ChromeScopeProvider, createChromeScope } from "@/lib/chrome-scope";
import { CalculationRemount } from "@/components/navigation/CalculationRemount";

/** Width of the left-edge strip that starts the menu swipe on home, in points. */
const EDGE_SWIPE_WIDTH = 20;

/**
 * SDK 58 only draws a tab route that this layout declares. Undeclared file
 * routes stay registered, then the navigator returns nothing. The floating
 * bar is custom, so these do not add buttons — `href: null` would hide the
 * page entirely and bounce navigation back to the first tab.
 *
 * Only the floating-nav destinations are tabs. Every other page lives in the
 * root stack (app/_layout.tsx), so it pushes over these and swipes back natively.
 */
const TAB_SCREENS = ["index", "hub/panchanga", "hub/jyotish", "hub/tools"] as const;

/**
 * On home, a drag from the left edge opens the side menu. Other tabs have no edge swipe: tabs are
 * peers, not a history, so there is nothing to swipe back to (Android's back button still walks
 * the tab history, `backBehavior="history"`), and every page pushed from a tab has the native
 * stack's own interactive swipe-back.
 */
function useEdgeSwipeMenu() {
  return Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX(10)
    .failOffsetY([-40, 40])
    .onEnd((e) => {
      if (e.translationX < 60 && e.velocityX < 500) return;
      requestOpenMenu();
    });
}

/**
 * The swipe gets a strip of its own on top of the page. Attached to the whole
 * page instead, a drag at the edge landed on whatever scroll view was there
 * (a row of chips, the page itself) and that took it, so back never fired.
 */
function EdgeSwipeStrip({ bottom }: { bottom: number }) {
  const swipeMenu = useEdgeSwipeMenu();
  const here = normalizeMobilePathname(usePathname());
  if (here !== "/" && here !== "/index") return null;
  return (
    <GestureDetector gesture={swipeMenu}>
      <View
        collapsable={false}
        style={{ position: "absolute", left: 0, top: 0, bottom, width: EDGE_SWIPE_WIDTH, zIndex: 50 }}
      />
    </GestureDetector>
  );
}

function JsTabsLayout() {
  const { isTablet } = useBreakpoint();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [scope] = useState(() => createChromeScope());
  const tabBarHeight = floatingNavTabBarHeight(isTablet, insets.bottom);

  return (
    <Tabs
      backBehavior="history"
      layout={({ children, state }) => (
        <ChromeScopeProvider value={scope}>
          <View className="flex-1 bg-background" style={{ flex: 1 }}>
            <AppHeader home={state.routes[state.index]?.name === "index"} />
            <View className="min-h-0 flex-1">
              {children}
              <EdgeSwipeStrip bottom={tabBarHeight} />
            </View>
            {/* Duo: the rail lives out here, not in `tabBar`, which sits inside the padded page above
                and would be offset from the window's right edge by that padding. */}
            {IS_IPHONE_DUO ? <FloatingNavBar /> : null}
          </View>
        </ChromeScopeProvider>
      )}
      screenLayout={({ route, navigation, children }) => (
        // The hubs are light and sit under the pages opened from them: unloaded, a swipe back showed a blank page.
        <UnloadWhenAway navigation={navigation} keep={route.name !== "index"}>
          <PanchangaTabsShell routeName={route.name}>
            <CalculationRemount>{children}</CalculationRemount>
          </PanchangaTabsShell>
        </UnloadWhenAway>
      )}
      tabBar={() => (IS_IPHONE_DUO ? null : <FloatingNavBar />)}
      screenOptions={{
        headerShown: false,
        // Not frozen: a tab left for a while unloads instead (UnloadWhenAway), and a frozen tab
        // could neither render its empty stand-in nor give its memory back when unmounted.
        freezeOnBlur: false,
        // Opaque: a transparent scene lets the previous screen show through
        // (overlapping) while a newly opened tab is still mounting its content.
        sceneStyle: { backgroundColor: colors.background, flex: 1 },
        tabBarStyle: {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: IS_IPHONE_DUO ? 0 : tabBarHeight,
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0, // design-ok: hide the stock tab bar; the floating bar draws its own shadow
          shadowOpacity: 0, // design-ok: hide the stock tab bar; the floating bar draws its own shadow
        },
      }}
    >
      {TAB_SCREENS.map((name) => (
        <Tabs.Screen key={name} name={name} />
      ))}
    </Tabs>
  );
}

/** The Duo gets the system tab bar so iOS can lay it out in the vertical rail; everything else the floating bar. */
export default function TabsLayout() {
  return IS_IPHONE_DUO ? <DuoNativeTabs /> : <JsTabsLayout />;
}
