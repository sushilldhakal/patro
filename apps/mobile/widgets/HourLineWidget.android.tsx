"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Box, Column, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, height, paddingAll, size, width } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/**
 * "समय रेखा" — the place on its side of the world (Android, Glance), redrawn per size:
 *  small  the globe for the place's side of the world with a red hour line, the place, weather and time
 *  tall   "Clock & map": the time, weekday, BS date and weather; the globe; the place with its region and UTC offset;
 *         the Sun's day as 24 hour boxes with sunrise and sunset; two other cities' times
 * Glance has no ticking clock: each time is worked out when the widget is drawn, from the 12-hour mark the app sends.
 * Nothing from outside this function is used.
 */
const HourLineWidget = (props: TodayWidgetProps, environment: { colorScheme?: string; widthDp?: number; heightDp?: number }) => {
  "widget";
  const dark = props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    card: dark ? "#2A2825" : "#EFE9DF", // design-ok
    red: "#E5484D", // design-ok
    day: dark ? "#E0A21B" : "#F2C14E", // design-ok
    night: dark ? "#2E3350" : "#C9CEE3", // design-ok
  };
  const w = environment.widthDp ?? 160;
  const h = environment.heightDp ?? 160;
  const hm = (from?: number) => {
    if (!from) return "";
    const m = ((Math.floor((Date.now() - from) / 60000) % 720) + 720) % 720;
    return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, "0")}`;
  };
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
  const globe = (props.globe ?? "").includes("americas") ? "🌎" : (props.globe ?? "").includes("europe") ? "🌍" : "🌏";
  const T = ({ s, sz, bold, color }: { s: string; sz: number; bold?: boolean; color?: string }) => (
    <Text color={color ?? c.text} maxLines={1} style={{ fontSize: sz, fontWeight: bold ? "700" : "400" }}>
      {s}
    </Text>
  );
  const root = [fillMaxSize(), background(c.bg), cornerRadius(22), paddingAll(12)];
  const time = hm(props.clockFrom);
  if (!time) {
    return (
      <Column modifiers={root}>
        <T s="—" sz={32} bold />
        <T s="Vedic Patro" sz={13} color={c.muted} />
      </Column>
    );
  }
  const wx = props.weather;
  const place = wx?.place ?? props.clocks?.[0]?.label ?? "";
  // The globe with the red hour line through it.
  const Globe = ({ d }: { d: number }) => (
    <Box contentAlignment="center" modifiers={[size(d, d)]}>
      <T s={globe} sz={Math.round(d * 0.7)} />
      <Box modifiers={[size(2, d), background(c.red)]} />
    </Box>
  );
  if (h < 250 || w < 220) {
    return (
      <Column modifiers={root}>
        <Row verticalAlignment="center">
          <Globe d={Math.min(64, h - 70)} />
          <Spacer modifiers={[width(6)]} />
          <T s={time} sz={24} bold />
        </Row>
        <Spacer modifiers={[height(6)]} />
        <T s={place} sz={14} bold />
        <T s={wx ? `${emoji(wx.sym)} ${wx.temp}` : (props.clocks?.[0]?.off ?? "")} sz={12} color={c.muted} />
      </Column>
    );
  }
  const [rise, set, now] = props.sunDay ?? [0.25, 0.75, 0.5];
  const bw = Math.floor((w - 24) / 24);
  return (
    <Column modifiers={root}>
      <Row verticalAlignment="center">
        <Column>
          <Row verticalAlignment="bottom">
            <T s={time} sz={46} bold />
            <Spacer modifiers={[width(4)]} />
            <T s={props.clockPart ?? ""} sz={13} color={c.muted} />
          </Row>
          <T s={`${props.weekday} · ${props.day} ${props.month}`} sz={14} bold color={c.red} />
          {wx ? <T s={`${emoji(wx.sym)} ${wx.temp}  ${wx.label}`} sz={13} color={c.muted} /> : null}
        </Column>
        <Spacer modifiers={[width(10)]} />
        <Box contentAlignment="center" modifiers={[size(96, 84), background(c.card), cornerRadius(14)]}>
          <Globe d={72} />
        </Box>
      </Row>
      <Spacer modifiers={[height(8)]} />
      <T s={place} sz={20} bold />
      <T s={[props.region, props.clocks?.[0]?.off].filter(Boolean).join(" · ")} sz={12} color={c.muted} />
      <Spacer modifiers={[height(8)]} />
      <Row>
        {Array.from({ length: 24 }, (_, i) => {
          const mid = (i + 0.5) / 24;
          return <Box key={i} modifiers={[size(bw - 1, 14), background(Math.floor(now * 24) === i ? c.red : mid >= rise && mid <= set ? c.day : c.night), cornerRadius(2)]} />;
        })}
      </Row>
      <T s={`☀↑ ${props.sunrise}   ☀↓ ${props.sunset}`} sz={12} color={c.muted} />
      <Spacer modifiers={[height(8)]} />
      <Row>
        {(props.clocks ?? []).slice(1, 3).map((k, i) => (
          <Box key={i} modifiers={[width(Math.floor((w - 24) / 2))]}>
            <Column>
              <T s={k.label} sz={12} color={c.muted} />
              <T s={`${hm(k.from)} ${k.part}`} sz={18} bold />
            </Column>
          </Box>
        ))}
      </Row>
    </Column>
  );
};

export default createWidget("HourLineWidget", HourLineWidget, EMPTY_WIDGET_PROPS);
