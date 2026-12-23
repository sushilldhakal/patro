"use no memo";
// The widget runtime has no react/compiler-runtime: React Compiler output (`_c(...)` memo caches in the
// helper components below) throws there and the widget draws blank. Keep this file out of the compiler.

import { Box, Column, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, paddingAll, width } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import { EMPTY_WIDGET_PROPS, type TodayWidgetProps, type WidgetClock } from "./today-widget-props";

/**
 * "विश्व समय" — the reader's place and two more cities (Android, Glance), redrawn per size (widthDp / heightDp):
 *  small   the first two cities, each its name and time
 *  wide    a card per city (three): its offset from UTC, name, day or night, the time on the right
 *  tall    "World time" and the date, the first city on a big card, the other two under it
 * Glance has no ticking clock: each time is worked out when the widget is drawn, from the 12-hour mark the app sends.
 * Nothing from outside this function is used.
 */
const ClocksWidget = (props: TodayWidgetProps, environment: { colorScheme?: string; widthDp?: number; heightDp?: number }) => {
  "widget";
  const dark = props.paper === "dark" || (props.paper !== "light" && environment.colorScheme === "dark");
  const c = {
    bg: dark ? "#1B1A18" : "#FBF8F2", // design-ok: the widget runtime has no theme tokens
    text: dark ? "#F3EFE8" : "#1F1D1A", // design-ok
    muted: dark ? "#A39E94" : "#7A7368", // design-ok
    tile: dark ? "#2A2825" : "#EFE9DF", // design-ok
    card: dark ? "#F3EFE8" : "#1F1D1A", // design-ok: the first city's card, the paper's ink turned over
    cardText: dark ? "#1F1D1A" : "#F3EFE8", // design-ok
    cardMuted: dark ? "#6E685E" : "#B5AEA3", // design-ok
  };
  const w = environment.widthDp ?? 250;
  const h = environment.heightDp ?? 180;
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
  const cities: WidgetClock[] = props.clocks ?? [];
  if (!cities.length) {
    return (
      <Column modifiers={root}>
        <T s="—" sz={32} bold />
        <T s="Vedic Patro" sz={13} color={c.muted} />
      </Column>
    );
  }
  const sky = (k: WidgetClock) => (k.day ? "☀" : "🌙");
  // One city as a row: offset and name on the left, the time on the right.
  const Line = ({ k, big, ink, soft, bg, rowH }: { k: WidgetClock; big: number; ink: string; soft: string; bg: string; rowH: number }) => (
    <Box modifiers={[fillMaxWidth(), height(rowH), background(bg), cornerRadius(14), paddingAll(8)]}>
      <Row verticalAlignment="center">
        <Box modifiers={[width(w - 24 - 16 - Math.round(big * 3.4))]}>
          <Column>
            <T s={`${sky(k)} ${k.off}`} sz={10} color={soft} />
            <T s={k.label} sz={Math.round(big * 0.55)} bold color={ink} />
          </Column>
        </Box>
        <T s={hm(k.from)} sz={big} bold color={ink} />
        <Spacer modifiers={[width(3)]} />
        <T s={k.part} sz={10} color={soft} />
      </Row>
    </Box>
  );
  if (w < 220) {
    return (
      <Column modifiers={root}>
        {cities.slice(0, 2).map((k, i) => (
          <Column key={i}>
            <T s={`${sky(k)} ${k.label}`} sz={13} bold color={c.muted} />
            <T s={hm(k.from)} sz={30} bold />
            <Spacer modifiers={[height(4)]} />
          </Column>
        ))}
      </Column>
    );
  }
  if (h >= 250) {
    const [first, ...rest] = cities;
    return (
      <Column modifiers={root}>
        <Row verticalAlignment="center">
          <T s={props.labels.world ?? ""} sz={16} bold />
          <Spacer modifiers={[width(8)]} />
          <T s={`${props.weekday}, ${props.day} ${props.month}`} sz={13} color={c.muted} />
        </Row>
        <Spacer modifiers={[height(8)]} />
        {first ? <Line k={first} big={40} ink={c.cardText} soft={c.cardMuted} bg={c.card} rowH={96} /> : null}
        {rest.slice(0, 2).map((k, i) => (
          <Column key={i}>
            <Spacer modifiers={[height(6)]} />
            <Line k={k} big={26} ink={c.text} soft={c.muted} bg={c.tile} rowH={60} />
          </Column>
        ))}
      </Column>
    );
  }
  const rowH = Math.max(36, Math.floor((h - 24 - 8) / 3));
  return (
    <Column modifiers={root}>
      {cities.slice(0, 3).map((k, i) => (
        <Column key={i}>
          {i ? <Spacer modifiers={[height(4)]} /> : null}
          <Line k={k} big={20} ink={i ? c.text : c.cardText} soft={i ? c.muted : c.cardMuted} bg={i ? c.tile : c.card} rowH={rowH} />
        </Column>
      ))}
    </Column>
  );
};

export default createWidget("ClocksWidget", ClocksWidget, EMPTY_WIDGET_PROPS);
