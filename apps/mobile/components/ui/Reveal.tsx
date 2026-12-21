import type { ReactNode } from "react";
import { Platform, View } from "react-native";
import Animated, {
  measure,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { EASE_OUT, useReducedMotionPref } from "@vedic-patro/ui/motion";
import { pageViewportH, usePageScrollY } from "@/lib/scroll-motion";
import { IS_LOW_MEMORY_DEVICE } from "@/lib/device-memory";

/** How far a block rises as it arrives. */
const RISE = 32;
/** Reduce Motion keeps a plain fade of this length. */
const REDUCED_FADE_MS = 220;
/** Blocks that arrive together follow one another by this much, up to MAX_STAGGER of them. */
const STAGGER_MS = 80;
const MAX_STAGGER = 6;
/** A block counts as in view once its top is this far above the bottom of the screen. */
const VIEW_EDGE = 56;

/**
 * Content that rises into place and fades in once: when its page first opens and — for blocks below
 * the fold — as they first scroll into view. Coming back to a page (a swipe-back, a tab switch)
 * shows it as it was, the way a native app does; replaying it on every visit was motion the user
 * paid for dozens of times a session. `index` staggers blocks that arrive together.
 *
 * It wraps its children in one view and animates only that view's opacity and translateY, so the
 * layout inside is untouched. Reduce Motion keeps the fade and drops the rise.
 */
export function Reveal({ children, index = 0 }: { children: ReactNode; index?: number }) {
  // Low-memory phones and Android show the content at once: no animated view, and no reaction (with a
  // measure) that re-runs on every scroll frame for each block — on Android that work made scrolling
  // and opening a page lag even on fast phones. Same single wrapper view, so layout doesn't change.
  if (IS_LOW_MEMORY_DEVICE || Platform.OS === "android") return <View>{children}</View>;
  return <AnimatedReveal index={index}>{children}</AnimatedReveal>;
}

function AnimatedReveal({ children, index }: { children: ReactNode; index: number }) {
  const reduced = useReducedMotionPref();
  const { scrollY, scrolls: waitsForScroll } = usePageScrollY();
  const ref = useAnimatedRef<Animated.View>();
  const progress = useSharedValue(0);
  const played = useSharedValue(false);
  const laidOut = useSharedValue(false);
  const delay = Math.min(index, MAX_STAGGER) * STAGGER_MS;
  const rise = reduced ? 0 : RISE;

  useAnimatedReaction(
    // Re-runs on this page's scroll and once on layout; does nothing after it has played.
    () => (played.get() ? -1 : scrollY.get() + (laidOut.get() ? 10_000_000 : 0)),
    () => {
      if (played.get() || !laidOut.get()) return;
      if (waitsForScroll) {
        const box = measure(ref);
        if (box !== null && box.pageY > pageViewportH.get() - VIEW_EDGE) return;
      }
      played.set(true);
      progress.set(
        withDelay(
          delay,
          withTiming(1, { duration: reduced ? REDUCED_FADE_MS : 560, easing: EASE_OUT }),
        ),
      );
    },
    // Native Reanimated tracks the closure itself and warns on a dependency list.
    Platform.OS === "web" ? [scrollY, waitsForScroll, delay, reduced] : undefined,
  );

  /* One animated style and nothing plain beside it: a `style={[plain, animated]}` array drops the plain part. */
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * rise }],
  }));

  return (
    <Animated.View ref={ref} collapsable={false} onLayout={() => laidOut.set(true)} style={style}>
      {children}
    </Animated.View>
  );
}
