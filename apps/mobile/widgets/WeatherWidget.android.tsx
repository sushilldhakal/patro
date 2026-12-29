"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Box, Column, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, height, paddingAll, width } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/**
 * "मौसम" — the weather (Android, Glance) on a day or night sky, redrawn per size (widthDp / heightDp):
 *  small   the place, the temperature, the sky and today's high and low
 *  wide    the same, then the next hours
 *  tall    then the next days
 * Glance has no SF Symbols, so the sky is drawn as an emoji. Nothing from outside this function is used.
 */
const WeatherWidget = (props: TodayWidgetProps, environment: { colorScheme?: string; widthDp?: number; heightDp?: number }) => {
  "widget";
  const wx = props.weather;
  const up = props.sunAt != null && props.sunAt >= 0 && props.sunAt < 1;
  const night = props.paper === "dark" || (props.paper !== "light" && !up);
  const bg = night ? "#1A2650" : "#3A86D4"; // design-ok: the widget runtime has no theme tokens
  const ink = "#FFFFFF"; // design-ok
  const soft = night ? "#B8C2E0" : "#E1EEFB"; // design-ok
  const w = environment.widthDp ?? 250;
  const h = environment.heightDp ?? 180;
  const emoji = (sym: string) =>
    sym.includes("bolt") ? "⛈" : sym.includes("snow") ? "❄" : sym.includes("rain") || sym.includes("drizzle") ? "🌧" : sym.includes("fog") ? "🌫" : sym.includes("cloud.sun") || sym.includes("cloud.moon") ? "⛅" : sym.includes("cloud") ? "☁" : sym.includes("moon") ? "🌙" : "☀";
  const T = ({ s, sz, bold, color }: { s: string; sz: number; bold?: boolean; color?: string }) => (
    <Text color={color ?? ink} maxLines={1} style={{ fontSize: sz, fontWeight: bold ? "700" : "400" }}>
      {s}
    </Text>
  );
  const root = [fillMaxSize(), background(bg), cornerRadius(22), paddingAll(12)];
  if (!wx) {
    return (
      <Column modifiers={root}>
        <T s="Vedic Patro" sz={14} bold />
        <T s="—" sz={32} />
      </Column>
    );
  }
  const hiLo = `↑${wx.hi}  ↓${wx.lo}`;
  const head = (
    <Row verticalAlignment="center">
      <Column>
        <T s={wx.place} sz={13} bold />
        <T s={`${emoji(wx.sym)} ${wx.temp}`} sz={30} />
      </Column>
      <Spacer modifiers={[width(10)]} />
      {w >= 220 ? (
        <Column>
          <T s={wx.label} sz={13} bold />
          <T s={hiLo} sz={12} color={soft} />
        </Column>
      ) : null}
    </Row>
  );
  if (w < 220) {
    return (
      <Column modifiers={root}>
        {head}
        <T s={wx.label} sz={13} bold />
        <T s={hiLo} sz={12} color={soft} />
      </Column>
    );
  }
  const cols = Math.max(3, Math.min(wx.hours.length, Math.floor((w - 24) / 52)));
  return (
    <Column modifiers={root}>
      {head}
      <Spacer modifiers={[height(8)]} />
      <Row>
        {wx.hours.slice(0, cols).map((hr, i) => (
          <Box key={i} modifiers={[width(Math.floor((w - 24) / cols))]}>
            <Column>
              <T s={hr.t} sz={11} color={soft} />
              <T s={`${emoji(hr.sym)} ${hr.c}`} sz={13} bold />
            </Column>
          </Box>
        ))}
      </Row>
      {h >= 250
        ? wx.days.map((d, i) => (
            <Row key={i} verticalAlignment="center" modifiers={[height(26)]}>
              <Box modifiers={[width(56)]}>
                <T s={d.d} sz={14} bold />
              </Box>
              <Box modifiers={[width(36)]}>
                <T s={emoji(d.sym)} sz={14} />
              </Box>
              <T s={`${d.lo}  ${d.hi}`} sz={14} />
            </Row>
          ))
        : null}
    </Column>
  );
};

export default createWidget("WeatherWidget", WeatherWidget, EMPTY_WIDGET_PROPS);
