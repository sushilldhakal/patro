"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Circle, Divider, HStack, Image, Rectangle, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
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
  rotationEffect,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/** An SF Symbol name (type only; erased before the widget runtime sees the code). */
type Sym = NonNullable<ComponentProps<typeof Image>["systemName"]>;
/**
 * "घडी" — a clock with the day's Sun (iOS):
 *  small   the hour over the minutes, the weekday and BS date, sunrise and sunset (or the tithi)
 *  medium  the stacked time, the date, tithi and weather beside it, the place under it; on the right the Sun's
 *          height through the whole day (day filled, night hatched) with a red line at now, sunrise and sunset under it
 *  large   the stacked time and date, the place with its region and UTC offset, the Sun's day big with sunrise and
 *          sunset, then the next six hours' weather (or the full tithi)
 * WidgetKit has no ticking clock: the hour comes with each hourly entry, the minutes are a timer from ten hours before
 * the hour mark ("10:MM:SS") cut down to "MM". Nothing from outside this function is used.
 */
const ClockWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  // Glass is drawn by iOS in the phone's own light or dark, so the ink follows the phone there, not the paper pick.
  const dark = props.backdrop === "glass" ? environment.colorScheme === "dark" : props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    faint: dark ? "#5E5A53" : "#C9C2B6", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
    sun: dark ? "#F2B640" : "#E0A21B", // design-ok
    day: dark ? "#4A4232" : "#EDE3C6", // design-ok: the curve's daylight fill
    teal: dark ? "#5FB8B3" : "#0E5C5E", // design-ok
  };
  const back = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : c.bg;
  const root = [containerBackground(back, "widget"), widgetURL(props.url || "vedicpatro://")];
  const family = environment.widgetFamily ?? "systemSmall";

  const T = ({ s, size, weight, color, lines }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color?: string; lines?: number }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color ?? c.text), lineLimit(lines ?? 1), minimumScaleFactor(0.7)]}>{s}</Text>
  );
  // The hour over the minutes. The minutes timer runs from ten hours before this hour's mark, so it reads "10:MM:SS";
  // laid out whole, cut after "10:MM", then only its last two digits kept (digit 0.6 em, colon 0.3 em, as the old clock).
  const hour = Number(props.clockHour ?? 0);
  const stack = (size: number) =>
    props.clockFrom && hour ? (
      <VStack alignment="leading" spacing={-Math.round(size * 0.2)}>
        <Text modifiers={[font({ size, weight: "semibold" }), monospacedDigit(), foregroundStyle(c.text), lineLimit(1)]}>{String(hour).padStart(2, "0")}</Text>
        <Text
          timerInterval={{ lower: new Date(props.clockFrom + (hour - 10) * 3_600_000), upper: new Date(props.clockFrom + (hour + 4) * 3_600_000) }}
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
      </VStack>
    ) : (
      <T s="--" size={size} weight="semibold" />
    );
  const w0 = props.weather;
  const tempRow = (size: number) =>
    w0 ? (
      <HStack spacing={4}>
        <T s={w0.temp} size={size} weight="semibold" />
        <Image systemName={w0.sym as Sym} size={size} color={c.muted} />
      </HStack>
    ) : null;
  const dateCol = (h: number) => (
    <VStack alignment="leading" spacing={1} modifiers={[frame({ height: h, alignment: "topLeading" })]}>
      <T s={props.weekday} size={13} weight="semibold" color={c.red} />
      <T s={`${props.month} ${props.day}`} size={13} weight="medium" />
      {props.tithi && props.weather?.place ? <T s={props.tithi} size={12} color={c.muted} /> : null}
      <Spacer />
      {tempRow(14)}
    </VStack>
  );
  const sunRow = (size: number, width?: number) =>
    props.sunrise ? (
      <HStack spacing={6} modifiers={width ? [frame({ width })] : []}>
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

  // (With no place name the line under the clock is the full tithi, so the date column leaves the short one out.)
  // The Sun's height over the whole local day: a cosine through sunrise and sunset. Daylight is filled above the
  // horizon with thin columns, night striped below; the outline is short rotated segments (smooth, solid by day,
  // dashed by night), a red line at now and the Sun on the curve.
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

  if (family === "systemSmall") {
    return (
      <VStack alignment="leading" spacing={0} modifiers={root}>
        <HStack alignment="top">
          {stack(40)}
          <Spacer />
          <VStack alignment="trailing" spacing={1}>
            <T s={props.weekday} size={12} weight="semibold" color={c.red} />
            <T s={`${props.month} ${props.day}`} size={12} weight="medium" />
            {tempRow(12)}
          </VStack>
        </HStack>
        <Spacer />
        {props.sunrise ? sunRow(11) : <T s={props.tithiFull || props.tithi} size={12} color={c.muted} />}
      </VStack>
    );
  }

  const place = props.weather?.place || props.tithiFull;
  const top = (
    <HStack alignment="center" spacing={10}>
      <VStack alignment="leading" spacing={0}>
        <HStack alignment="top" spacing={8}>
          {stack(44)}
          {dateCol(88)}
        </HStack>
        <Spacer />
        <T s={place} size={15} weight="medium" />
      </VStack>
      <Spacer />
      {props.sunDay ? (
        <VStack spacing={6}>
          {curve(146, 80)}
          {sunRow(11, 146)}
        </VStack>
      ) : null}
    </HStack>
  );

  if (family === "systemMedium") {
    return (
      <VStack alignment="leading" modifiers={root}>
        {top}
      </VStack>
    );
  }

  // Large: the time and date over the place with its region and offset, the whole day's Sun big, then the hours.
  const w = props.weather;
  const where = [props.region, props.clocks?.[0]?.off].filter(Boolean).join(" · ");
  return (
    <VStack alignment="leading" spacing={8} modifiers={root}>
      <HStack alignment="top" spacing={8}>
        {stack(54)}
        {dateCol(104)}
        <Spacer />
        <VStack alignment="trailing" spacing={2}>
          <T s={props.clocks?.[0]?.label || place} size={20} weight="medium" />
          {where ? <T s={where} size={12} color={c.muted} /> : null}
        </VStack>
      </HStack>
      {props.sunDay ? (
        <VStack spacing={6}>
          {curve(300, w ? 112 : 150)}
          {sunRow(12, 300)}
        </VStack>
      ) : null}
      <Divider />
      {w && w.hours.length ? (
        <HStack spacing={0}>
          {w.hours.map((h, i) => (
            <VStack key={i} spacing={4} modifiers={[frame({ maxWidth: 1000 })]}>
              <T s={h.t} size={12} weight="medium" color={c.muted} />
              <Image systemName={h.sym as Sym} size={17} color={c.teal} />
              <T s={h.c} size={14} weight="semibold" />
            </VStack>
          ))}
        </HStack>
      ) : (
        <T s={props.tithiFull || props.tithi} size={14} color={c.muted} />
      )}
      <Spacer />
    </VStack>
  );
};

export default createWidget("ClockWidget", ClockWidget, EMPTY_WIDGET_PROPS);
