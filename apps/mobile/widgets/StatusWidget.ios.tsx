"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { HStack, Image, Rectangle, RoundedRectangle, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import { clipped, containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, monospacedDigit, offset, padding, widgetURL } from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps, type WidgetClock } from "./today-widget-props";

/**
 * "सहरको दिन" — each city's time and where it is in its day (iOS):
 *  medium  two cities, each a card: a sky tile for its part of the day, its name, weekday and BS date, the time on
 *          the right, and under it the city's whole day as a bar (night, morning, working hours, evening) with a red
 *          mark at now
 *  large   "World time" and three such cards
 * The app sends an entry at each city's hour; the minutes are a timer cut down to "MM", as in the Clock widget.
 * Nothing from outside this function is used.
 */
const StatusWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  // Glass is drawn by iOS in the phone's own light or dark, so the ink follows the phone there, not the paper pick.
  const dark = props.backdrop === "glass" ? environment.colorScheme === "dark" : props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    rim: dark ? "#FFFFFF14" : "#0000000D", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
    track: dark ? "#FFFFFF33" : "#0000002E", // design-ok
  };
  // The bar's colours and the tile's sky by the part of the day: n night, m morning, w working hours, e evening.
  const BAR: Record<string, string> = { n: "#5B5FA8", m: "#E8B64A", w: "#7DB3E8", e: "#E58A5C" }; // design-ok
  const SKY: Record<string, string[]> = { n: ["#141C44", "#3A417C"], m: ["#F6C77A", "#8EC1EA"], w: ["#4F97DE", "#B6DAF5"], e: ["#F09A6B", "#5B5FA8"] }; // design-ok
  const SYM: Record<string, "moon.stars.fill" | "sunrise.fill" | "sun.max.fill" | "sunset.fill"> = { n: "moon.stars.fill", m: "sunrise.fill", w: "sun.max.fill", e: "sunset.fill" };
  const back = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : c.bg;
  const root = [containerBackground(back, "widget"), widgetURL(props.url || "vedicpatro://")];
  const family = environment.widgetFamily ?? "systemMedium";

  const T = ({ s, size, weight, color }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color: string }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color), lineLimit(1), minimumScaleFactor(0.6)]}>{s}</Text>
  );
  // A city's time on one line: its hour, then the minutes cut from a timer that reads "10:MM:SS".
  const time = (k: WidgetClock, size: number) => {
    const h = Number(k.hour);
    return (
      <HStack spacing={0}>
        <Text modifiers={[font({ size, weight: "regular" }), monospacedDigit(), foregroundStyle(c.text), lineLimit(1)]}>{`${k.hour.padStart(2, "0")}:`}</Text>
        <Text
          timerInterval={{ lower: new Date(k.from + (h - 10) * 3_600_000), upper: new Date(k.from + (h + 4) * 3_600_000) }}
          countsDown={false}
          modifiers={[
            font({ size, weight: "regular" }),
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
  const clocks = props.clocks ?? [];
  if (!clocks.length) {
    return (
      <VStack alignment="leading" modifiers={root}>
        <T s={props.weekday} size={13} weight="semibold" color={c.muted} />
        <T s={`${props.month} ${props.day}`} size={15} weight="semibold" color={c.text} />
        <Spacer />
      </VStack>
    );
  }
  const W = 282;
  const card = (k: WidgetClock, i: number, tall: number) => {
    const bar = k.bar ?? "n".repeat(24);
    const h = k.h ?? 12;
    const part = bar[h] ?? "n";
    const big = tall > 80;
    const tile = big ? 40 : 30;
    return (
      <ZStack key={i} modifiers={[frame({ maxWidth: 1000, minHeight: tall, maxHeight: tall })]}>
        <RoundedRectangle cornerRadius={16} modifiers={[foregroundStyle(c.rim)]} />
        <VStack spacing={big ? 7 : 4} modifiers={[padding({ horizontal: 10, vertical: big ? 8 : 4 })]}>
          <HStack spacing={10}>
            <ZStack modifiers={[frame({ width: tile, height: tile })]}>
              <RoundedRectangle cornerRadius={10} modifiers={[foregroundStyle({ type: "linearGradient", colors: SKY[part] ?? SKY.n!, startPoint: { x: 0.5, y: 0 }, endPoint: { x: 0.5, y: 1 } })]} />
              <Image systemName={SYM[part] ?? "moon.stars.fill"} size={big ? 18 : 14} color="#FFFFFF" />
            </ZStack>
            <VStack alignment="leading" spacing={1}>
              <T s={k.label} size={big ? 16 : 14} weight="medium" color={c.text} />
              <T s={k.date ?? k.part} size={11} color={c.muted} />
            </VStack>
            <Spacer />
            {time(k, big ? 30 : 24)}
          </HStack>
          <ZStack modifiers={[frame({ width: W, height: 8 })]}>
            <HStack spacing={0} modifiers={[frame({ width: W, height: 4 })]}>
              {bar.split("").map((x, j) => (
                <Rectangle key={j} modifiers={[foregroundStyle(BAR[x] ?? BAR.n!), frame({ width: W / 24, height: 4 })]} />
              ))}
            </HStack>
            <RoundedRectangle cornerRadius={2} modifiers={[foregroundStyle(c.red), frame({ width: 8, height: 6 }), offset({ x: ((h + 0.5) / 24) * W - W / 2, y: 0 })]} />
            <Rectangle modifiers={[foregroundStyle(c.track), frame({ width: (h / 24) * W, height: 1 }), offset({ x: ((h / 24) * W) / 2 - W / 2, y: 5 })]} />
          </ZStack>
        </VStack>
      </ZStack>
    );
  };
  if (family === "systemLarge") {
    return (
      <VStack spacing={8} modifiers={root}>
        <HStack>
          <T s={props.labels.world ?? ""} size={22} weight="medium" color={c.text} />
          <Spacer />
          <T s={`${props.month} ${props.day}`} size={13} color={c.muted} />
        </HStack>
        {clocks.slice(0, 3).map((k, i) => card(k, i, 92))}
        <Spacer />
      </VStack>
    );
  }
  return (
    <VStack spacing={5} modifiers={root}>
      {clocks.slice(0, 2).map((k, i) => card(k, i, 60))}
    </VStack>
  );
};

export default createWidget("StatusWidget", StatusWidget, EMPTY_WIDGET_PROPS);
