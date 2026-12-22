"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Column, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, height, paddingAll, width } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/**
 * "बाँकी दिन" — the days to the reader's day or the next festival (Android, Glance), redrawn per size:
 *  narrow  the days left, the title, the weekday and date under them
 *  wide    the days left and title on the left, the weekday and date on the right
 * Nothing from outside this function is used.
 */
const CountdownWidget = (props: TodayWidgetProps, environment: { colorScheme?: string; widthDp?: number }) => {
  "widget";
  const dark = props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const bg = dark ? "#1B1A18" : "#FBF8F2"; // design-ok: the widget runtime has no theme tokens
  const ink = dark ? "#F3EFE8" : "#1F1D1A"; // design-ok
  const muted = dark ? "#A39E94" : "#7A7368"; // design-ok
  const red = dark ? "#FF6B5E" : "#C62828"; // design-ok
  const k = props.count;
  const T = ({ s, sz, bold, color }: { s: string; sz: number; bold?: boolean; color?: string }) => (
    <Text color={color ?? ink} maxLines={2} style={{ fontSize: sz, fontWeight: bold ? "700" : "400" }}>
      {s}
    </Text>
  );
  const root = [fillMaxSize(), background(bg), cornerRadius(22), paddingAll(14)];
  if (!k) {
    return (
      <Column modifiers={root}>
        <T s="—" sz={36} bold />
        <T s={props.empty || "Vedic Patro"} sz={13} color={muted} />
      </Column>
    );
  }
  const left = (
    <Column>
      <Row verticalAlignment="bottom">
        <T s={k.n} sz={44} bold />
        <Spacer modifiers={[width(4)]} />
        <T s={k.unit} sz={17} bold />
      </Row>
      <T s={k.title} sz={15} bold />
    </Column>
  );
  const date = (
    <Column>
      {k.weekday ? <T s={k.weekday} sz={12} color={muted} /> : null}
      {k.date ? <T s={k.date} sz={18} bold color={red} /> : null}
    </Column>
  );
  if ((environment.widthDp ?? 160) < 220) {
    return (
      <Column modifiers={root}>
        {left}
        <Spacer modifiers={[height(8)]} />
        {date}
      </Column>
    );
  }
  return (
    <Row modifiers={root}>
      {left}
      <Spacer modifiers={[width(16)]} />
      {date}
    </Row>
  );
};

export default createWidget("CountdownWidget", CountdownWidget, EMPTY_WIDGET_PROPS);
