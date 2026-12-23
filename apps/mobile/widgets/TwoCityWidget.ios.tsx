"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { HStack, Image, Rectangle, RoundedRectangle, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import { clipped, containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, monospacedDigit, offset, widgetURL } from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps, type WidgetClock } from "./today-widget-props";

/**
 * "दुई सहरको पात्रो" — your next entries in your time and a second city's (iOS, medium):
 * the second city's name, its hours from yours and its time; a ruler of the next twelve hours with your hours over
 * it and the city's under it, a red mark at now; then your next two entries in the coming two days.
 * The app sends an entry at each city's hour; the minutes are a timer cut down to "MM", as in the Clock widget.
 * Nothing from outside this function is used.
 */
const TwoCityWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  // Glass is drawn by iOS in the phone's own light or dark, so the ink follows the phone there, not the paper pick.
  const dark = props.backdrop === "glass" ? environment.colorScheme === "dark" : props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    rim: dark ? "#FFFFFF1A" : "#0000000F", // design-ok
    tick: dark ? "#FFFFFF59" : "#00000040", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
    teal: dark ? "#5FB8B3" : "#0E5C5E", // design-ok
  };
  const back = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : c.bg;
  const root = [containerBackground(back, "widget"), widgetURL(props.url || "vedicpatro://")];

  const T = ({ s, size, weight, color }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color: string }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color), lineLimit(1), minimumScaleFactor(0.6)]}>{s}</Text>
  );
  const time = (k: WidgetClock, size: number) => {
    const h = Number(k.hour);
    return (
      <HStack spacing={0}>
        <Text modifiers={[font({ size, weight: "semibold" }), monospacedDigit(), foregroundStyle(c.text), lineLimit(1)]}>{`${k.hour.padStart(2, "0")}:`}</Text>
        <Text
          timerInterval={{ lower: new Date(k.from + (h - 10) * 3_600_000), upper: new Date(k.from + (h + 4) * 3_600_000) }}
          countsDown={false}
          modifiers={[
            font({ size, weight: "semibold" }),
            monospacedDigit(),
            foregroundStyle(c.text),
            lineLimit(1),
            frame({ width: Math.round(size * 4.6), alignment: "leading" }),
            frame({ width: Math.round(size * 2.7), alignment: "leading" }),
            clipped(),
            frame({ width: Math.round(size * 1.2), alignment: "trailing" }),
            clipped(),
          ]}
        />
      </HStack>
    );
  };
  const [me, there] = props.clocks ?? [];
  if (!me || !there) {
    return (
      <VStack alignment="leading" modifiers={root}>
        <T s={props.weekday} size={13} weight="semibold" color={c.muted} />
        <T s={`${props.month} ${props.day}`} size={15} weight="semibold" color={c.text} />
        <Spacer />
      </VStack>
    );
  }
  // The ruler: twelve hours from now's hour, a label every three hours (a quarter of the width each; the last
  // quarter holds the city's name).
  const W = 300;
  const q = W / 4;
  const scale = (k: WidgetClock, bold: boolean) => (
    <HStack spacing={0} modifiers={[frame({ width: W })]}>
      {(k.marks ?? []).slice(0, 3).map((m, i) => (
        <Text key={i} modifiers={[font({ size: 12, weight: bold ? "medium" : "regular" }), monospacedDigit(), foregroundStyle(bold ? c.text : c.muted), lineLimit(1), frame({ width: q, alignment: "leading" })]}>
          {m}
        </Text>
      ))}
    </HStack>
  );
  const name = (s: string) => (
    <HStack modifiers={[frame({ width: W })]}>
      <Spacer />
      <T s={s} size={12} color={c.muted} />
    </HStack>
  );
  const items = props.agenda.flatMap((d) => d.items.map((it) => ({ ...it, day: d.title }))).slice(0, 2);
  return (
    <VStack alignment="leading" spacing={5} modifiers={root}>
      <HStack alignment="firstTextBaseline" spacing={6}>
        <T s={there.label} size={17} weight="medium" color={c.text} />
        <T s={there.rel ?? ""} size={12} color={c.muted} />
        <Spacer />
        {time(there, 20)}
      </HStack>
      <ZStack modifiers={[frame({ width: W, height: 16 })]}>
        {scale(me, true)}
        {name(me.label)}
      </ZStack>
      <ZStack modifiers={[frame({ width: W, height: 16 })]}>
        <RoundedRectangle cornerRadius={3} modifiers={[foregroundStyle(c.rim), frame({ width: W, height: 14 })]} />
        {Array.from({ length: 12 }, (_, i) => (
          <Rectangle key={i} modifiers={[foregroundStyle(c.tick), frame({ width: 1, height: i % 3 === 0 ? 8 : 4 }), offset({ x: (i / 12) * W - W / 2 + 0.5, y: 0 })]} />
        ))}
        <Rectangle modifiers={[foregroundStyle(c.red), frame({ width: 2, height: 16 }), offset({ x: 8 - W / 2, y: 0 })]} />
      </ZStack>
      <ZStack modifiers={[frame({ width: W, height: 16 })]}>
        {scale(there, false)}
        {name(there.label)}
      </ZStack>
      <Spacer />
      {items.length ? (
        items.map((it, i) => (
          <HStack key={i} spacing={6}>
            <Image systemName="calendar" size={11} color={c.teal} />
            <T s={`${it.day} ${it.time}`} size={11} color={c.muted} />
            <T s={it.title} size={12} weight="medium" color={c.text} />
            <Spacer />
          </HStack>
        ))
      ) : (
        <HStack spacing={6}>
          <Image systemName="calendar" size={12} color={c.muted} />
          <T s={props.labels.noEvents ?? ""} size={12} color={c.muted} />
          <Spacer />
        </HStack>
      )}
    </VStack>
  );
};

export default createWidget("TwoCityWidget", TwoCityWidget, EMPTY_WIDGET_PROPS);
