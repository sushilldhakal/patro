"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { AccessoryWidgetBackground, HStack, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import { containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, widgetURL } from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps } from "./today-widget-props";

/**
 * "दैनिक श्लोक" — a verse a day on the Lock Screen (iOS), found in the widget gallery with nothing to set up: the
 * Gita from the day it is first drawn, or the document picked in the app (a document's page, or Widget Studio).
 *  rectangular  the document and verse number, then the verse or its meaning in up to four lines
 *  circular     ॐ over the verse number
 *  inline       the document and verse number
 *  Home Screen  the verse across the widget (medium and large are the screen's full width), the date under it
 * Nothing from outside this function is used.
 */
const VerseWidget = (props: TodayWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  const family = environment.widgetFamily ?? "accessoryRectangular";
  const v = props.verse;
  const link = [widgetURL(props.url || "vedicpatro://")];
  if (family === "accessoryCircular") {
    return (
      <ZStack modifiers={link}>
        <AccessoryWidgetBackground />
        <VStack spacing={-2}>
          <Text modifiers={[font({ size: 24, weight: "bold" })]}>ॐ</Text>
          {v?.label ? <Text modifiers={[font({ size: 10, weight: "semibold" }), lineLimit(1), minimumScaleFactor(0.6)]}>{v.label}</Text> : null}
        </VStack>
      </ZStack>
    );
  }
  if (family.startsWith("system")) {
    // Glass is drawn by iOS in the phone's own light or dark, so the ink follows the phone there, not the paper pick.
  const dark = props.backdrop === "glass" ? environment.colorScheme === "dark" : props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
    const c = dark ? { bg: "#1B1A18", ink: "#F3EFE8", muted: "#A39E94", teal: "#5FB8B3" } : { bg: "#FBF8F2", ink: "#1F1D1A", muted: "#7A7368", teal: "#0E5C5E" }; // design-ok: the widget runtime has no theme tokens
    const paper = props.backdrop === "clear" ? "clear" : props.backdrop === "glass" ? ({ type: "material", material: "ultraThin" } as const) : c.bg;
    const small = family === "systemSmall";
    const tall = family === "systemLarge" || family === "systemExtraLarge";
    const size = small ? 13 : tall ? 21 : 15;
    return (
      <VStack alignment="leading" spacing={small ? 4 : 8} modifiers={[containerBackground(paper, "widget"), frame({ maxWidth: 1000, maxHeight: 1000, alignment: "topLeading" }), ...link]}>
        <HStack spacing={6}>
          <Text modifiers={[font({ size: size - 1, weight: "bold", design: "serif" }), foregroundStyle(c.teal), lineLimit(1), minimumScaleFactor(0.7)]}>{v ? v.title : props.tithiFull || props.tithi}</Text>
          <Spacer />
          {small ? null : <Text modifiers={[font({ size: 12 }), foregroundStyle(c.muted), lineLimit(1)]}>{`${props.month} ${props.day} · ${props.weekday}`}</Text>}
        </HStack>
        {tall ? <Spacer /> : null}
        {v ? <Text modifiers={[font({ size, weight: "medium", design: "serif" }), foregroundStyle(c.ink), lineLimit(small ? 7 : tall ? 14 : 5), minimumScaleFactor(0.7)]}>{v.text}</Text> : null}
        <Spacer />
      </VStack>
    );
  }
  if (family === "accessoryInline") {
    return <Text modifiers={link}>{v ? `ॐ ${v.title}` : "ॐ"}</Text>;
  }
  return (
    <VStack alignment="leading" spacing={1} modifiers={[frame({ maxWidth: 1000, maxHeight: 1000, alignment: "topLeading" }), ...link]}>
      <Text modifiers={[font({ size: 13, weight: "bold", design: "serif" }), lineLimit(1), minimumScaleFactor(0.7)]}>{v ? v.title : "ॐ"}</Text>
      <Text modifiers={[font({ size: 12, weight: "medium", design: "serif" }), lineLimit(4), minimumScaleFactor(0.85)]}>{v ? v.text : props.tithiFull || props.tithi}</Text>
    </VStack>
  );
};

export default createWidget("VerseWidget", VerseWidget, EMPTY_WIDGET_PROPS);
