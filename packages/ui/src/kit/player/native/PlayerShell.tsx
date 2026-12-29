import { createContext, useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { BackHandler, ScrollView, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { interpolate, useAnimatedReaction, useAnimatedStyle, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { nativeShadow, space } from "@vedic-patro/design-tokens";
import { haptics } from "@vedic-patro/ui/motion";
import type { PlayerShellProps, PlayerSlots } from "../Player";
import { CLOSE_TIMING, OPEN_SPRING, SNAP_FRACTION, SNAP_VELOCITY, playerFrom, playerProgress } from "./progress";

/** The scrolling area and its content, so the verse sounding now can be brought into view. */
const ScrollCtx = createContext<{ scroll: RefObject<ComponentRef<typeof ScrollView> | null>; content: RefObject<ComponentRef<typeof View> | null> } | null>(null);

function Scroll({ children }: { children: ReactNode }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const content = useRef<ComponentRef<typeof View>>(null);
  const ctx = useMemo(() => ({ scroll, content }), []);
  return (
    <ScrollCtx.Provider value={ctx}>
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: space.md }} showsVerticalScrollIndicator={false}>
        <View ref={content} collapsable={false}>
          {children}
        </View>
      </ScrollView>
    </ScrollCtx.Provider>
  );
}

/** Keyed by verse, so each new verse sounding scrolls itself to the top of the list. */
function Focus({ children }: { children: ReactNode }) {
  const ctx = useContext(ScrollCtx);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const first = useRef(true);
  const bring = () => {
    const content = ctx?.content.current;
    if (!content || !ref.current) return;
    ref.current.measureLayout(content, (_x, y) => {
      ctx.scroll.current?.scrollTo({ y: Math.max(0, y - space.sm), animated: !first.current });
      first.current = false;
    });
  };
  return (
    <View ref={ref} collapsable={false} onLayout={bring}>
      {children}
    </View>
  );
}

/**
 * The full player's frame in the app: the mini bar stretching into the whole screen. Its top edge
 * rises from the bar's, the bar's teal fading into the page as the player's own content fades in,
 * and it follows the finger both ways (a pull up on the bar, a pull down on the player's top half).
 */
export function PlayerShell({ open, onClose, insetTop, insetBottom, children }: PlayerShellProps) {
  const { height } = useWindowDimensions();
  const [shown, setShown] = useState(false);

  useAnimatedReaction(
    () => playerProgress.get() > 0.001,
    (now, before) => {
      if (now !== before) scheduleOnRN(setShown, now);
    },
  );
  useEffect(() => {
    playerProgress.set(open ? withSpring(1, OPEN_SPRING) : withTiming(0, CLOSE_TIMING));
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [open, onClose]);

  // Each animated view takes one animated style holding its static keys too: an array of plain +
  // animated styles lost the plain half on the app (the panel collapsed and never moved).
  const shadow = nativeShadow("lg");
  const panel = useAnimatedStyle(() => {
    const p = playerProgress.get();
    return {
      ...shadow,
      flex: 1,
      overflow: "hidden",
      transform: [{ translateY: (1 - p) * (playerFrom.get() || height) }],
      // Square like the bar at first, rounded while it travels, square again once it fills the screen.
      borderTopLeftRadius: interpolate(p, [0, 0.2, 0.85, 1], [0, 24, 24, 0], "clamp"),
      borderTopRightRadius: interpolate(p, [0, 0.2, 0.85, 1], [0, 24, 24, 0], "clamp"),
    };
  });
  const barTint = useAnimatedStyle(() => ({
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: interpolate(playerProgress.get(), [0, 0.45], [1, 0], "clamp"),
  }));
  const content = useAnimatedStyle(() => ({ flex: 1, opacity: interpolate(playerProgress.get(), [0.25, 0.8], [0, 1], "clamp") }));

  const slots = useMemo<PlayerSlots>(() => {
    const pan = Gesture.Pan()
      .activeOffsetY(8)
      .failOffsetX([-24, 24])
      .onUpdate((e) => {
        playerProgress.set(Math.min(1, Math.max(0, 1 - Math.max(0, e.translationY) / (playerFrom.get() || height))));
      })
      .onEnd((e) => {
        if (e.translationY > height * SNAP_FRACTION || e.velocityY > SNAP_VELOCITY) {
          playerProgress.set(withTiming(0, CLOSE_TIMING));
          scheduleOnRN(haptics.tick);
          scheduleOnRN(onClose);
          return;
        }
        playerProgress.set(withSpring(1, { ...OPEN_SPRING, velocity: -e.velocityY / height }));
      });
    return {
      DragArea: ({ children: inner }: { children: ReactNode }) => (
        <GestureDetector gesture={pan}>
          <View collapsable={false}>{inner}</View>
        </GestureDetector>
      ),
      Scroll,
      Focus,
    };
  }, [height, onClose]);

  if (!shown) return null;
  return (
    // The host sits in the root, whose box has no height of its own: top/bottom 0 there gave the
    // panel no height at all, so it takes the window's height.
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, height, zIndex: 100 }} accessibilityViewIsModal>
      <Animated.View style={panel}>
        <View className="bg-background" style={{ flex: 1 }}>
          <Animated.View style={content}>
            <View style={{ flex: 1, paddingTop: insetTop, paddingBottom: insetBottom }}>{children(slots)}</View>
          </Animated.View>
          <Animated.View style={barTint} pointerEvents="none">
            <View className="bg-ill-brand-blue-pressed" style={{ flex: 1 }} />
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}
