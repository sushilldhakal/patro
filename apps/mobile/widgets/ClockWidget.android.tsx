"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Box, Column, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, height, paddingAll, size, width } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/**
 * "घडी" — a clock with the day's Sun (Android, Glance), redrawn per size (widthDp / heightDp):
 *  small   the time, the weekday and BS date, sunrise and sunset
 *  wide    the time and date beside the tithi and weather, the Sun's day as 24 hour boxes (day, night, red at now)
 *  tall    then the place with its region and UTC offset, the next hours' weather and the full tithi
 * Glance has no ticking clock: the time is worked out each time the widget is drawn (the app's refresh, the hourly
 * background run, the launcher), from the 12-hour mark the app sends. Nothing from outside this function is used.
 */
const ClockWidget = (props: TodayWidgetProps, environment: { colorScheme?: string; widthDp?: number; heightDp?: number }) => {
  "widget";
  const dark = props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    red: dark ? "#FF6B5E" : "#C62828", // design-ok
    day: dark ? "#E0A21B" : "#F2C14E", // design-ok
    night: dark ? "#2E3350" : "#C9CEE3", // design-ok
  };
  const w = environment.widthDp ?? 250;
  const h = environment.heightDp ?? 180;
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
  // The time now, from the 12-hour mark the app sent ("10:05").
  const hm = (from?: number) => {
    if (!from) return "";
    const m = ((Math.floor((Date.now() - from) / 60000) % 720) + 720) % 720;
    return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, "0")}`;
  };
  const T = ({ s, sz, bold, color, lines }: { s: string; sz: number; bold?: boolean; color?: string; lines?: number }) => (
    <Text color={color ?? c.text} maxLines={lines ?? 1} style={{ fontSize: sz, fontWeight: bold ? "700" : "400" }}>
      {s}
    </Text>
  );
  const root = [fillMaxSize(), background(c.bg), cornerRadius(22), paddingAll(14)];
  const time = hm(props.clockFrom);
  if (!time) {
    return (
      <Column modifiers={root}>
        <T s="—" sz={36} bold />
        <T s="Vedic Patro" sz={13} color={c.muted} />
      </Column>
    );
  }
  const wx = props.weather;
  const date = `${props.weekday} · ${props.day} ${props.month}`;
  const clock = (
    <Row verticalAlignment="bottom">
      <T s={time} sz={w < 220 ? 40 : 48} bold />
      <Spacer modifiers={[width(4)]} />
      <T s={props.clockPart ?? ""} sz={13} color={c.muted} />
    </Row>
  );
  const sun = <T s={`☀↑ ${props.sunrise}   ☀↓ ${props.sunset}`} sz={12} color={c.muted} />;
  if (w < 220) {
    return (
      <Column modifiers={root}>
        {clock}
        <T s={date} sz={14} bold color={c.red} />
        <Spacer modifiers={[height(6)]} />
        <T s={props.tithi} sz={12} color={c.muted} />
        {sun}
      </Column>
    );
  }
  // The Sun's day by the hour: day boxes between sunrise and sunset, the hour now in red.
  const [rise, set, now] = props.sunDay ?? [0.25, 0.75, 0.5];
  const bw = Math.floor((w - 28) / 24);
  const bar = (
    <Row>
      {Array.from({ length: 24 }, (_, i) => {
        const mid = (i + 0.5) / 24;
        const color = Math.floor(now * 24) === i ? c.red : mid >= rise && mid <= set ? c.day : c.night;
        return <Box key={i} modifiers={[size(bw - 1, 14), background(color), cornerRadius(2)]} />;
      })}
    </Row>
  );
  const side = (
    <Column>
      <T s={props.tithi} sz={14} bold />
      {wx ? <T s={`${emoji(wx.sym)} ${wx.temp}  ${wx.label}`} sz={13} color={c.muted} /> : null}
    </Column>
  );
  const place = props.clocks?.[0];
  return (
    <Column modifiers={root}>
      <Row verticalAlignment="center">
        <Column>
          {clock}
          <T s={date} sz={14} bold color={c.red} />
        </Column>
        <Spacer modifiers={[width(14)]} />
        {side}
      </Row>
      {h >= 250 && wx ? (
        <Column>
          <Spacer modifiers={[height(8)]} />
          <T s={wx.place} sz={20} bold />
          <T s={[props.region, place?.off].filter(Boolean).join(" · ")} sz={12} color={c.muted} />
        </Column>
      ) : null}
      <Spacer modifiers={[height(10)]} />
      {bar}
      <Spacer modifiers={[height(4)]} />
      {sun}
      {h >= 250 ? (
        wx ? (
          <Column>
            <Spacer modifiers={[height(10)]} />
            <Row>
              {wx.hours.slice(0, 6).map((hr, i) => (
                <Box key={i} modifiers={[width(Math.floor((w - 28) / 6))]}>
                  <Column>
                    <T s={hr.t} sz={11} color={c.muted} />
                    <T s={`${emoji(hr.sym)} ${hr.c}`} sz={13} bold />
                  </Column>
                </Box>
              ))}
            </Row>
          </Column>
        ) : (
          <Column>
            <Spacer modifiers={[height(10)]} />
            <T s={props.tithiFull} sz={13} color={c.muted} lines={3} />
          </Column>
        )
      ) : null}
    </Column>
  );
};

export default createWidget("ClockWidget", ClockWidget, EMPTY_WIDGET_PROPS);
