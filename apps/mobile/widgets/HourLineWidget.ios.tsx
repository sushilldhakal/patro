"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Circle, Divider, HStack, Image, Rectangle, RoundedRectangle, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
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
  padding,
  rotationEffect,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps, type WidgetClock } from "./today-widget-props";

/** An SF Symbol name (type only; erased before the widget runtime sees the code). */
type Sym = NonNullable<ComponentProps<typeof Image>["systemName"]>;
/**
 * "समय रेखा" — the place on its side of the world with the red hour line through it (iOS):
 *  small   the globe with the red line and the place's ring, a card over it with the place, weather and time
 *  large   "Clock & map": the hour over the minutes, weekday, BS date and weather; the globe card; the place with its
 *          region and UTC offset; the Sun's height over the day with sunrise and sunset; two other cities' times
 * The minutes are a timer cut down to "MM", as in the Clock widget. Nothing from outside this function is used.
 */
const HourLineWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  // Glass is drawn by iOS in the phone's own light or dark, so the ink follows the phone there, not the paper pick.
  const dark = props.backdrop === "glass" ? environment.colorScheme === "dark" : props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    faint: dark ? "#5E5A53" : "#C9C2B6", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
    ring: dark ? "#FF6B5E55" : "#C6282840", // design-ok
    sun: dark ? "#F2B640" : "#E0A21B", // design-ok
    day: dark ? "#4A4232" : "#EDE3C6", // design-ok: the curve's daylight fill
    land: dark ? "#F3EFE8B3" : "#3A3833B3", // design-ok: the globe's land
    sea: dark ? "#FFFFFF0F" : "#0000000A", // design-ok: the map card
    card: dark ? "#F3EFE8" : "#1F1D1A", // design-ok: the small widget's card, the paper's ink turned over
    cardText: dark ? "#1F1D1A" : "#F3EFE8", // design-ok
    cardMuted: dark ? "#6E685E" : "#B5AEA3", // design-ok
  };
  const back = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : c.bg;
  const root = [containerBackground(back, "widget"), widgetURL(props.url || "vedicpatro://")];
  const family = environment.widgetFamily ?? "systemSmall";

  const T = ({ s, size, weight, color }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color?: string }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color ?? c.text), lineLimit(1), minimumScaleFactor(0.6)]}>{s}</Text>
  );
  const hour = Number(props.clockHour ?? 0);
  // The minutes: a timer from ten hours before this hour's mark ("10:MM:SS"), cut down to "MM".
  const minutes = (from: number, h: number, size: number, color: string, weight: "medium" | "semibold") => (
    <Text
      timerInterval={{ lower: new Date(from + (h - 10) * 3_600_000), upper: new Date(from + (h + 4) * 3_600_000) }}
      countsDown={false}
      modifiers={[
        font({ size, weight }),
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
  );
  const line = (k: WidgetClock, size: number, color: string) => (
    <HStack spacing={0}>
      <Text modifiers={[font({ size, weight: "medium" }), monospacedDigit(), foregroundStyle(color), lineLimit(1)]}>{`${k.hour.padStart(2, "0")}:`}</Text>
      {minutes(k.from, Number(k.hour), size, color, "medium")}
    </HStack>
  );
  const here: WidgetClock | null = props.clockFrom && hour ? { label: "", off: "", hour: String(hour), from: props.clockFrom, day: true, part: "" } : null;
  const w0 = props.weather;
  const place = props.clocks?.[0]?.label || w0?.place || "";
  // The outline globe: land drawn, sea left open (the .fill symbol cuts the land out of a disc).
  const globe = (props.globe ?? "globe.asia.australia.fill").replace(".fill", "") as Sym;
  // The globe with the red hour line through the place: arrow heads at both ends, a ring at the place.
  const map = (W: number, H: number, g: number) => (
    <ZStack modifiers={[frame({ width: W, height: H }), clipped()]}>
      <Image systemName={globe} size={g} color={c.land} modifiers={[offset({ x: 0, y: H * 0.18 })]} />
      <Rectangle modifiers={[foregroundStyle(c.red), frame({ width: 1.5, height: H })]} />
      <Image systemName="arrowtriangle.down.fill" size={7} color={c.red} modifiers={[offset({ x: 0, y: -H / 2 + 4 })]} />
      <Image systemName="arrowtriangle.up.fill" size={7} color={c.red} modifiers={[offset({ x: 0, y: H / 2 - 4 })]} />
      <Circle modifiers={[foregroundStyle(c.ring), frame({ width: 18, height: 18 }), offset({ x: 0, y: H * 0.22 })]} />
      <Circle modifiers={[foregroundStyle(c.red), frame({ width: 8, height: 8 }), offset({ x: 0, y: H * 0.22 })]} />
    </ZStack>
  );
  const tempRow = (size: number, color: string) =>
    w0 ? (
      <HStack spacing={4}>
        <T s={w0.temp} size={size} weight="medium" color={color} />
        <Image systemName={w0.sym as Sym} size={size} color={c.sun} />
      </HStack>
    ) : null;

  if (family !== "systemLarge") {
    return (
      <ZStack modifiers={root}>
        {map(160, 160, 104)}
        <VStack spacing={0}>
          <ZStack modifiers={[frame({ maxWidth: 1000, minHeight: 64, maxHeight: 64 })]}>
            <RoundedRectangle cornerRadius={14} modifiers={[foregroundStyle(c.card)]} />
            <VStack alignment="leading" spacing={0} modifiers={[padding({ horizontal: 10, vertical: 6 })]}>
              <HStack spacing={4}>
                <T s={place} size={12} color={c.cardMuted} />
                <Spacer />
                {tempRow(12, c.cardText)}
              </HStack>
              {here ? line(here, 30, c.cardText) : <T s={`${props.month} ${props.day}`} size={22} weight="medium" color={c.cardText} />}
            </VStack>
          </ZStack>
          <Spacer />
        </VStack>
      </ZStack>
    );
  }

  const curve = (W: number, H: number) => {
    const [rise, set, now] = props.sunDay ?? [0.25, 0.75, 0.5];
    const noon = (rise + set) / 2;
    const c0 = Math.cos(2 * Math.PI * (rise - noon));
    const alt = (f: number) => Math.cos(2 * Math.PI * (f - noon)) - c0;
    const hz = Math.round(H * 0.64);
    const up = (hz - 4) / Math.max(1 - c0, 0.01);
    const down = (H - hz - 3) / Math.max(1 + c0, 0.01);
    const yOf = (f: number) => {
      const a = alt(f);
      return hz - (a > 0 ? a * up : a * down);
    };
    const at = (x: number, y: number) => offset({ x: x - W / 2, y: y - H / 2 });
    const N = 72;
    const cw = W / N;
    const cols = Array.from({ length: N }, (_, i) => ({ i, y: yOf((i + 0.5) / N) }));
    const S = 56;
    const segs = Array.from({ length: S }, (_, i) => {
      const x1 = (i / S) * W;
      const x2 = ((i + 1) / S) * W;
      const y1 = yOf(i / S);
      const y2 = yOf((i + 1) / S);
      return { i, x: (x1 + x2) / 2, y: (y1 + y2) / 2, len: Math.hypot(x2 - x1, y2 - y1), deg: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, day: (y1 + y2) / 2 < hz };
    });
    const nowY = yOf(now);
    const sunUp = nowY < hz;
    return (
      <ZStack modifiers={[frame({ width: W, height: H })]}>
        {cols.map((k) =>
          k.y < hz ? (
            <Rectangle key={`f${k.i}`} modifiers={[foregroundStyle(c.day), frame({ width: cw + 0.6, height: hz - k.y }), at((k.i + 0.5) * cw, (hz + k.y) / 2)]} />
          ) : k.i % 3 === 0 ? (
            <Rectangle key={`f${k.i}`} modifiers={[foregroundStyle(c.faint), frame({ width: 1, height: Math.max(k.y - hz, 0.5) }), at((k.i + 0.5) * cw, (hz + k.y) / 2)]} />
          ) : null,
        )}
        <Rectangle modifiers={[foregroundStyle(c.faint), frame({ width: W, height: 1 }), at(W / 2, hz)]} />
        {segs.map((g) =>
          g.day || g.i % 2 === 0 ? (
            <Rectangle
              key={`o${g.i}`}
              modifiers={[foregroundStyle(g.day ? c.text : c.muted), frame({ width: g.len + (g.day ? 0.6 : 0), height: g.day ? 1.6 : 1.2 }), rotationEffect(g.deg), at(g.x, g.y)]}
            />
          ) : null,
        )}
        <Rectangle modifiers={[foregroundStyle(c.red), frame({ width: 1.5, height: H }), at(now * W, H / 2)]} />
        <Circle modifiers={[foregroundStyle(c.bg), frame({ width: 13, height: 13 }), at(now * W, nowY)]} />
        <Circle modifiers={[foregroundStyle(sunUp ? c.sun : c.muted), frame({ width: 9, height: 9 }), at(now * W, nowY)]} />
      </ZStack>
    );
  };

  const sunRow = (size: number, width: number) =>
    props.sunrise ? (
      <HStack spacing={6} modifiers={[frame({ width })]}>
        <HStack spacing={3}>
          <Image systemName="sunrise.fill" size={size} color={c.sun} />
          <T s={props.sunrise} size={size} weight="medium" color={c.muted} />
        </HStack>
        <Spacer />
        <HStack spacing={3}>
          <Image systemName="sunset.fill" size={size} color={c.sun} />
          <T s={props.sunset} size={size} weight="medium" color={c.muted} />
        </HStack>
      </HStack>
    ) : null;
  const k0 = props.clocks?.[0];
  const others = (props.clocks ?? []).slice(1, 3);
  return (
    <VStack alignment="leading" spacing={8} modifiers={root}>
      <HStack alignment="top" spacing={8}>
        <VStack alignment="leading" spacing={-11}>
          <T s={String(hour || "--").padStart(2, "0")} size={54} weight="semibold" />
          {here ? minutes(here.from, hour, 54, c.text, "semibold") : null}
        </VStack>
        <VStack alignment="leading" spacing={2} modifiers={[frame({ height: 104, alignment: "topLeading" })]}>
          <T s={props.weekday} size={14} weight="semibold" color={c.red} />
          <T s={`${props.month} ${props.day}`} size={14} weight="medium" />
          <Spacer />
          {tempRow(15, c.text)}
        </VStack>
        <Spacer />
        <ZStack modifiers={[frame({ width: 116, height: 84 })]}>
          <RoundedRectangle cornerRadius={12} modifiers={[foregroundStyle(c.sea)]} />
          {map(116, 84, 70)}
        </ZStack>
      </HStack>
      <VStack alignment="leading" spacing={1}>
        <T s={place} size={22} weight="medium" />
        <T s={[props.region, k0?.off].filter(Boolean).join(" · ")} size={13} color={c.muted} />
      </VStack>
      {props.sunDay ? (
        <VStack spacing={6}>
          {curve(300, 96)}
          {sunRow(12, 300)}
        </VStack>
      ) : (
        <Spacer />
      )}
      <Divider />
      <HStack spacing={0}>
        {others.map((k, i) => (
          <VStack key={i} spacing={2} modifiers={[frame({ maxWidth: 1000 })]}>
            <T s={k.label} size={13} color={c.muted} />
            {line(k, 17, c.text)}
          </VStack>
        ))}
      </HStack>
    </VStack>
  );
};

export default createWidget("HourLineWidget", HourLineWidget, EMPTY_WIDGET_PROPS);
