"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Box, Column, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, height, paddingAll, size, width } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps, type WidgetCell } from "./today-widget-props";

/**
 * "चन्द्र मास" — the BS month by its Moon (Android, Glance), redrawn per size (widthDp / heightDp):
 *  small   today's Moon large, the tithi, how much of it is lit and the next full or new moon
 *  wide    the month, the lit share and tithi over the month's days in two rows, each day's Moon over its number
 *  tall    the month as a calendar of Moons, Sunday first
 * Glance cannot draw shapes, so each Moon is the phase emoji nearest its Sun–Moon angle. Nothing from outside this
 * function is used.
 */
const MoonWidget = (props: TodayWidgetProps, environment: { colorScheme?: string; widthDp?: number; heightDp?: number }) => {
  "widget";
  const dark = props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#14161F" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
  };
  const w = environment.widthDp ?? 250;
  const h = environment.heightDp ?? 180;
  const phase = (e: number) => ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"][Math.round((((e % 360) + 360) % 360) / 45) % 8] ?? "🌕";
  const T = ({ s, sz, bold, color, center }: { s: string; sz: number; bold?: boolean; color?: string; center?: boolean }) => (
    <Text
      color={color ?? c.text}
      maxLines={1}
      style={{
        fontSize: sz,
        fontWeight: bold ? "700" : "400",
        textAlign: center ? "center" : "start",
      }}
    >
      {s}
    </Text>
  );
  const root = [fillMaxSize(), background(c.bg), cornerRadius(22), paddingAll(12)];
  const cells: WidgetCell[] = props.cells ?? [];
  const today = cells.find((x) => x.k.includes("t"));
  const moon = props.moon;
  const nowE = moon?.e ?? today?.m ?? 90;
  const next = moon ? `${moon.next} · ${moon.when}` : "";
  if (w < 220) {
    return (
      <Column modifiers={root}>
        <T s={phase(nowE)} sz={44} />
        <T s={props.tithi} sz={15} bold />
        <T s={moon?.lit ?? ""} sz={12} color={c.muted} />
        <T s={next} sz={12} color={c.muted} />
      </Column>
    );
  }
  const Day = ({ x, cw }: { x: WidgetCell; cw: number }) => (
    <Box contentAlignment="center" modifiers={[size(cw, h >= 250 ? 36 : 34)]}>
      <Column horizontalAlignment="center">
        <T s={x.k.includes("o") ? "" : phase(x.m ?? 90)} sz={Math.min(16, cw - 4)} center />
        <T s={x.k.includes("o") ? "" : x.d} sz={10} bold={x.k.includes("t") || x.k.includes("p") || x.k.includes("n")} color={x.k.includes("t") ? c.red : c.muted} center />
      </Column>
    </Box>
  );
  const head = (
    <Row verticalAlignment="bottom">
      <T s={props.monthTitle || props.month} sz={16} bold />
      <Spacer modifiers={[width(8)]} />
      <T s={`${phase(nowE)} ${props.tithi}  ${moon?.lit ?? ""}`} sz={12} color={c.muted} />
    </Row>
  );
  if (h >= 250) {
    const cw = Math.floor((w - 24) / 7);
    const weeks: WidgetCell[][] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return (
      <Column modifiers={root}>
        {head}
        <T s={next} sz={12} color={c.muted} />
        <Spacer modifiers={[height(6)]} />
        <Row>
          {(props.heads ?? []).map((hd, i) => (
            <Box key={i} contentAlignment="center" modifiers={[width(cw)]}>
              <T s={hd} sz={10} bold color={i === 6 ? c.red : c.muted} center />
            </Box>
          ))}
        </Row>
        {weeks.map((week, wi) => (
          <Row key={wi}>
            {week.map((x, i) => (
              <Day key={i} x={x} cw={cw} />
            ))}
          </Row>
        ))}
      </Column>
    );
  }
  const days = cells.filter((x) => !x.k.includes("o"));
  const half = Math.ceil(days.length / 2);
  const cw = Math.floor((w - 24) / half);
  return (
    <Column modifiers={root}>
      {head}
      <T s={next} sz={12} color={c.muted} />
      <Spacer modifiers={[height(4)]} />
      {[days.slice(0, half), days.slice(half)].map((row, ri) => (
        <Row key={ri}>
          {row.map((x, i) => (
            <Day key={i} x={x} cw={cw} />
          ))}
        </Row>
      ))}
    </Column>
  );
};

export default createWidget("MoonWidget", MoonWidget, EMPTY_WIDGET_PROPS);
