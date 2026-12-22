"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Circle, Ellipse, HStack, Rectangle, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import { clipShape, containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, offset, strokeBorder, widgetURL } from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/**
 * "चन्द्र मास" — the BS month by its Moon (iOS):
 *  small   today's Moon large, the tithi, how much of it is lit and the next full or new moon
 *  medium  the month's days in two rows, each with its Moon as it stands at that day's sunrise; today ringed in red,
 *          full and new moons in bold; over them the month, the lit share, the tithi and the next full or new moon
 *  large   the month as a calendar of Moons, Sunday first, with the same header
 * Each Moon is drawn from the Sun–Moon angle: a lit half, then an ellipse (dark for a crescent, lit for a gibbous)
 * whose width is the cosine of the angle. Nothing from outside this function is used.
 */
const MoonWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  // Glass is drawn by iOS in the phone's own light or dark, so the ink follows the phone there, not the paper pick.
  const dark = props.backdrop === "glass" ? environment.colorScheme === "dark" : props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
    lit: dark ? "#F1ECDF" : "#FFFDF6", // design-ok: the Moon's lit side
    shade: dark ? "#3A3833" : "#4A4740", // design-ok: its dark side
    rim: dark ? "#5E5A53" : "#B9B1A3", // design-ok
  };
  const back = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : c.bg;
  const root = [containerBackground(back, "widget"), widgetURL(props.url || "vedicpatro://")];
  const family = environment.widgetFamily ?? "systemMedium";

  const T = ({ s, size, weight, color }: { s: string; size: number; weight?: "regular" | "medium" | "semibold" | "bold"; color?: string }) => (
    <Text modifiers={[font({ size, weight: weight ?? "regular" }), foregroundStyle(color ?? c.text), lineLimit(1), minimumScaleFactor(0.6)]}>{s}</Text>
  );
  // The Moon at angle `e` (0 new, 180 full), `d` across; `ring` circles it in red (today).
  const Moon = ({ e, d, ring }: { e: number; d: number; ring?: boolean }) => {
    const k = Math.cos((e * Math.PI) / 180);
    const waxing = e < 180;
    return (
      <ZStack modifiers={[frame({ width: d + 5, height: d + 5 })]}>
        <ZStack modifiers={[frame({ width: d, height: d }), clipShape("circle")]}>
          <Circle modifiers={[foregroundStyle(c.shade), frame({ width: d, height: d })]} />
          <Rectangle modifiers={[foregroundStyle(c.lit), frame({ width: d / 2, height: d }), offset({ x: waxing ? d / 4 : -d / 4, y: 0 })]} />
          <Ellipse modifiers={[foregroundStyle(k > 0 ? c.shade : c.lit), frame({ width: Math.max(Math.abs(k) * d, 0.1), height: d })]} />
        </ZStack>
        <Circle modifiers={[strokeBorder({ content: ring ? c.red : c.rim, style: { lineWidth: ring ? 1.5 : 0.5 } }), frame({ width: ring ? d + 5 : d, height: ring ? d + 5 : d })]} />
      </ZStack>
    );
  };
  const m = props.moon;
  const today = props.cells.find((x) => x.k.includes("t"));
  const nowE = m?.e ?? today?.m ?? 90;
  const days = props.cells.filter((x) => !x.k.includes("o"));
  // Purnima and Aunsi, as the calendar names the day's tithi.
  const marked = (x: { k: string }) => x.k.includes("p") || x.k.includes("n");
  const nextLine = m ? `${m.next} · ${m.when}` : "";

  if (family === "systemSmall") {
    return (
      <VStack alignment="leading" spacing={0} modifiers={root}>
        <HStack alignment="top">
          <VStack alignment="leading" spacing={0}>
            <T s={props.weekday} size={12} weight="semibold" color={c.red} />
            <T s={`${props.month} ${props.day}`} size={12} weight="medium" />
          </VStack>
          <Spacer />
          {m ? <T s={m.lit} size={12} weight="medium" color={c.muted} /> : null}
        </HStack>
        <Spacer />
        <HStack>
          <Spacer />
          <Moon e={nowE} d={58} />
          <Spacer />
        </HStack>
        <Spacer />
        <T s={props.tithiFull || props.tithi} size={13} weight="semibold" />
        <T s={nextLine} size={11} color={c.muted} />
      </VStack>
    );
  }

  const head = (
    <HStack alignment="top">
      <VStack alignment="leading" spacing={1}>
        <HStack spacing={6}>
          <T s={props.monthTitle} size={15} weight="bold" />
          {m ? <T s={m.lit} size={13} color={c.muted} /> : null}
        </HStack>
        <T s={props.monthSub} size={11} color={c.muted} />
      </VStack>
      <Spacer />
      <VStack alignment="trailing" spacing={1}>
        <T s={props.tithiFull || props.tithi} size={13} weight="semibold" />
        <T s={nextLine} size={11} color={c.muted} />
      </VStack>
    </HStack>
  );
  const dayCol = (x: (typeof days)[number], i: number, d: number) => (
    <VStack key={i} spacing={2} modifiers={[frame({ maxWidth: 1000 })]}>
      <Moon e={x.m ?? 90} d={d} ring={x.k.includes("t")} />
      <T s={x.d} size={10} weight={x.k.includes("t") || marked(x) ? "bold" : "regular"} color={x.k.includes("t") ? c.red : marked(x) ? c.text : c.muted} />
    </VStack>
  );

  if (family === "systemMedium") {
    const half = Math.ceil(days.length / 2);
    return (
      <VStack alignment="leading" spacing={8} modifiers={root}>
        {head}
        <Spacer />
        <HStack spacing={0}>{days.slice(0, half).map((x, i) => dayCol(x, i, 13))}</HStack>
        <HStack spacing={0}>
          {days.slice(half).map((x, i) => dayCol(x, i + half, 13))}
          {days.length % 2 ? <Spacer modifiers={[frame({ maxWidth: 1000 })]} /> : null}
        </HStack>
      </VStack>
    );
  }

  // Large: a calendar of Moons, whole weeks, Sunday first (days outside the month left blank).
  const weeks = Array.from({ length: Math.ceil(props.cells.length / 7) }, (_, w) => props.cells.slice(w * 7, w * 7 + 7));
  return (
    <VStack alignment="leading" spacing={8} modifiers={root}>
      {head}
      <HStack spacing={0}>
        {props.heads.map((h, i) => (
          <VStack key={i} modifiers={[frame({ maxWidth: 1000 })]}>
            <T s={h} size={11} weight="medium" color={i === 6 ? c.red : c.muted} />
          </VStack>
        ))}
      </HStack>
      {weeks.map((week, w) => (
        <HStack key={w} spacing={0}>
          {week.map((x, i) =>
            x.k.includes("o") ? <Spacer key={i} modifiers={[frame({ maxWidth: 1000 })]} /> : dayCol(x, w * 7 + i, 22),
          )}
        </HStack>
      ))}
      <Spacer />
    </VStack>
  );
};

export default createWidget("MoonWidget", MoonWidget, EMPTY_WIDGET_PROPS);
