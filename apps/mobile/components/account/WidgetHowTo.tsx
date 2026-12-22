import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { cancelAnimation, Easing, FadeIn, FadeOut, SlideInDown, SlideOutDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { cn } from "@vedic-patro/design-tokens/cn";
import { useReducedMotionPref } from "@vedic-patro/ui/motion";
import { INK, T, WALL } from "@/components/account/WidgetFaces";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";

export type HowToWhere = "home" | "lock" | "android";

// The phone drawn in the demo, and where things sit on it (fractions of its size).
const PHONE = { w: 200, h: 410 }; // design-ok: a phone drawn at half size
const STEP_MS = 2400;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
const ICON = require("../../assets/icon.png") as number;
const C = {
  frame: "#161616", // design-ok: the phone's frame
  island: "#000000", // design-ok
  app: "#FFFFFF33", // design-ok: an app icon on the wallpaper
  sheet: "#F2F2F7", // design-ok: iOS's sheet grey
  sheetInk: "#1C1C1E", // design-ok
  sheetMuted: "#8E8E93", // design-ok
  field: "#E3E3E8", // design-ok
  blue: "#0A84FF", // design-ok: iOS's button blue
  pillLight: "#FFFFFFE6", // design-ok
  pillDark: "#00000059", // design-ok
  finger: "#FFFFFFCC", // design-ok
  slot: "#FFFFFF59", // design-ok: an empty Lock Screen widget slot
} as const;
// The phone's pieces, at the demo's half size.
const S = {
  phone: { width: PHONE.w, height: PHONE.h, borderRadius: 36, borderWidth: 8, borderColor: C.frame }, // design-ok
  island: { top: 8, width: 64, height: 18, borderRadius: 9, backgroundColor: C.island }, // design-ok
  ring: { width: 44, height: 44, borderRadius: 22, borderWidth: 3 }, // design-ok
  dot: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.finger }, // design-ok
  app: { width: 34, height: 34, borderRadius: 9, marginBottom: 14, backgroundColor: C.app }, // design-ok
  icon: { width: 26, height: 26, borderRadius: 6 }, // design-ok
  dock: { width: 32, height: 32, borderRadius: 9, backgroundColor: C.app }, // design-ok
  iconSm: { width: 22, height: 22, borderRadius: 5 }, // design-ok
  bar: { height: 8, borderRadius: 4, backgroundColor: C.field }, // design-ok
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: C.field }, // design-ok
  round: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.field }, // design-ok
  wide: { width: 90, height: 34, borderRadius: 10, backgroundColor: C.field }, // design-ok
  slotRound: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.slot }, // design-ok
  slotWide: { width: 96, height: 40, borderRadius: 12, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.slot }, // design-ok
} as const;
const CLS = {
  phone: "overflow-hidden",
  grid: "absolute left-0 right-0 flex-row flex-wrap justify-between px-5",
  pill: "absolute items-center justify-center rounded-full px-3 py-1.5",
  sheet: "absolute bottom-0 left-0 right-0 gap-2 rounded-t-3xl p-3",
  row: "flex-row items-center gap-2 rounded-xl bg-white p-2",
  num: "h-9 w-9 items-center justify-center rounded-full border",
} as const;

/** Where the finger is at each step, as fractions of the phone. */
const RING: Record<HowToWhere, [number, number][]> = {
  home: [[0.5, 0.64], [0.26, 0.13], [0.5, 0.74], [0.5, 0.9]],
  lock: [[0.5, 0.82], [0.62, 0.37], [0.6, 0.87], [0.82, 0.07]],
  android: [[0.5, 0.64], [0.5, 0.73], [0.5, 0.74], [0.3, 0.2]],
};

/** The finger: a ring that moves to each step's spot and pulses while it presses. */
function Finger({ where, step, reduced }: { where: HowToWhere; step: number; reduced: boolean }) {
  const [fx, fy] = RING[where][step] ?? [0.5, 0.5];
  const x = useSharedValue(fx * PHONE.w);
  const y = useSharedValue(fy * PHONE.h);
  const pulse = useSharedValue(1);
  useEffect(() => {
    x.set(reduced ? fx * PHONE.w : withTiming(fx * PHONE.w, { duration: 450, easing: EASE_IN_OUT }));
    y.set(reduced ? fy * PHONE.h : withTiming(fy * PHONE.h, { duration: 450, easing: EASE_IN_OUT }));
  }, [fx, fy, reduced, x, y]);
  useEffect(() => {
    if (reduced) return;
    pulse.set(withRepeat(withSequence(withTiming(0.82, { duration: 500, easing: EASE_OUT }), withTiming(1, { duration: 500, easing: EASE_OUT })), -1));
    return () => cancelAnimation(pulse);
  }, [reduced, pulse]);
  // Static keys live inside the animated style: a [plain, animated] array loses the plain half here.
  const style = useAnimatedStyle(() => ({
    position: "absolute",
    left: -22,
    top: -22,
    ...S.ring,
    borderColor: INK.full,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: pulse.get() }],
  }));
  return (
    <Animated.View style={style} pointerEvents="none">
      <View style={S.dot} />
    </Animated.View>
  );
}

/** The Home Screen's apps, jiggling while it is in edit mode; one spot can hold the added widget. */
function Apps({ jiggle, reduced, top, rows, widget }: { jiggle: boolean; reduced: boolean; top: number; rows: number; widget?: boolean }) {
  const tilt = useSharedValue(0);
  useEffect(() => {
    if (!jiggle || reduced) {
      cancelAnimation(tilt);
      tilt.set(0);
      return;
    }
    tilt.set(withRepeat(withSequence(withTiming(-2.5, { duration: 110 }), withTiming(2.5, { duration: 110 })), -1, true));
    return () => cancelAnimation(tilt);
  }, [jiggle, reduced, tilt]);
  const app = useAnimatedStyle(() => ({ ...S.app, transform: [{ rotate: `${tilt.get()}deg` }] }));
  const count = rows * 4 - (widget ? 4 : 0);
  return (
    <View className={CLS.grid} style={{ top }}>
      {widget ? (
        <Animated.View entering={FadeIn.duration(300)} className="mb-3.5 w-full flex-row items-center gap-2 rounded-2xl bg-white p-2" style={{ height: 70 }}>
          <Image source={ICON} style={S.icon} />
          <View className="gap-1">
            <View style={[S.bar, { width: 70 }]} />
            <View style={[S.bar, { width: 46 }]} />
          </View>
        </Animated.View>
      ) : null}
      {Array.from({ length: count }, (_, i) => (
        <Animated.View key={i} style={app} />
      ))}
    </View>
  );
}

/** A system button drawn on the phone, as the step shows it. */
function Pill({ label, x, y, light }: { label: string; x: number; y: number; light?: boolean }) {
  return (
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} className={CLS.pill} style={{ left: x * PHONE.w - 40, top: y * PHONE.h - 14, minWidth: 80, backgroundColor: light ? C.pillLight : C.pillDark }}>
      <T s={label} size={12} weight="semibold" color={light ? C.sheetInk : INK.full} />
    </Animated.View>
  );
}

/** The widget gallery sliding up: a search field and the app's row, or the app's widget with Add Widget. */
function Sheet({ kind, reduced }: { kind: "gallery" | "widget" | "lock"; reduced: boolean }) {
  const { t } = useLocale();
  return (
    <Animated.View entering={reduced ? FadeIn.duration(200) : SlideInDown.duration(320).easing(EASE_OUT)} exiting={reduced ? FadeOut : SlideOutDown.duration(200)} className={CLS.sheet} style={{ backgroundColor: C.sheet, height: kind === "gallery" ? 170 : kind === "lock" ? 186 : 220 }}>
      <View className="mb-1 self-center" style={S.grabber} />
      {kind === "widget" ? (
        <>
          <View className="flex-1 items-center justify-center">
            <View className="items-start justify-between rounded-2xl bg-white p-2.5" style={{ width: 96, height: 96 }}>
              <Image source={ICON} style={S.iconSm} />
              <View style={[S.bar, { width: 60 }]} />
              <View style={[S.bar, { width: 40 }]} />
            </View>
          </View>
          <View className="items-center rounded-full py-2" style={{ backgroundColor: C.blue }}>
            <T s={`+ ${t("ui.settings.sys_add")}`} size={13} weight="semibold" color={INK.full} />
          </View>
        </>
      ) : (
        <>
          <View className="rounded-lg px-2 py-1.5" style={{ backgroundColor: C.field }}>
            <T s={t("ui.settings.sys_search")} size={11} color={C.sheetMuted} />
          </View>
          <View className={CLS.row}>
            <Image source={ICON} style={S.icon} />
            <T s="Vedic Patro" size={13} weight="semibold" color={C.sheetInk} />
          </View>
          {kind === "lock" ? (
            <View className="flex-row items-center gap-2 rounded-xl bg-white p-2.5">
              <View style={S.round} />
              <View style={S.wide} />
            </View>
          ) : null}
          {kind === "lock" ? null : (
            <View className={CLS.row}>
              <View style={[S.icon, { backgroundColor: C.field }]} />
              <View style={[S.bar, { width: 70 }]} />
            </View>
          )}
        </>
      )}
    </Animated.View>
  );
}

/** The Lock Screen: the date and clock, the widget slots under it while customizing, a widget once added. */
function Lock({ step }: { step: number }) {
  const { t } = useLocale();
  return (
    <View className="absolute left-0 right-0 items-center" style={{ top: 50 }}>
      <T s="Tue 22" size={13} weight="semibold" color={INK.dim} />
      <T s="9:41" size={58} weight="bold" color={INK.full} />
      {step >= 1 ? (
        <Animated.View entering={FadeIn.duration(250)} className="mt-2 flex-row gap-2">
          <View style={S.slotRound} />
          <View className="justify-center px-2" style={[S.slotWide, step >= 3 ? { borderStyle: "solid", backgroundColor: INK.disc } : null]}>
            {step >= 3 ? <T s={t("widgets.om")} size={14} weight="semibold" color={INK.full} /> : null}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** What the phone shows at a step. */
function Screen({ where, step, reduced }: { where: HowToWhere; step: number; reduced: boolean }) {
  const { t } = useLocale();
  if (where === "lock") {
    return (
      <>
        <Lock step={step} />
        {step === 0 ? <Pill label={t("ui.settings.sys_customize")} x={0.5} y={0.82} light /> : null}
        {step === 2 ? <Sheet kind="lock" reduced={reduced} /> : null}
        {step === 3 ? <Pill label={t("ui.settings.sys_done")} x={0.82} y={0.07} light /> : null}
      </>
    );
  }
  const android = where === "android";
  return (
    <>
      <Apps jiggle={!android && step >= 1 && step <= 2} reduced={reduced} top={76} rows={4} widget={android && step === 3} />
      <View className="absolute bottom-2 left-2 right-2 flex-row justify-around rounded-3xl py-2.5" style={{ backgroundColor: C.app }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={S.dock} />
        ))}
      </View>
      {!android && (step === 1 || step === 2) ? <Pill label={t("ui.settings.sys_edit")} x={0.26} y={0.13} /> : null}
      {android && step === 1 ? <Pill label={t("ui.settings.sys_widgets")} x={0.5} y={0.73} light /> : null}
      {step === 2 ? <Sheet kind="gallery" reduced={reduced} /> : null}
      {!android && step === 3 ? <Sheet kind="widget" reduced={reduced} /> : null}
    </>
  );
}

/**
 * How to add a widget, shown: a phone acts out each step in a loop while the step's line is lit under it; a tap on
 * a step shows that one. The steps are the system's (an app can't place a widget itself).
 */
export function WidgetHowTo({ where, steps }: { where: HowToWhere; steps: string[] }) {
  const { t } = useLocale();
  const reduced = useReducedMotionPref();
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held) return;
    const id = setInterval(() => setStep((s) => (s + 1) % steps.length), STEP_MS);
    return () => clearInterval(id);
  }, [held, steps.length]);
  return (
    <View className="items-center gap-6">
      <View className={CLS.phone} style={S.phone} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <LinearGradient colors={[...WALL]} style={StyleSheet.absoluteFill} />
        <View className="absolute self-center" style={S.island} />
        <Screen where={where} step={step} reduced={reduced} />
        <Finger where={where} step={step} reduced={reduced} />
      </View>
      <View className="w-full gap-4">
        {steps.map((s, i) => {
          const on = i === step;
          return (
            <Pressable
              key={i}
              onPress={() => {
                setStep(i);
                setHeld(true);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${t("ui.settings.help_step", { n: i + 1 })}: ${s}`}
              className="flex-row items-center gap-4"
            >
              <View className={cn(CLS.num, on ? "border-foreground bg-foreground" : "border-border")}>
                <Text className={cn("text-base font-semibold", on ? "text-background" : "text-muted-foreground")}>{String(i + 1)}</Text>
              </View>
              <Text className={cn("min-w-0 flex-1 text-lg", on ? "text-foreground" : "text-muted-foreground")} style={nepaliTextStyle(17)}>
                {s}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
