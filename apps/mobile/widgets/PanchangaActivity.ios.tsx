"use no memo";
// The widget runtime has no react/compiler-runtime: keep this file out of the compiler (see TodayWidget.ios.tsx).

import { HStack, Image, ProgressView, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import {
  activityBackgroundTint,
  background,
  clipShape,
  clipped,
  font,
  foregroundStyle,
  frame,
  labelsHidden,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  padding,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";
import type { IslandBit, PanchangaCardProps } from "./panchanga-card-props";

type Sym = NonNullable<ComponentProps<typeof Image>["systemName"]>;

/**
 * The Panchanga card under the Lock Screen clock (a Live Activity), laid out like a music player's card: the Moon in
 * today's phase on a tile where the cover would be, the BS date (or two cities' clocks), the tithi and the weekday
 * beside it, the daylight bar where the song's progress would be, then the rows the reader picked (the nakshatra,
 * yoga and karana, the next festival, the weather, their next entry and task). The card is frosted over the
 * wallpaper (a see-through tint) and stays inside iOS's 160 pt. In the Dynamic Island: small, what the reader picked
 * each side of the camera, kept narrow so the island stays small; held, the same player layout in black. Runs in the
 * widget extension's JS runtime.
 */
const PanchangaActivity = (props: PanchangaCardProps, environment: LiveActivityEnvironment) => {
  "widget";
  const looks = {
    // `tint` is the frosted card (see-through), `tile` the Moon's cover.
    night: { tint: "#141A3AC7", tile: "#2B3468", ink: "#F2F3FB", muted: "#C9CFF2", accent: "#F4D58D" }, // design-ok: the widget runtime has no theme tokens
    day: { tint: "#FBF8F2DE", tile: "#EADFC8", ink: "#1F1D1A", muted: "#5F594F", accent: "#0E5C5E" }, // design-ok
  };
  const c = environment.isLuminanceReduced ? looks.night : (looks[props.look] ?? looks.night);
  const moon = (props.moonSymbol || "moonphase.waxing.crescent") as Sym;
  const picture = (props.islandSymbol || moon) as Sym;
  const bsDate = `${props.month} ${props.day}`;
  // The card shows only the rows the reader picked (the props carry them all for the Dynamic Island).
  const angas = props.limbsOn === false ? "" : (props.angas ?? props.limbs);
  const festival = props.festivalOn === false ? "" : props.festival;
  const hasDay = Boolean(props.dayFrom && props.dayTo > props.dayFrom);
  const bar = hasDay && props.daylightOn !== false;
  const cities = props.layout === "cities" && Boolean(props.cityA);
  const rows = [angas, bar, festival || props.weather, props.event || props.task].filter(Boolean).length;
  // Every row on: a smaller cover and tighter gaps, to stay inside the 160 pt.
  const dense = rows >= 4;
  const k = props.size === "small" ? 0.9 : props.size === "large" && !dense ? 1.1 : 1;
  const T = ({ s, size, weight, color, lines }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color?: string; lines?: number }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color ?? c.ink), lineLimit(lines ?? 1), minimumScaleFactor(0.7)]}>{s}</Text>
  );
  // The Moon on a rounded tile, where a player shows the cover.
  const cover = (size: number, bg: string, color: string) => (
    <Image systemName={moon} size={Math.round(size * 0.6)} color={color} modifiers={[frame({ width: size, height: size }), background(bg), clipShape("roundedRectangle", Math.round(size * 0.22))]} />
  );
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
      <HStack spacing={5}>
        <Image systemName={icon as Sym} size={12} color={accent} />
        <T s={s} size={13} color={ink} />
      </HStack>
    ) : null;
  const pair = (a: string, aIcon: string, b: string, bIcon: string, accent = c.accent, ink = c.muted) =>
    a || b ? (
      <HStack spacing={10}>
        {item(aIcon, a, accent, ink)}
        <Spacer />
        {item(bIcon, b, accent, ink)}
      </HStack>
    ) : null;
  // Sunrise to sunset (or the night's span) as a live bar, its ends' times either side, like a song's progress.
  const dayBar = (accent: string, ink: string) => (
    <HStack spacing={8}>
      <Image systemName={props.dayNight ? "moon.fill" : "sun.max.fill"} size={12} color={accent} />
      <Text modifiers={[font({ size: 12, weight: "medium" }), monospacedDigit(), foregroundStyle(ink), lineLimit(1)]}>{props.dayStart}</Text>
      <ProgressView timerInterval={{ lower: new Date(props.dayFrom), upper: new Date(props.dayTo) }} countsDown={false} modifiers={[tint(accent), labelsHidden()]} />
      <Text modifiers={[font({ size: 12, weight: "medium" }), monospacedDigit(), foregroundStyle(ink), lineLimit(1)]}>{props.dayEnd}</Text>
    </HStack>
  );
  const until = props.tithiOn ? props.tithiUntil : "";

  // Beside the cover: the title (the BS date, or the two cities' clocks), the tithi, then the day in small type.
  const title = cities ? (
    <HStack spacing={12}>
      <HStack spacing={4}>
        <T s={props.cityA} size={12} weight="semibold" color={c.muted} />
        {clockFrom(props.cityAFrom, props.cityAWide, Math.round(20 * k), c.ink)}
      </HStack>
      {props.cityB ? (
        <HStack spacing={4}>
          <T s={props.cityB} size={12} weight="semibold" color={c.muted} />
          {clockFrom(props.cityBFrom, props.cityBWide, Math.round(20 * k), c.ink)}
        </HStack>
      ) : null}
    </HStack>
  ) : (
    <T s={`${bsDate}, ${props.year}`} size={Math.round(19 * k)} weight="bold" />
  );
  const small = (cities ? [bsDate, props.weekday, until] : [props.weekday, props.adDate, until]).filter(Boolean).join(" · ");
  const coverSize = Math.round((dense ? 52 : 60) * k);

  const banner = (
    <VStack
      alignment="leading"
      spacing={dense ? 6 : 9}
      modifiers={[padding({ horizontal: 16, vertical: dense ? 12 : 14 }), frame({ maxWidth: 1000, alignment: "leading" }), activityBackgroundTint(c.tint)]}
    >
      <HStack alignment="center" spacing={12}>
        {cover(coverSize, c.tile, c.accent)}
        <VStack alignment="leading" spacing={1}>
          {title}
          {props.tithiOn ? <T s={props.tithiFull} size={Math.round(15 * k)} weight="semibold" color={c.accent} /> : null}
          <T s={small} size={13} color={c.muted} />
        </VStack>
        <Spacer />
      </HStack>
      {bar ? dayBar(c.accent, c.muted) : null}
      {angas ? <T s={angas} size={13} weight="medium" color={c.ink} /> : null}
      {pair(festival, "sparkles", props.weather, props.weatherIcon || "cloud.fill")}
      {pair(props.event, "calendar", props.task, "checklist")}
    </VStack>
  );

  // The Dynamic Island. Its width follows the wider side, so each side stays narrow: pictures in a row, and two
  // texts on one side stand one over the other in small type. Props from before the sides: the picture on the
  // left, the date (or the old value) on the right.
  const gold = "#F4D58D"; // design-ok: the island is always black
  const soft = "#B9BDD6"; // design-ok
  const white = "#FFFFFF"; // design-ok
  const left = props.islandLeft ?? [{ k: "moon" as const, sym: picture }];
  const right = props.islandRight ?? [{ k: "date" as const, text: props.islandText || bsDate }];
  const word = (b: IslandBit, size: number) =>
    b.from ? (
      clockFrom(b.from, Boolean(b.wide), size, white)
    ) : (
      <HStack spacing={2}>
        {b.sym ? <Image systemName={b.sym as Sym} size={size - 2} color={gold} /> : null}
        <T s={b.text ?? ""} size={size} weight="semibold" color={white} />
      </HStack>
    );
  const side = (bits: IslandBit[], edge: "leading" | "trailing") => {
    const pics = bits.filter((b) => !b.from && !b.text).map((b) => <Image systemName={(b.sym || moon) as Sym} size={17} color={gold} />);
    const words = bits.filter((b) => b.from || b.text);
    const size = words.length > 1 ? 11 : 14;
    const text = words.length ? (
      <VStack alignment={edge} spacing={0} modifiers={[frame({ maxWidth: 62, alignment: edge })]}>
        {words.map((b) => word(b, size))}
      </VStack>
    ) : null;
    return <HStack spacing={5}>{edge === "leading" ? [...pics, text] : [text, ...pics]}</HStack>;
  };
  // Held: what the reader put on the sides beyond the picture and the date, at the top right. Below the bar one line
  // for the nakshatra, yoga and karana and one for the festival and the lagna, inside iOS's height.
  const extra = [...left, ...right].filter((b) => b.k !== "moon" && b.k !== "sky" && b.k !== "date").slice(0, 2);

  return {
    banner,
    compactLeading: side(left, "leading"),
    compactTrailing: side(right, "trailing"),
    minimal: <Image systemName={picture} size={16} color={gold} />,
    expandedLeading: <VStack modifiers={[padding({ leading: 4, top: 4 })]}>{cover(56, "#232A55", gold)}</VStack>,
    expandedCenter: (
      <VStack alignment="leading" spacing={1} modifiers={[frame({ maxWidth: 1000, alignment: "leading" }), padding({ leading: 4, top: 6 })]}>
        <T s={`${bsDate} · ${props.weekday}`} size={16} weight="bold" color={white} />
        <T s={props.tithiFull} size={14} weight="semibold" color={gold} />
        <T s={[props.tithiUntil, props.adDate].filter(Boolean).join(" · ")} size={12} color={soft} />
      </VStack>
    ),
    expandedTrailing: (
      <VStack alignment="trailing" spacing={2} modifiers={[padding({ trailing: 4, top: 6 })]}>
        {extra.length ? extra.map((b) => word(b, 13)) : <Image systemName={props.dayNight ? "moon.stars.fill" : "sun.max.fill"} size={18} color={soft} />}
      </VStack>
    ),
    expandedBottom: (
      <VStack alignment="leading" spacing={5} modifiers={[frame({ maxWidth: 1000, alignment: "leading" }), padding({ horizontal: 4, top: 4 })]}>
        {hasDay ? dayBar(gold, soft) : null}
        {item("star.fill", props.angas ?? props.limbs, gold, soft)}
        {props.festival || props.islandDetail ? (
          <HStack spacing={10}>
            {item("sparkles", props.festival, gold, soft)}
            <Spacer />
            {props.islandDetail ? <T s={props.islandDetail} size={12} color={soft} /> : null}
          </HStack>
        ) : null}
      </VStack>
    ),
  };
};

export default createLiveActivity("PanchangaActivity", PanchangaActivity);
