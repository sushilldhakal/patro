"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Divider, HStack, Image, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, widgetURL } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/** An SF Symbol name (type only; erased before the widget runtime sees the code). */
type Sym = NonNullable<ComponentProps<typeof Image>["systemName"]>;
/**
 * "मौसम" — the weather (iOS) on a sky that follows the Sun (light paper: always day, dark: always night):
 *  small   the place, the temperature, the sky and today's high and low
 *  medium  the same in a row, then the next six hours
 *  large   the medium widget, then the next five days
 * The app sends an entry each hour, so "now" moves on with the app closed. Nothing from outside this function is used.
 */
const WeatherWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  const w = props.weather;
  const up = props.sunAt != null && props.sunAt >= 0 && props.sunAt < 1;
  const night = props.paper === "dark" || (props.paper !== "light" && !up);
  const sky = night ? ["#0F1B3D", "#2A3A6B"] : ["#2F7FD0", "#7DB9EC"]; // design-ok: the widget runtime has no theme tokens
  // On glass iOS draws the frost in the phone's light or dark: white ink only on the dark one.
  const lightGlass = props.backdrop === "glass" && environment.colorScheme !== "dark";
  const ink = lightGlass ? "#1F1D1A" : "#FFFFFF"; // design-ok
  const soft = lightGlass ? "#5E5A53" : night ? "#B8C2E0" : "#E1EEFB"; // design-ok
  const back = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : ({ type: "linearGradient", colors: sky, startPoint: { x: 0.5, y: 0 }, endPoint: { x: 0.5, y: 1 } } as const);
  const root = [containerBackground(back, "widget"), widgetURL(props.url || "vedicpatro://weather")];
  const family = environment.widgetFamily ?? "systemSmall";

  const T = ({ s, size, weight, color }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold" | "light"; color?: string }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color ?? ink), lineLimit(1), minimumScaleFactor(0.7)]}>{s}</Text>
  );
  const hiLo = w && (w.hi || w.lo) ? `↑${w.hi}  ↓${w.lo}` : "";

  if (!w) {
    return (
      <VStack alignment="leading" modifiers={root}>
        <T s="Vedic Patro" size={13} weight="semibold" />
        <Spacer />
        <T s="—" size={36} weight="light" />
      </VStack>
    );
  }

  const hours = (
    <HStack spacing={0}>
      {w.hours.map((h, i) => (
        <VStack key={i} spacing={3} modifiers={[frame({ maxWidth: 1000 })]}>
          <T s={h.t} size={11} weight="medium" color={soft} />
          <Image systemName={h.sym as Sym} size={16} color={ink} />
          <T s={h.c} size={13} weight="semibold" />
        </VStack>
      ))}
    </HStack>
  );

  if (family === "systemSmall") {
    return (
      <VStack alignment="leading" spacing={2} modifiers={root}>
        <HStack>
          <T s={w.place} size={13} weight="semibold" />
          <Spacer />
          <Image systemName={w.sym as Sym} size={16} color={ink} />
        </HStack>
        <T s={w.temp} size={40} weight="light" />
        <Spacer />
        <T s={w.label} size={13} weight="semibold" />
        <T s={hiLo} size={12} color={soft} />
      </VStack>
    );
  }

  const top = (
    <HStack alignment="top">
      <VStack alignment="leading" spacing={0}>
        <T s={w.place} size={14} weight="semibold" />
        <T s={w.temp} size={family === "systemMedium" ? 30 : 36} weight="light" />
      </VStack>
      <Spacer />
      <VStack alignment="trailing" spacing={3}>
        <Image systemName={w.sym as Sym} size={20} color={ink} />
        <T s={w.label} size={13} weight="semibold" />
        <T s={hiLo} size={12} color={soft} />
      </VStack>
    </HStack>
  );

  if (family === "systemMedium" || w.days.length === 0) {
    return (
      <VStack alignment="leading" spacing={6} modifiers={root}>
        {top}
        <Spacer />
        {hours}
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={10} modifiers={root}>
      {top}
      {hours}
      <Divider />
      {w.days.map((d, i) => (
        <HStack key={i} spacing={8}>
          <Text modifiers={[font({ size: 15, weight: "semibold" }), foregroundStyle(ink), lineLimit(1), frame({ width: 52, alignment: "leading" })]}>{d.d}</Text>
          <Image systemName={d.sym as Sym} size={17} color={ink} modifiers={[frame({ width: 26 })]} />
          <Spacer />
          <T s={d.lo} size={15} color={soft} />
          <T s={d.hi} size={15} weight="semibold" />
        </HStack>
      ))}
      <Spacer />
    </VStack>
  );
};

export default createWidget("WeatherWidget", WeatherWidget, EMPTY_WIDGET_PROPS);
