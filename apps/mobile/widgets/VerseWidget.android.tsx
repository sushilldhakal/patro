"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Column, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, height, paddingAll } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/**
 * "दैनिक श्लोक" — a verse a day (Android, Glance): the Gita from the day it is first drawn, or the document picked in
 * the app. The document and verse number, the verse or its meaning in as many lines as the widget's height holds,
 * then the date. Nothing from outside this function is used.
 */
const VerseWidget = (props: TodayWidgetProps, environment: { colorScheme?: string; widthDp?: number; heightDp?: number }) => {
  "widget";
  const dark = props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const bg = dark ? "#1B1A18" : "#FBF8F2"; // design-ok: the widget runtime has no theme tokens
  const ink = dark ? "#F3EFE8" : "#1F1D1A"; // design-ok
  const muted = dark ? "#A39E94" : "#7A7368"; // design-ok
  const teal = dark ? "#5FB8B3" : "#0E5C5E"; // design-ok
  const h = environment.heightDp ?? 160;
  const w = environment.widthDp ?? 160;
  const sz = w < 220 ? 13 : 15;
  const root = [fillMaxSize(), background(bg), cornerRadius(22), paddingAll(14)];
  const v = props.verse;
  return (
    <Column modifiers={root}>
      <Text color={teal} maxLines={1} style={{ fontSize: sz, fontWeight: "700" }}>
        {v?.title ?? "ॐ"}
      </Text>
      <Spacer modifiers={[height(6)]} />
      <Text color={ink} maxLines={Math.max(2, Math.floor((h - 70) / (sz * 1.5)))} style={{ fontSize: sz + 1 }}>
        {v?.text ?? "Vedic Patro"}
      </Text>
      <Spacer modifiers={[height(6)]} />
      <Text color={muted} maxLines={1} style={{ fontSize: 12 }}>
        {`${props.weekday} · ${props.day} ${props.month}`}
      </Text>
    </Column>
  );
};

export default createWidget("VerseWidget", VerseWidget, EMPTY_WIDGET_PROPS);
