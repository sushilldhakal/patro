/**
 * The layout of the app's 3D Learn pages: the 3D view pinned at the top and
 * the lessons scrolling under it, the view playing the lesson being read (the
 * website does the same on phones with a sticky view over the page scroll).
 *
 * Lessons register their place with `sectionLayout(stage)`; each must be a
 * direct child of the scroll content so its layout `y` is its offset in it.
 */
import { useCallback, useMemo, useRef, type ComponentRef, type ReactNode } from "react";
import { Pressable, ScrollView, View, useWindowDimensions, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useTranslation } from "@vedic-patro/i18n/react";
import { setLearnStageHidden, useLearnStageHidden } from "@vedic-patro/ui/sphere3d/sim/stage-visibility";
import { Ionicons } from "@/components/icons/Ionicons";
import { useThemeColors } from "@/lib/theme-context";

/** Where a lesson counts as being read: this far down the visible text. */
const READ_LINE = 0.3;

export function useLessonScroll(enter: (stage: number) => void) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const tops = useRef(new Map<number, number>());
  const view = useRef({ y: 0, h: 1, contentH: 1 });
  const enterRef = useRef(enter);
  enterRef.current = enter;
  const progress = useSharedValue(0);

  const check = useCallback(() => {
    const { y, h, contentH } = view.current;
    const line = y + h * READ_LINE;
    const sorted = [...tops.current.entries()].sort((a, b) => a[1] - b[1]);
    if (!sorted.length) return;
    let stage = sorted[0]![0];
    for (const [s, top] of sorted) if (top < line) stage = s;
    // At the very bottom the last lesson is the one being read, however short it is.
    if (y + h >= contentH - 4) stage = sorted[sorted.length - 1]![0];
    enterRef.current(stage);
    const first = sorted[0]![1];
    progress.value = Math.min(1, Math.max(0, (line - first) / Math.max(1, contentH - first - h * (1 - READ_LINE))));
  }, [progress]);

  const sectionLayout = useCallback(
    (stage: number) => (e: LayoutChangeEvent) => {
      tops.current.set(stage, e.nativeEvent.layout.y);
    },
    [],
  );

  const scrollToStage = useCallback((stage: number) => {
    const top = tops.current.get(stage);
    if (top === undefined) return;
    ref.current?.scrollTo({ y: Math.max(0, top - 8), animated: true });
  }, []);

  const scrollProps = useMemo(
    () => ({
      ref,
      scrollEventThrottle: 32,
      onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const n = e.nativeEvent;
        view.current = { y: n.contentOffset.y, h: n.layoutMeasurement.height, contentH: n.contentSize.height };
        check();
      },
      onLayout: (e: LayoutChangeEvent) => {
        view.current.h = e.nativeEvent.layout.height;
      },
      onContentSizeChange: (_w: number, h: number) => {
        view.current.contentH = h;
      },
    }),
    [check],
  );

  return { scrollProps, sectionLayout, scrollToStage, progress };
}

export type LessonScroll = ReturnType<typeof useLessonScroll>;

/** Height of the pinned 3D view: a good share of the screen, leaving room to read. */
export function useStageHeight() {
  const { height } = useWindowDimensions();
  return Math.round(Math.max(240, Math.min(height * 0.42, 460)));
}

export function StageScroll({ stage, scroll, children }: { stage: ReactNode; scroll: LessonScroll; children: ReactNode }) {
  // No className on an Animated.View here (NativeWind + Reanimated drop it): the colour sits on a plain child.
  const bar = useAnimatedStyle(() => ({ height: "100%", width: `${(scroll.progress.value * 100).toFixed(1)}%` as `${number}%` }));
  const { t } = useTranslation();
  const colors = useThemeColors();
  /* The view takes close to half the screen, so the reader can fold it to one icon (the same flag as the website's). */
  const folded = useLearnStageHidden();
  const toggle = "size-9 items-center justify-center rounded-full border border-border bg-card shadow-md active:opacity-70";
  return (
    <View className="min-h-0 flex-1">
      <View className="pb-2">
        <View className="mb-1 h-0.5 overflow-hidden rounded-full bg-muted">
          <Animated.View style={bar}>
            <View className="flex-1 bg-ill-amber70" />
          </Animated.View>
        </View>
        {folded ? (
          <View className="flex-row justify-end">
            <Pressable
              onPress={() => setLearnStageHidden(false)}
              accessibilityRole="button"
              accessibilityLabel={t("learn_page.show_animation")}
              hitSlop={8}
              className={toggle}
            >
              <Ionicons name="planet-outline" size={20} color={colors.foreground} />
            </Pressable>
          </View>
        ) : (
          <View className="gap-1">
            {/* Its own row above the view, so it never covers the view's controls; the folded icon takes the same place. */}
            <View className="flex-row justify-end">
              <Pressable
                onPress={() => setLearnStageHidden(true)}
                accessibilityRole="button"
                accessibilityLabel={t("learn_page.hide_animation")}
                hitSlop={8}
                className={toggle}
              >
                <Ionicons name="close" size={18} color={colors.foreground} />
              </Pressable>
            </View>
            {stage}
          </View>
        )}
      </View>
      <ScrollView {...scroll.scrollProps} className="flex-1" contentContainerClassName="gap-8 pb-16 pt-4" showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </View>
  );
}
