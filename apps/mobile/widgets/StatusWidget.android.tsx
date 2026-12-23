"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Box, Column, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, paddingAll, size, width } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps, type WidgetClock } from "./today-widget-props";

/**
 * "सहरको दिन" — each city's time and where it is in its day (Android, Glance):
 *  short  two cities, each a card: a sky tile for its part of the day, its name, weekday and BS date, the time, and
 *         under it the city's day as 24 hour boxes (night, morning, working hours, evening) with the hour now in red
 *  tall   "World time" and three such cards
 * Glance has no ticking clock: each time is worked out when the widget is drawn, from the 12-hour mark the app sends.
 * Nothing from outside this function is used.
 */
const StatusWidget = (props: TodayWidgetProps, environment: { colorScheme?: string; widthDp?: number; heightDp?: number }) => {
  "widget";
  const dark = props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    card: dark ? "#2A2825" : "#EFE9DF", // design-ok
    red: "#E5484D", // design-ok
  };
  const bars: Record<string, string> = {
    n: "#5B5FA8",
    m: "#E8B64A",
    w: "#7DB3E8",
    e: "#E58A5C",
  }; // design-ok
  const skies: Record<string, string> = {
    n: "#2B2F5E",
    m: "#F3C873",
    w: "#6FA8DC",
    e: "#D9774B",
  }; // design-ok
  const icons: Record<string, string> = { n: "🌙", m: "🌅", w: "☀", e: "🌇" };
  const w = environment.widthDp ?? 300;
  const h = environment.heightDp ?? 160;
  const hm = (from: number) => {
    const m = ((Math.floor((Date.now() - from) / 60000) % 720) + 720) % 720;
    return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, "0")}`;
  };
  const T = ({ s, sz, bold, color }: { s: string; sz: number; bold?: boolean; color?: string }) => (
    <Text color={color ?? c.text} maxLines={1} style={{ fontSize: sz, fontWeight: bold ? "700" : "400" }}>
      {s}
    </Text>
  );
  const root = [fillMaxSize(), background(c.bg), cornerRadius(22), paddingAll(10)];
  const cities: WidgetClock[] = props.clocks ?? [];
  if (!cities.length) {
    return (
      <Column modifiers={root}>
        <T s="—" sz={32} bold />
        <T s="Vedic Patro" sz={13} color={c.muted} />
      </Column>
    );
  }
  const tall = h >= 250;
  const shown = cities.slice(0, tall ? 3 : 2);
  const inner = w - 20 - 16;
  const bw = Math.floor(inner / 24);
  const cardH = Math.max(60, Math.floor((h - 20 - (tall ? 30 : 0) - (shown.length - 1) * 6) / shown.length));
  const Card = ({ k }: { k: WidgetClock }) => {
    const hour = k.h ?? 12;
    const part = (k.bar ?? "").charAt(hour) || (k.day ? "w" : "n");
    const tile = Math.min(36, cardH - 30);
    return (
      <Box modifiers={[fillMaxWidth(), height(cardH), background(c.card), cornerRadius(14), paddingAll(8)]}>
        <Column>
          <Row verticalAlignment="center">
            <Box contentAlignment="center" modifiers={[size(tile, tile), background(skies[part] ?? "#6FA8DC"), cornerRadius(8)]}>
              <T s={icons[part] ?? "☀"} sz={Math.round(tile * 0.5)} />
            </Box>
            <Spacer modifiers={[width(8)]} />
            <Box modifiers={[width(inner - tile - 8 - 86)]}>
              <Column>
                <T s={k.label} sz={14} bold />
                <T s={k.date ?? k.off} sz={11} color={c.muted} />
              </Column>
            </Box>
            <T s={hm(k.from)} sz={22} bold />
            <Spacer modifiers={[width(2)]} />
            <T s={k.part} sz={9} color={c.muted} />
          </Row>
          <Spacer modifiers={[height(6)]} />
          <Row>
            {Array.from({ length: 24 }, (_, i) => (
              <Box key={i} modifiers={[size(bw - 1, 8), background(i === hour ? c.red : (bars[(k.bar ?? "").charAt(i)] ?? "#5B5FA8")), cornerRadius(2)]} />
            ))}
          </Row>
        </Column>
      </Box>
    );
  };
  return (
    <Column modifiers={root}>
      {tall ? (
        <Row verticalAlignment="center" modifiers={[height(30)]}>
          <T s={props.labels.world ?? ""} sz={16} bold />
          <Spacer modifiers={[width(8)]} />
          <T s={`${props.weekday}, ${props.day} ${props.month}`} sz={13} color={c.muted} />
        </Row>
      ) : null}
      {shown.map((k, i) => (
        <Column key={i}>
          {i ? <Spacer modifiers={[height(6)]} /> : null}
          <Card k={k} />
        </Column>
      ))}
    </Column>
  );
};

export default createWidget("StatusWidget", StatusWidget, EMPTY_WIDGET_PROPS);
