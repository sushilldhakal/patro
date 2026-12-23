"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Box, Column, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, height, paddingAll, size, width } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/**
 * "टाइल" — the day in tiles (Android, Glance), redrawn per size (widthDp):
 *  small  four tiles: the weekday and BS day, the Moon and tithi, the weather now, sunrise and sunset
 *  wide   the four tiles, and beside them a sky tile (day or night by the Sun) with the place, the time, the BS month
 *         and the tithi
 * Glance has no ticking clock: the time is worked out when the widget is drawn, from the 12-hour mark the app sends.
 * Nothing from outside this function is used.
 */
const TilesWidget = (props: TodayWidgetProps, environment: { colorScheme?: string; widthDp?: number; heightDp?: number }) => {
  "widget";
  const dark = props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    tile: dark ? "#2A2825" : "#EFE9DF", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
  };
  const w = environment.widthDp ?? 160;
  const h = environment.heightDp ?? 160;
  const up = props.sunAt != null && props.sunAt >= 0 && props.sunAt < 1;
  const sky = up ? "#3A86D4" : "#1A2650"; // design-ok
  const emoji = (sym: string) =>
    sym.includes("bolt")
      ? "⛈"
      : sym.includes("snow")
        ? "❄"
        : sym.includes("rain") || sym.includes("drizzle")
          ? "🌧"
          : sym.includes("fog")
            ? "🌫"
            : sym.includes("cloud.sun") || sym.includes("cloud.moon")
              ? "⛅"
              : sym.includes("cloud")
                ? "☁"
                : sym.includes("moon")
                  ? "🌙"
                  : "☀";
  const phase = (e: number) => ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"][Math.round((((e % 360) + 360) % 360) / 45) % 8] ?? "🌕";
  const hm = (from?: number) => {
    if (!from) return "";
    const m = ((Math.floor((Date.now() - from) / 60000) % 720) + 720) % 720;
    return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, "0")}`;
  };
  const T = ({ s, sz, bold, color }: { s: string; sz: number; bold?: boolean; color?: string }) => (
    <Text color={color ?? c.text} maxLines={1} style={{ fontSize: sz, fontWeight: bold ? "700" : "400" }}>
      {s}
    </Text>
  );
  const wide = w >= 220;
  const pad = 8;
  const grid = wide ? Math.min(h - pad * 2, Math.floor((w - pad * 3) / 2)) : Math.min(w, h) - pad * 2;
  const t = Math.floor((grid - 6) / 2);
  const Tile = ({ top, big, low }: { top: string; big: string; low: string }) => (
    <Box modifiers={[size(t, t), background(c.tile), cornerRadius(14), paddingAll(6)]}>
      <Column>
        <T s={top} sz={10} color={c.muted} />
        <T s={big} sz={Math.round(t * 0.26)} bold />
        <T s={low} sz={10} color={c.muted} />
      </Column>
    </Box>
  );
  const wx = props.weather;
  const e = props.moon?.e ?? props.cells?.find((x) => x.k.includes("t"))?.m ?? 90;
  const tiles = (
    <Column>
      <Row>
        <Tile top={props.weekday} big={props.day} low={props.month} />
        <Spacer modifiers={[width(6)]} />
        <Tile top={phase(e)} big={props.moon?.lit ?? ""} low={props.tithi} />
      </Row>
      <Spacer modifiers={[height(6)]} />
      <Row>
        <Tile top={wx ? emoji(wx.sym) : "—"} big={wx?.temp ?? "—"} low={wx ? `↑${wx.hi} ↓${wx.lo}` : ""} />
        <Spacer modifiers={[width(6)]} />
        <Tile top="☀" big={props.sunset} low={`↑ ${props.sunrise}`} />
      </Row>
    </Column>
  );
  const root = [fillMaxSize(), background(c.bg), cornerRadius(22), paddingAll(pad)];
  if (!wide) return <Box modifiers={root}>{tiles}</Box>;
  return (
    <Row modifiers={root}>
      {tiles}
      <Spacer modifiers={[width(pad)]} />
      <Box modifiers={[size(w - pad * 3 - grid, grid), background(sky), cornerRadius(16), paddingAll(10)]}>
        <Column>
          <T s={wx?.place ?? ""} sz={13} bold color="#FFFFFF" />
          <T s={hm(props.clockFrom)} sz={34} bold color="#FFFFFF" />
          <T s={props.clockPart ?? ""} sz={11} color="#E1EEFB" />
          <Spacer modifiers={[height(6)]} />
          <T s={`${props.day} ${props.monthTitle || props.month}`} sz={13} bold color="#FFFFFF" />
          <T s={props.tithi} sz={12} color="#E1EEFB" />
        </Column>
      </Box>
    </Row>
  );
};

export default createWidget("TilesWidget", TilesWidget, EMPTY_WIDGET_PROPS);
