"use no memo";
// The widget runtime has no react/compiler-runtime: keep this file out of the compiler (see TodayWidget.ios.tsx).

import { HStack, Image, ProgressView, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { background, clipped, font, foregroundStyle, frame, labelsHidden, layoutPriority, lineLimit, minimumScaleFactor, monospacedDigit, padding, tint } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";
import type { PanchangaCardProps } from "./panchanga-card-props";

type Sym = NonNullable<ComponentProps<typeof Image>["systemName"]>;

/**
 * The Panchanga card under the Lock Screen clock (a Live Activity, like a clock app's city card): the BS date
 * (or two cities' clocks), the tithi, yoga and karana, the Moon in today's phase, and the rows the reader picked:
 * the daylight bar, the next festival, the weather, their next entry and task. iOS gives a Lock Screen card about
 * 160 pt of height, so the rows go two to a line. In the Dynamic Island: the Moon (or the Sun by day) and the BS
 * date, a city's clock, the weather, the Moon's lit share or the lagna; touched and held, the day's whole panchanga
 * (tithi, nakshatra, yoga and karana, the daylight bar, the next festival). Runs in the widget extension's JS runtime.
 */
const PanchangaActivity = (props: PanchangaCardProps, environment: LiveActivityEnvironment) => {
  "widget";
  const looks = {
    night: { bg: "#141A3A", ink: "#EEF0FA", muted: "#C9CFF2", accent: "#F4D58D" }, // design-ok: the widget runtime has no theme tokens
    day: { bg: "#FBF8F2", ink: "#1F1D1A", muted: "#6B655C", accent: "#0E5C5E" }, // design-ok
  };
  const c = environment.isLuminanceReduced ? looks.night : (looks[props.look] ?? looks.night);
  const moon = (props.moonSymbol || "moonphase.waxing.crescent") as Sym;
  const picture = (props.islandSymbol || moon) as Sym;
  // Text size: the date and the tithi grow; the rows stay at 12 pt so they fit.
  const k = props.size === "small" ? 0.88 : props.size === "large" ? 1.12 : 1;
  const T = ({ s, size, weight, color }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color?: string }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color ?? c.ink), lineLimit(1), minimumScaleFactor(0.7)]}>{s}</Text>
  );
  const bsDate = `${props.month} ${props.day}`;
  // The card shows only the rows the reader picked (the props carry them all for the Dynamic Island).
  const limbs = props.limbsOn === false ? "" : props.limbs;
  const festival = props.festivalOn === false ? "" : props.festival;
  const hasDay = Boolean(props.dayFrom && props.dayTo > props.dayFrom);
  const sub = [props.tithiOn ? props.tithiUntil : "", limbs].filter(Boolean).join(" · ");
  // A city's clock: a timer from its 12-hour mark ("5:35:12"), laid out whole and then cut before the seconds,
  // which iOS draws as "--" on the Lock Screen. In monospaced digits a digit is about 0.59 of the font size and a
  // colon 0.29, so "H:MM" is 2.06 and "HH:MM" 2.65 (a hair more is the next colon's blank edge).
  const clockFrom = (from: number, wide: boolean, size: number, color: string) => (
    <Text
      timerInterval={{ lower: new Date(from), upper: new Date(from + 14 * 3_600_000) }}
      countsDown={false}
      modifiers={[
        font({ size, weight: "semibold" }),
        monospacedDigit(),
        foregroundStyle(color),
        lineLimit(1),
        frame({ width: Math.round(size * 4.6), alignment: "leading" }),
        frame({ width: Math.round(size * (wide ? 2.7 : 2.1)), alignment: "leading" }),
        clipped(),
      ]}
    />
  );
  const item = (icon: string, s: string | undefined, accent = c.accent, ink = c.muted) =>
    s ? (
      <HStack spacing={4}>
        <Image systemName={icon as Sym} size={11} color={accent} />
        <T s={s} size={12} color={ink} />
      </HStack>
    ) : null;
  const pair = (a: string, aIcon: string, b: string, bIcon: string) =>
    a || b ? (
      <HStack spacing={10}>
        {item(aIcon, a)}
        <Spacer />
        {item(bIcon, b)}
      </HStack>
    ) : null;
  // Sunrise to sunset (or the night's span) as a live bar.
  const dayBar = (accent: string, ink: string) => (
    <HStack spacing={6}>
      <Image systemName={props.dayNight ? "moon.fill" : "sun.max.fill"} size={11} color={accent} />
      <T s={props.dayStart} size={12} color={ink} />
      <ProgressView timerInterval={{ lower: new Date(props.dayFrom), upper: new Date(props.dayTo) }} countsDown={false} modifiers={[tint(accent), labelsHidden()]} />
      <T s={props.dayEnd} size={12} color={ink} />
    </HStack>
  );

  const head =
    props.layout === "cities" && props.cityA ? (
      <HStack alignment="center" spacing={16}>
        <VStack alignment="leading" spacing={1}>
          <T s={props.cityA} size={12} weight="semibold" color={c.muted} />
          {clockFrom(props.cityAFrom, props.cityAWide, Math.round(22 * k), c.ink)}
        </VStack>
        {props.cityB ? (
          <VStack alignment="leading" spacing={1}>
            <T s={props.cityB} size={12} weight="semibold" color={c.muted} />
            {clockFrom(props.cityBFrom, props.cityBWide, Math.round(22 * k), c.ink)}
          </VStack>
        ) : null}
        <Spacer />
        <VStack alignment="trailing" spacing={2}>
          <Image systemName={moon} size={Math.round(30 * k)} color={c.accent} />
          <T s={`${bsDate} · ${props.weekday}`} size={12} weight="semibold" color={c.muted} />
        </VStack>
      </HStack>
    ) : (
      <HStack alignment="center" spacing={12}>
        <VStack alignment="leading" spacing={1}>
          <T s={`${bsDate}, ${props.year}`} size={Math.round(26 * k)} weight="bold" />
          {props.tithiOn ? <T s={props.tithiFull} size={Math.round(16 * k)} weight="semibold" color={c.accent} /> : null}
          {sub ? <T s={sub} size={12} color={c.muted} /> : null}
        </VStack>
        <Spacer />
        <VStack alignment="trailing" spacing={3}>
          <Image systemName={moon} size={Math.round(38 * k)} color={c.accent} />
          <T s={`${props.weekday} · ${props.adDate}`} size={12} weight="semibold" color={c.muted} />
        </VStack>
      </HStack>
    );

  const banner = (
    <VStack alignment="leading" spacing={5} modifiers={[padding({ all: props.size === "large" ? 12 : 14 }), frame({ maxWidth: 1000, alignment: "leading" }), background(c.bg)]}>
      {head}
      {props.layout === "cities" && props.cityA && (props.tithiOn || sub) ? (
        <T s={[props.tithiOn ? props.tithiFull : "", sub].filter(Boolean).join(" · ")} size={Math.round(14 * k)} weight="semibold" color={c.accent} />
      ) : null}
      {hasDay && props.daylightOn !== false ? dayBar(c.accent, c.muted) : null}
      {pair(festival, "sparkles", props.weather, props.weatherIcon || "cloud.fill")}
      {pair(props.event, "calendar", props.task, "checklist")}
    </VStack>
  );

  // The Dynamic Island: the picture, then the BS date, a city's clock (counting up from that city's 12-hour
  // mark, so it runs without updates), the weather, the Moon's lit share or the rising lagna.
  const gold = "#F4D58D"; // design-ok: the island is always black
  const soft = "#C9CFF2"; // design-ok
  const islandValue = (size: number) =>
    props.island === "city" && props.cityFrom ? (
      clockFrom(props.cityFrom, props.cityWide, size, "#FFFFFF")
    ) : (
      <HStack spacing={3}>
        {props.islandIcon ? <Image systemName={props.islandIcon as Sym} size={size - 1} color={gold} /> : null}
        <T s={props.islandText || bsDate} size={size} weight="semibold" color="#FFFFFF" />
      </HStack>
    );
  const detail = props.island && props.island !== "date" ? props.islandDetail : "";

  // Touched and held: the tithi, the nakshatra, the yoga and karana, the daylight bar, the next festival and the
  // chosen value's line (lagna, weather or city; the Moon's share is already at the top right), all of them
  // whatever the card shows. The line keeps its width and stays off the island's round corner; the festival gives way.
  const bottomDetail = props.island === "moon" ? "" : detail;
  const festivalAndDetail =
    props.festival || bottomDetail ? (
      <HStack spacing={10}>
        {item("sparkles", props.festival, gold, soft)}
        <Spacer />
        {bottomDetail ? (
          <Text modifiers={[font({ size: 12 }), foregroundStyle(soft), lineLimit(1), minimumScaleFactor(0.8), layoutPriority(1), padding({ trailing: 8 })]}>{bottomDetail}</Text>
        ) : null}
      </HStack>
    ) : null;

  return {
    banner,
    compactLeading: <Image systemName={picture} size={16} color={gold} />,
    compactTrailing: islandValue(13),
    minimal: <Image systemName={picture} size={16} color={gold} />,
    expandedLeading: <Image systemName={picture} size={34} color={gold} />,
    expandedCenter: <T s={`${bsDate} · ${props.weekday}`} size={15} weight="bold" color="#FFFFFF" />,
    expandedTrailing: detail ? islandValue(15) : <T s={props.adDate} size={13} color={soft} />,
    expandedBottom: (
      <VStack alignment="leading" spacing={3} modifiers={[frame({ maxWidth: 1000, alignment: "leading" })]}>
        <T s={props.tithiUntil ? `${props.tithiFull} · ${props.tithiUntil}` : props.tithiFull} size={14} weight="semibold" color={gold} />
        {item("star.fill", props.nakshatra, gold, soft)}
        {item("circle.hexagongrid.fill", props.limbs, gold, soft)}
        {hasDay ? dayBar(gold, soft) : null}
        {festivalAndDetail}
      </VStack>
    ),
  };
};

export default createLiveActivity("PanchangaActivity", PanchangaActivity);
