import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BackHandler, ScrollView, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { interpolate, useAnimatedReaction, useAnimatedStyle, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { nativeShadow, space } from "@vedic-patro/design-tokens";
import { haptics } from "@vedic-patro/ui/motion";
import type { PlayerShellProps, PlayerSlots } from "../Player";
import { CLOSE_TIMING, OPEN_SPRING, SNAP_FRACTION, SNAP_VELOCITY, playerProgress } from "./progress";

/**
 * The full player's frame in the app: the whole screen, rising from the mini bar and following the
 * finger both ways (a pull up on the bar, a pull down on the player's top half), like a music app.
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

  // Static styles live in here too: an array of plain + animated styles lost the plain half on
  // the app (the panel collapsed to its content's height and never moved).
  const shadow = nativeShadow("lg");
  const panel = useAnimatedStyle(() => {
    const p = playerProgress.get();
    return {
      ...shadow,
      flex: 1,
      overflow: "hidden",
      transform: [{ translateY: (1 - p) * height }],
      // The corners round off as it leaves, so it reads as one card sliding down into the bar.
      borderTopLeftRadius: interpolate(p, [0.85, 1], [24, 0], "clamp"),
      borderTopRightRadius: interpolate(p, [0.85, 1], [24, 0], "clamp"),
    };
  });

  const slots = useMemo<PlayerSlots>(() => {
    const pan = Gesture.Pan()
      .activeOffsetY(8)
      .failOffsetX([-24, 24])
      .onUpdate((e) => {
        playerProgress.set(Math.min(1, Math.max(0, 1 - Math.max(0, e.translationY) / height)));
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
      Scroll: ({ children: inner }: { children: ReactNode }) => (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: space.md }} showsVerticalScrollIndicator={false}>
          {inner}
        </ScrollView>
      ),
    };
  }, [height, onClose]);

  if (!shown) return null;
  return (
    // The host sits in the root, whose box has no height of its own: top/bottom 0 there gave the
    // panel no height at all, so it takes the window's height.
    <View
      style={{ position: "absolute", left: 0, right: 0, top: 0, height, zIndex: 100 }}
      accessibilityViewIsModal
    >
      <Animated.View style={panel}>
        <View className="bg-background" style={{ flex: 1, paddingTop: insetTop, paddingBottom: insetBottom }}>
          {children(slots)}
        </View>
      </Animated.View>
    </View>
  );
}
