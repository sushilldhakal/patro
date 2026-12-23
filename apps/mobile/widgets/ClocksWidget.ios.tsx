"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { HStack, Image, RoundedRectangle, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import { clipped, containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, monospacedDigit, padding, widgetURL } from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps, type WidgetClock } from "./today-widget-props";

/**
 * "दुई घडी" — two cities' time, as cards (iOS): the reader's place on a paper card (with the weather there), the second
 * city (the Lock Screen card's pick, or the phone's own time zone) on the widget's paper.
 *  small   the first two cities stacked, each its name and time
 *  medium  a card per city (three): its offset from UTC, name, day or night, and the time on the right
 *  large   "World time" and the date, the first city on a big card, the other two under it
 * The app sends an entry at each city's hour; the minutes are a timer cut down to "MM", as in the Clock widget.
 * Nothing from outside this function is used.
 */
const ClocksWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  // Glass is drawn by iOS in the phone's own light or dark, so the ink follows the phone there, not the paper pick.
  const dark = props.backdrop === "glass" ? environment.colorScheme === "dark" : props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    rim: dark ? "#FFFFFF1F" : "#0000001A", // design-ok
    card: dark ? "#F3EFE8" : "#1F1D1A", // design-ok: the first city's card, the paper's ink turned over
    cardText: dark ? "#1F1D1A" : "#F3EFE8", // design-ok
    cardMuted: dark ? "#6E685E" : "#B5AEA3", // design-ok
    sun: dark ? "#F2B640" : "#E0A21B", // design-ok
    moon: dark ? "#E7D08A" : "#D9B44A", // design-ok
  };
  const back = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : c.bg;
  const root = [containerBackground(back, "widget"), widgetURL(props.url || "vedicpatro://")];
  const family = environment.widgetFamily ?? "systemMedium";

  const T = ({ s, size, weight, color }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color: string }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color), lineLimit(1), minimumScaleFactor(0.6)]}>{s}</Text>
  );
  // A city's time on one line: its hour, then the minutes cut from a timer that reads "10:MM:SS".
  const time = (k: WidgetClock, size: number, color: string) => {
    const h = Number(k.hour);
    return (
      <HStack spacing={0}>
        <Text modifiers={[font({ size, weight: "medium" }), monospacedDigit(), foregroundStyle(color), lineLimit(1)]}>{`${k.hour.padStart(2, "0")}:`}</Text>
        <Text
          timerInterval={{ lower: new Date(k.from + (h - 10) * 3_600_000), upper: new Date(k.from + (h + 4) * 3_600_000) }}
          countsDown={false}
          modifiers={[
            font({ size, weight: "medium" }),
            monospacedDigit(),
            foregroundStyle(color),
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
  const sky = (k: WidgetClock, size: number) => (
    <Image systemName={k.day ? "sun.max.fill" : "moon.stars.fill"} size={size} color={k.day ? c.sun : c.moon} />
  );
  const temp = (i: number) => (i === 0 && props.weather ? props.weather.temp : "");

  if (family === "systemSmall") {
    return (
      <VStack alignment="leading" spacing={10} modifiers={root}>
        {clocks.slice(0, 2).map((k, i) => (
          <VStack key={i} alignment="leading" spacing={0}>
            <HStack spacing={4}>
              <T s={k.label} size={13} weight="semibold" color={i === 0 ? c.text : c.muted} />
              {sky(k, 11)}
              <Spacer />
              <T s={k.part} size={10} color={c.muted} />
            </HStack>
            {time(k, 30, c.text)}
          </VStack>
        ))}
        <Spacer />
      </VStack>
    );
  }

  if (family === "systemLarge") {
    const [k0, ...rest] = clocks;
    return (
      <VStack spacing={8} modifiers={root}>
        <HStack>
          <T s={props.labels.world ?? ""} size={22} weight="medium" color={c.text} />
          <Spacer />
          <T s={`${props.month} ${props.day}`} size={13} color={c.muted} />
        </HStack>
        {k0 ? (
          <ZStack modifiers={[frame({ maxWidth: 1000, maxHeight: 1000 })]}>
            <RoundedRectangle cornerRadius={18} modifiers={[foregroundStyle(c.card)]} />
            <VStack alignment="leading" spacing={4} modifiers={[padding({ all: 16 })]}>
              <Spacer />
              <T s={k0.label} size={26} weight="medium" color={c.cardText} />
              <HStack spacing={6}>
                <T s={`${k0.off}  ${k0.part}`} size={12} color={c.cardMuted} />
                {temp(0) ? <T s={temp(0)} size={12} color={c.cardMuted} /> : null}
                {sky(k0, 13)}
                <Spacer />
              </HStack>
              <HStack>
                <Spacer />
                {time(k0, 46, c.cardText)}
              </HStack>
            </VStack>
          </ZStack>
        ) : null}
        {rest.map((k, i) => (
          <ZStack key={i} modifiers={[frame({ maxWidth: 1000, minHeight: 64, maxHeight: 64 })]}>
            <RoundedRectangle cornerRadius={14} modifiers={[foregroundStyle(c.rim)]} />
            <HStack modifiers={[padding({ horizontal: 14 })]}>
              <VStack alignment="leading" spacing={1}>
                <HStack spacing={5}>
                  <T s={`${k.off}  ${k.part}`} size={11} color={c.muted} />
                  {sky(k, 12)}
                </HStack>
                <T s={k.label} size={17} weight="medium" color={c.text} />
              </VStack>
              <Spacer />
              {time(k, 30, c.text)}
            </HStack>
          </ZStack>
        ))}
      </VStack>
    );
  }

  const row = (k: WidgetClock, i: number) => {
    const on = i === 0;
    const ink = on ? c.cardText : c.text;
    const soft = on ? c.cardMuted : c.muted;
    return (
      <ZStack key={i} modifiers={[frame({ maxWidth: 1000, maxHeight: 1000 })]}>
        <RoundedRectangle cornerRadius={14} modifiers={[foregroundStyle(on ? c.card : c.rim)]} />
        <HStack modifiers={[padding({ horizontal: 12, vertical: 2 })]}>
          <VStack alignment="leading" spacing={0}>
            <T s={k.off} size={9} color={soft} />
            <HStack spacing={5}>
              <T s={k.label} size={14} weight="medium" color={ink} />
              {temp(i) ? <T s={temp(i)} size={10} color={soft} /> : null}
              {sky(k, 11)}
            </HStack>
          </VStack>
          <Spacer />
          {time(k, 24, ink)}
        </HStack>
      </ZStack>
    );
  };
  return (
    <VStack spacing={4} modifiers={root}>
      {clocks.map(row)}
    </VStack>
  );
};

export default createWidget("ClocksWidget", ClocksWidget, EMPTY_WIDGET_PROPS);
