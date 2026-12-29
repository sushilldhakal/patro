"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Circle, Divider, HStack, Image, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import {
  clipped,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  offset,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/** An SF Symbol name (type only; erased before the widget runtime sees the code). */
type Sym = NonNullable<ComponentProps<typeof Image>["systemName"]>;
/**
 * "घडी" — a clock with the day's Sun (iOS):
 *  small   the BS date, the time, sunrise and sunset, the tithi
 *  medium  the date, time and tithi on the left; the Sun on its arc between sunrise and sunset on the right
 *  large   the medium widget, then the weather now, the next six hours and the next five days
 * The time is a timer from this hour's 12-hour mark with its seconds cut (WidgetKit has no ticking clock); the app
 * sends an entry each hour with the new mark and the Sun's place. Nothing from outside this function is used.
 */
const ClockWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  const dark = props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    faint: dark ? "#5E5A53" : "#C9C2B6", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
    sun: dark ? "#F2B640" : "#E0A21B", // design-ok
    teal: dark ? "#5FB8B3" : "#0E5C5E", // design-ok
  };
  const back = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : c.bg;
  const root = [containerBackground(back, "widget"), widgetURL(props.url || "vedicpatro://")];
  const family = environment.widgetFamily ?? "systemSmall";
  const up = props.sunAt != null && props.sunAt >= 0 && props.sunAt <= 1;

  const T = ({ s, size, weight, color, lines }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color?: string; lines?: number }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color ?? c.text), lineLimit(lines ?? 1), minimumScaleFactor(0.7)]}>{s}</Text>
  );
  // "H:MM" counted from the 12-hour mark, laid out whole and cut before the seconds (see PanchangaActivity's clockFrom).
  const clock = (size: number) =>
    props.clockFrom ? (
      <HStack alignment="firstTextBaseline" spacing={4}>
        <Text
          timerInterval={{ lower: new Date(props.clockFrom), upper: new Date(props.clockFrom + 14 * 3_600_000) }}
          countsDown={false}
          modifiers={[
            font({ size, weight: "semibold" }),
            monospacedDigit(),
            foregroundStyle(c.text),
            lineLimit(1),
            frame({ width: Math.round(size * 4.6), alignment: "leading" }),
            frame({ width: Math.round(size * (props.clockWide ? 2.7 : 2.1)), alignment: "leading" }),
            clipped(),
          ]}
        />
        <T s={props.clockPart ?? ""} size={Math.round(size * 0.32)} weight="semibold" color={c.muted} />
      </HStack>
    ) : (
      <T s="--:--" size={size} weight="semibold" />
    );
  const dateLine = `${props.weekday} · ${props.month} ${props.day}`;
  const tithi = props.tithiFull || props.tithi;
  const sunRow = (size: number) =>
    props.sunrise ? (
      <HStack spacing={10}>
        <HStack spacing={3}>
          <Image systemName="sunrise.fill" size={size} color={c.sun} />
          <T s={props.sunrise} size={size} weight="medium" color={c.muted} />
        </HStack>
        <HStack spacing={3}>
          <Image systemName="sunset.fill" size={size} color={c.sun} />
          <T s={props.sunset} size={size} weight="medium" color={c.muted} />
        </HStack>
      </HStack>
    ) : null;

  // The Sun's arc: dots on a half circle over the horizon, the Sun where it is now (the Moon at the bottom by night).
  const arc = (r: number) => {
    const dots = Array.from({ length: 13 }, (_, k) => Math.PI * (k / 12));
    const at = (theta: number) => ({ x: -r * Math.cos(theta), y: r / 2 - r * Math.sin(theta) });
    const sun = at(Math.PI * Math.min(Math.max(props.sunAt ?? 0, 0), 1));
    return (
      <ZStack modifiers={[frame({ width: r * 2 + 16, height: r + 16 })]}>
        <Divider modifiers={[frame({ width: r * 2 + 12 }), offset({ y: r / 2 })]} />
        {dots.map((theta, k) => {
          const p = at(theta);
          return <Circle key={k} modifiers={[foregroundStyle(c.faint), frame({ width: 3, height: 3 }), offset({ x: p.x, y: p.y })]} />;
        })}
        {up ? (
          <Image systemName="sun.max.fill" size={15} color={c.sun} modifiers={[offset({ x: sun.x, y: sun.y })]} />
        ) : (
          <Image systemName="moon.fill" size={13} color={c.muted} modifiers={[offset({ y: r / 2 - 9 })]} />
        )}
      </ZStack>
    );
  };

  if (family === "systemSmall") {
    return (
      <VStack alignment="leading" spacing={2} modifiers={root}>
        <T s={dateLine} size={12} weight="semibold" color={c.red} />
        {clock(36)}
        <Spacer />
        {sunRow(11)}
        <T s={tithi} size={12} color={c.muted} />
      </VStack>
    );
  }

  const top = (
    <HStack alignment="center">
      <VStack alignment="leading" spacing={2}>
        <T s={dateLine} size={13} weight="semibold" color={c.red} />
        {clock(40)}
        <T s={tithi} size={13} color={c.muted} lines={2} />
      </VStack>
      <Spacer />
      <VStack spacing={4}>
        {props.sunrise ? arc(52) : null}
        {sunRow(11)}
      </VStack>
    </HStack>
  );

  const w = props.weather;
  if (family === "systemMedium" || !w) {
    return (
      <VStack alignment="leading" modifiers={root}>
        <Spacer />
        {top}
        <Spacer />
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={12} modifiers={root}>
      {top}
      <Divider />
      <HStack spacing={8}>
        <Image systemName={w.sym as Sym} size={22} color={c.teal} />
        <T s={w.temp} size={22} weight="semibold" />
        <VStack alignment="leading" spacing={0}>
          <T s={w.label} size={13} weight="semibold" />
          <T s={`${w.place}  ↑${w.hi} ↓${w.lo}`} size={12} color={c.muted} />
        </VStack>
        <Spacer />
      </HStack>
      <HStack spacing={0}>
        {w.hours.map((h, i) => (
          <VStack key={i} spacing={4} modifiers={[frame({ maxWidth: 1000 })]}>
            <T s={h.t} size={11} weight="medium" color={c.muted} />
            <Image systemName={h.sym as Sym} size={16} color={c.teal} />
            <T s={h.c} size={13} weight="semibold" />
          </VStack>
        ))}
      </HStack>
      <Divider />
      <HStack spacing={0}>
        {w.days.map((d, i) => (
          <VStack key={i} spacing={4} modifiers={[frame({ maxWidth: 1000 })]}>
            <T s={d.d} size={12} weight="semibold" />
            <Image systemName={d.sym as Sym} size={16} color={c.teal} />
            <T s={`${d.hi} ${d.lo}`} size={11} color={c.muted} />
          </VStack>
        ))}
      </HStack>
      <Spacer />
    </VStack>
  );
};

export default createWidget("ClockWidget", ClockWidget, EMPTY_WIDGET_PROPS);
