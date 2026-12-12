import type { ComponentRef } from "react";
import { useZoomScrollLocked } from "@vedic-patro/ui/kit/panchanga";
import type { RefObject } from "react";
import { ScrollView, View } from "react-native";
import { PageBackBar } from "@/components/navigation/PageBackBar";
import { Text } from "@/components/ui/Text";
import { useHeaderHasBack } from "@/lib/header-back";
import { useScrollToTopOnRouteChange } from "@/lib/page-scroll";
import { PageScrollView } from "@/components/ui/PageScrollView";
import { Reveal } from "@/components/ui/Reveal";
import { ScrollHero } from "@/components/ui/ScrollHero";
import { SiteFooter } from "@/components/branding/SiteFooter";
import { RelatedPageLinks } from "@/components/related/RelatedPageLinks";
import { useInPanchangaTabsShell, usePanchangaTabsShellScrollHost } from "@/components/panchanga/PanchangaTabsShell";
import {
  useNavBottomPadding,
  PAGE_HORIZONTAL_PADDING,
  PAGE_HORIZONTAL_PADDING_WIDE,
  pageTopPadding,
} from "@/lib/mobile-nav";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useBreakpoint } from "@/lib/responsive";
import { useDeferredMount } from "@/lib/use-deferred-mount";
import { spec } from "@vedic-patro/design-tokens";
import { shellClasses } from "@vedic-patro/design-tokens/classes/shell-classes";
import { SkyApproximateNotice } from "@vedic-patro/ui/kit/shell";
import { cn } from "@vedic-patro/design-tokens/cn";
import { usePageRefreshControl } from "@/components/ui/PageRefreshControl";

export function AppShell({
  title,
  subtitle,
  children,
  headerRight,
  scroll = true,
  showHeader = true,
  scrollRef,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  headerRight?: React.ReactNode;
  scroll?: boolean;
  showHeader?: boolean;
  /** Exposes the internal ScrollView for callers that need to scroll to a
   *  measured child (e.g. a chapter jump-list on a merged Learn page). */
  scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
  /** @deprecated Sidebar comes from `PanchangaTabsShell` for shell routes. */
  panchangaSidebar?: boolean;
}) {
  const { isTablet, isCompact } = useBreakpoint();
  const navBottom = useNavBottomPadding(isTablet);
  const pageScrollRef = useScrollToTopOnRouteChange();
  const refreshControl = usePageRefreshControl();
  const zoomLocked = useZoomScrollLocked();
  const inShell = useInPanchangaTabsShell();
  const shellScrollHost = usePanchangaTabsShellScrollHost();
  /* A tab switch or push waits for the new screen's whole first render before
     anything moves, so a heavy page felt like a frozen tap. The frame (padding,
     header) draws at once and the page body mounts right after it. */
  const bodyReady = useDeferredMount();
  const body = bodyReady ? (
    <>
      <SkyApproximateNotice />
      {children}
    </>
  ) : null;
  const pagePadH = inShell ? 0 : isCompact ? PAGE_HORIZONTAL_PADDING : PAGE_HORIZONTAL_PADDING_WIDE;
  const pagePadTop = inShell ? 0 : pageTopPadding(isCompact);
  // In the app the title sits in the top bar with the back key; only the line under it stays in the page.
  const headerHasBack = useHeaderHasBack();
  const backBar = showHeader && headerHasBack ? <PageBackBar title={title} fallback="/" /> : null;
  const header = showHeader && (!headerHasBack || subtitle || headerRight) ? (
    <View className={cn("flex-row", shellClasses.pageHeaderRow)}>
      <View className="min-w-0 flex-1">
        {headerHasBack ? null : (
          <Text className={spec.pageTitle} style={nepaliTextStyle()}>
            {title}
          </Text>
        )}
        {subtitle ? (
          <Text className={spec.pageSubtitle} style={nepaliTextStyle()}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {headerRight}
    </View>
  ) : null;

  if (shellScrollHost) {
    return (
      <View className="min-h-0 w-full">
        {backBar}
        {header ? (
          <Reveal index={0}>
            <ScrollHero>{header}</ScrollHero>
          </Reveal>
        ) : null}
        {body ? <Reveal index={1}>{body}</Reveal> : null}
        {bodyReady ? (
          <Reveal index={2}>
            <RelatedPageLinks />
          </Reveal>
        ) : null}
      </View>
    );
  }

  if (!scroll) {
    return (
      <View
        className="mx-auto w-full max-w-page flex-1 bg-background"
        style={{
          paddingBottom: navBottom,
          paddingHorizontal: pagePadH,
          paddingTop: pagePadTop,
        }}
      >
        {backBar}
        {header}
        <View className="min-h-0 flex-1">{body}</View>
      </View>
    );
  }

  return (
    <PageScrollView
      scrollEnabled={!zoomLocked}
      ref={(node) => {
        if (scrollRef) scrollRef.current = node;
        pageScrollRef(node);
      }}
      className="flex-1 bg-background"
      contentContainerClassName="mx-auto w-full max-w-page"
      contentContainerStyle={{
        paddingBottom: navBottom,
        paddingHorizontal: pagePadH,
        paddingTop: pagePadTop,
      }}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
      // iOS does not resize the window for the keyboard (Android does, via
      // softwareKeyboardLayoutMode "resize"), so without this a focused field
      // low on the page — converter, password, profile forms — sat under it.
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="interactive"
      showsVerticalScrollIndicator={false}
    >
      <>
        {backBar}
        {header ? (
          <Reveal index={0}>
            <ScrollHero>{header}</ScrollHero>
          </Reveal>
        ) : null}
        {body ? <Reveal index={1}>{body}</Reveal> : null}
        {bodyReady ? (
          <Reveal index={2}>
            <RelatedPageLinks />
            <SiteFooter />
          </Reveal>
        ) : null}
      </>
    </PageScrollView>
  );
}

export { LangToggle, LanguageSwitcher } from "@/components/LanguageSwitcher";
