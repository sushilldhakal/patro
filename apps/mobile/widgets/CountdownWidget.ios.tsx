"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { HStack, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, widgetURL } from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/**
 * "बाँकी दिन" — the days to a day the reader picks in Widget Studio, or to the next festival (iOS):
 *  small   the days left big, the title under them, the weekday and date at the foot
 *  medium  the days left and title on the left, the weekday and date on the right
 * The app sends one entry per day (the count goes down at midnight). Nothing from outside this function is used.
 */
const CountdownWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  // Glass is drawn by iOS in the phone's own light or dark, so the ink follows the phone there, not the paper pick.
  const dark = props.backdrop === "glass" ? environment.colorScheme === "dark" : props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
  };
  const back = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : c.bg;
  const root = [containerBackground(back, "widget"), frame({ maxWidth: 1000, maxHeight: 1000, alignment: "topLeading" }), widgetURL(props.url || "vedicpatro://")];
  const small = (environment.widgetFamily ?? "systemSmall") === "systemSmall";
  const k = props.count;
  const T = ({ s, size, weight, color, lines }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color?: string; lines?: number }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color ?? c.text), lineLimit(lines ?? 1), minimumScaleFactor(0.6)]}>{s}</Text>
  );
  if (!k) {
    return (
      <VStack alignment="leading" spacing={4} modifiers={root}>
        <T s="—" size={40} weight="bold" />
        <Spacer />
        <T s={props.empty || "Vedic Patro"} size={13} color={c.muted} lines={2} />
      </VStack>
    );
  }
  const big = (
    <HStack alignment="firstTextBaseline" spacing={4}>
      <T s={k.n} size={small ? 46 : 52} weight="bold" />
      <T s={k.unit} size={small ? 17 : 19} weight="semibold" />
    </HStack>
  );
  if (small) {
    return (
      <VStack alignment="leading" spacing={2} modifiers={root}>
        {big}
        <T s={k.title} size={15} weight="semibold" lines={2} />
        <Spacer />
        {k.weekday ? <T s={k.weekday} size={12} color={c.muted} /> : null}
        {k.date ? <T s={k.date} size={14} weight="bold" color={c.red} /> : null}
      </VStack>
    );
  }
  return (
    <HStack alignment="top" spacing={12} modifiers={root}>
      <VStack alignment="leading" spacing={4}>
        {big}
        <T s={k.title} size={17} weight="semibold" lines={2} />
        <Spacer />
      </VStack>
      <Spacer />
      <VStack alignment="leading" spacing={2}>
        {k.weekday ? <T s={k.weekday} size={12} color={c.muted} /> : null}
        {k.date ? <T s={k.date} size={22} weight="bold" color={c.red} /> : null}
      </VStack>
    </HStack>
  );
};

export default createWidget("CountdownWidget", CountdownWidget, EMPTY_WIDGET_PROPS);
