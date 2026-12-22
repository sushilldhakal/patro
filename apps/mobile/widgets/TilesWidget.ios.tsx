"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Circle, Ellipse, HStack, Image, Rectangle, RoundedRectangle, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import {
  clipped,
  clipShape,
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
import type { ComponentProps, ReactNode } from "react";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/** An SF Symbol name (type only; erased before the widget runtime sees the code). */
type Sym = NonNullable<ComponentProps<typeof Image>["systemName"]>;
/**
 * "टाइल" — the day in tiles (iOS):
 *  small   four tiles: the weekday and BS day, the Moon and tithi, the weather now, the Sun's day with sunset
 *  medium  the four tiles, and beside them a sky tile (day or night by the Sun) with the place, the time, the BS
 *          month and the day's festival or tithi
 * The app sends an entry each hour (the time's hour, the Sun's place, that hour's weather); the minutes are a timer
 * cut down to "MM", as in the Clock widget. Nothing from outside this function is used.
 */
const TilesWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  // Glass is drawn by iOS in the phone's own light or dark, so the ink follows the phone there, not the paper pick.
  const dark = props.backdrop === "glass" ? environment.colorScheme === "dark" : props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    tile: dark ? "#FFFFFF14" : "#0000000A", // design-ok: a tile, a shade over the paper (or the glass)
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    faint: dark ? "#5E5A53" : "#C9C2B6", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
    sun: dark ? "#F2B640" : "#E0A21B", // design-ok
    day: dark ? "#4A4232" : "#EDE3C6", // design-ok
    teal: dark ? "#5FB8B3" : "#0E5C5E", // design-ok
    lit: dark ? "#F1ECDF" : "#FFFDF6", // design-ok
    shade: dark ? "#3A3833" : "#4A4740", // design-ok
  };
  const back = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : c.bg;
  const root = [containerBackground(back, "widget"), widgetURL(props.url || "vedicpatro://")];
  const family = environment.widgetFamily ?? "systemSmall";

  const T = ({ s, size, weight, color }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color?: string }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color ?? c.text), lineLimit(1), minimumScaleFactor(0.6)]}>{s}</Text>
  );
  const Tile = ({ children, fill }: { children: ReactNode; fill?: string }) => (
    <ZStack modifiers={[frame({ maxWidth: 1000, maxHeight: 1000 })]}>
      <RoundedRectangle cornerRadius={16} modifiers={[foregroundStyle(fill ?? c.tile)]} />
      {children}
    </ZStack>
  );
  const Moon = ({ e, d }: { e: number; d: number }) => {
    const k = Math.cos((e * Math.PI) / 180);
    return (
      <ZStack modifiers={[frame({ width: d, height: d }), clipShape("circle")]}>
        <Circle modifiers={[foregroundStyle(c.shade), frame({ width: d, height: d })]} />
        <Rectangle modifiers={[foregroundStyle(c.lit), frame({ width: d / 2, height: d }), offset({ x: e < 180 ? d / 4 : -d / 4, y: 0 })]} />
        <Ellipse modifiers={[foregroundStyle(k > 0 ? c.shade : c.lit), frame({ width: Math.max(Math.abs(k) * d, 0.1), height: d })]} />
      </ZStack>
    );
  };
  // The Sun's height through the local day, small: daylight filled, the outline in short segments, a red line at now.
  const curve = (W: number, H: number) => {
    const [rise, set, now] = props.sunDay ?? [0.25, 0.75, 0.5];
    const noon = (rise + set) / 2;
    const c0 = Math.cos(2 * Math.PI * (rise - noon));
    const alt = (f: number) => Math.cos(2 * Math.PI * (f - noon)) - c0;
    const hz = Math.round(H * 0.66);
    const up = (hz - 2) / Math.max(1 - c0, 0.01);
    const down = (H - hz - 2) / Math.max(1 + c0, 0.01);
    const yOf = (f: number) => {
      const a = alt(f);
      return hz - (a > 0 ? a * up : a * down);
    };
    const at = (x: number, y: number) => offset({ x: x - W / 2, y: y - H / 2 });
    const N = 32;
    const cw = W / N;
    const S = 24;
    const segs = Array.from({ length: S }, (_, i) => {
      const x1 = (i / S) * W;
      const x2 = ((i + 1) / S) * W;
      const y1 = yOf(i / S);
      const y2 = yOf((i + 1) / S);
      return { i, x: (x1 + x2) / 2, y: (y1 + y2) / 2, len: Math.hypot(x2 - x1, y2 - y1), deg: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, day: (y1 + y2) / 2 < hz };
    });
    const nowY = yOf(now);
    return (
      <ZStack modifiers={[frame({ width: W, height: H })]}>
        {Array.from({ length: N }, (_, i) => ({ i, y: yOf((i + 0.5) / N) })).map((k) =>
          k.y < hz ? <Rectangle key={`f${k.i}`} modifiers={[foregroundStyle(c.day), frame({ width: cw + 0.5, height: hz - k.y }), at((k.i + 0.5) * cw, (hz + k.y) / 2)]} /> : null,
        )}
        <Rectangle modifiers={[foregroundStyle(c.faint), frame({ width: W, height: 1 }), at(W / 2, hz)]} />
        {segs.map((g) =>
          g.day || g.i % 2 === 0 ? (
            <Rectangle key={`o${g.i}`} modifiers={[foregroundStyle(g.day ? c.text : c.muted), frame({ width: g.len + 0.4, height: g.day ? 1.3 : 1 }), rotationEffect(g.deg), at(g.x, g.y)]} />
          ) : null,
        )}
        <Rectangle modifiers={[foregroundStyle(c.red), frame({ width: 1.2, height: H }), at(now * W, H / 2)]} />
        <Circle modifiers={[foregroundStyle(nowY < hz ? c.sun : c.muted), frame({ width: 7, height: 7 }), at(now * W, nowY)]} />
      </ZStack>
    );
  };
  // The time on one line: this entry's hour, then the minutes cut from a timer (see the Clock widget).
  const hour = Number(props.clockHour ?? 0);
  const time = (size: number, color: string) =>
    props.clockFrom && hour ? (
      <HStack spacing={0}>
        <Text modifiers={[font({ size, weight: "semibold" }), monospacedDigit(), foregroundStyle(color), lineLimit(1)]}>{`${String(hour).padStart(2, "0")}:`}</Text>
        <Text
          timerInterval={{ lower: new Date(props.clockFrom + (hour - 10) * 3_600_000), upper: new Date(props.clockFrom + (hour + 4) * 3_600_000) }}
          countsDown={false}
          modifiers={[
            font({ size, weight: "semibold" }),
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
    ) : null;

  const w = props.weather;
  const moonE = props.moon?.e ?? props.cells.find((x) => x.k.includes("t"))?.m;
  const four = (
    <VStack spacing={6} modifiers={[frame({ maxWidth: 1000, maxHeight: 1000 })]}>
      <HStack spacing={6}>
        <Tile>
          <VStack spacing={0}>
            <T s={props.weekday} size={12} weight="medium" color={c.red} />
            <T s={props.day} size={32} weight="semibold" />
            <T s={props.month} size={11} color={c.muted} />
          </VStack>
        </Tile>
        <Tile>
          <VStack spacing={5}>
            {moonE != null ? <Moon e={moonE} d={30} /> : null}
            <T s={props.tithi} size={11} weight="medium" />
          </VStack>
        </Tile>
      </HStack>
      <HStack spacing={6}>
        <Tile>
          {w ? (
            <VStack spacing={3}>
              <Image systemName={w.sym as Sym} size={18} color={c.teal} />
              <T s={w.temp} size={24} weight="semibold" />
            </VStack>
          ) : (
            <VStack spacing={3}>
              <Image systemName="sunrise.fill" size={16} color={c.sun} />
              <T s={props.sunrise} size={13} weight="medium" />
            </VStack>
          )}
        </Tile>
        <Tile>
          <VStack spacing={4}>
            {props.sunDay ? curve(54, 28) : null}
            {props.sunset ? (
              <HStack spacing={2}>
                <Image systemName="sunset.fill" size={10} color={c.sun} />
                <T s={props.sunset} size={11} weight="medium" color={c.muted} />
              </HStack>
            ) : null}
          </VStack>
        </Tile>
      </HStack>
    </VStack>
  );

  if (family === "systemSmall") {
    return <VStack modifiers={root}>{four}</VStack>;
  }

  // The sky tile: the sky by day or night where the reader is, as the Weather widget paints it.
  const up = props.sunAt != null && props.sunAt >= 0 && props.sunAt < 1;
  const sky = up ? ["#2F7FD0", "#9CCBF0"] : ["#0F1B3D", "#2E3F73"]; // design-ok
  const festival = props.days[0]?.items.find((i) => i.kind === "holiday" || i.kind === "festival")?.title;
  return (
    <HStack spacing={6} modifiers={root}>
      {four}
      <ZStack modifiers={[frame({ maxWidth: 1000, maxHeight: 1000 })]}>
        <RoundedRectangle cornerRadius={16} modifiers={[foregroundStyle({ type: "linearGradient", colors: sky, startPoint: { x: 0.5, y: 0 }, endPoint: { x: 0.5, y: 1 } })]} />
        <VStack spacing={2} modifiers={[padding({ all: 10 })]}>
          <T s={w?.place || props.monthTitle} size={14} weight="semibold" color="#FFFFFF" />
          {time(26, "#FFFFFF")}
          <Spacer />
          {up ? <Image systemName="sun.max.fill" size={24} color="#FFD45C" /> : moonE != null ? <Moon e={moonE} d={24} /> : null}
          <Spacer />
          <T s={`${props.month} ${props.day}, ${props.year}`} size={12} weight="medium" color="#FFFFFF" />
          <T s={festival || props.tithiFull || props.tithi} size={11} color="#FFFFFFCC" />
        </VStack>
      </ZStack>
    </HStack>
  );
};

export default createWidget("TilesWidget", TilesWidget, EMPTY_WIDGET_PROPS);
