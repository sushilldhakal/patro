"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Box, Column, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, height, paddingAll, size, width } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/**
 * "दुई सहरको पात्रो" — your next entries in your time and a second city's (Android, Glance):
 * the second city's name, its hours from yours and its time; the next nine hours in your time over 12 boxes and in the
 * city's under them, the box now in red; then your next two entries in the coming two days.
 * Glance has no ticking clock: the time is worked out when the widget is drawn, from the 12-hour mark the app sends.
 * Nothing from outside this function is used.
 */
const TwoCityWidget = (props: TodayWidgetProps, environment: { colorScheme?: string; widthDp?: number; heightDp?: number }) => {
  "widget";
  const dark = props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    tick: dark ? "#3A3733" : "#DED7CB", // design-ok
    red: "#E5484D", // design-ok
  };
  const w = environment.widthDp ?? 300;
  const hm = (from: number) => {
    const m = ((Math.floor((Date.now() - from) / 60000) % 720) + 720) % 720;
    return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, "0")}`;
  };
  const T = ({ s, sz, bold, color }: { s: string; sz: number; bold?: boolean; color?: string }) => (
    <Text color={color ?? c.text} maxLines={1} style={{ fontSize: sz, fontWeight: bold ? "700" : "400" }}>
      {s}
    </Text>
  );
  const root = [fillMaxSize(), background(c.bg), cornerRadius(22), paddingAll(12)];
  const [me, other] = props.clocks ?? [];
  if (!me || !other) {
    return (
      <Column modifiers={root}>
        <T s="—" sz={32} bold />
        <T s="Vedic Patro" sz={13} color={c.muted} />
      </Column>
    );
  }
  const inner = w - 24;
  const nameW = 70;
  const markW = Math.floor((inner - nameW) / 3);
  const Marks = ({ marks, name }: { marks: string[]; name: string }) => (
    <Row>
      {marks.slice(0, 3).map((m, i) => (
        <Box key={i} modifiers={[width(markW)]}>
          <T s={m} sz={11} color={c.muted} />
        </Box>
      ))}
      <T s={name} sz={11} bold />
    </Row>
  );
  const bw = Math.floor((inner - nameW) / 12);
  const items = props.agenda.flatMap((d) => d.items.map((it) => ({ d: d.title, it }))).slice(0, 2);
  return (
    <Column modifiers={root}>
      <Row verticalAlignment="bottom">
        <T s={other.label} sz={17} bold />
        <Spacer modifiers={[width(6)]} />
        <T s={other.rel ?? other.off} sz={12} color={c.muted} />
        <Spacer modifiers={[width(10)]} />
        <T s={hm(other.from)} sz={17} bold color={c.red} />
      </Row>
      <Spacer modifiers={[height(6)]} />
      <Marks marks={me.marks ?? []} name={me.label} />
      <Row>
        {Array.from({ length: 12 }, (_, i) => (
          <Box key={i} modifiers={[size(bw - 2, 10), background(i ? c.tick : c.red), cornerRadius(2)]} />
        ))}
      </Row>
      <Marks marks={other.marks ?? []} name={other.label} />
      <Spacer modifiers={[height(8)]} />
      {items.length ? items.map(({ d, it }, i) => <T key={i} s={`${d}  ${it.time}  ${it.title}`} sz={13} />) : <T s={props.labels.noEvents ?? ""} sz={13} color={c.muted} />}
    </Column>
  );
};

export default createWidget("TwoCityWidget", TwoCityWidget, EMPTY_WIDGET_PROPS);
