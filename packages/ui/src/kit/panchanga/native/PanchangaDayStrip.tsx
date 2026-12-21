import { formatClockNepali } from "@vedic-patro/domain/panchanga/panchanga-format";
import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
// Plain RN text here: the app's Text drops inline font sizes, and this table sizes every label itself.
import { Pressable, StyleSheet, Text, Text as RNText, View } from "react-native";
import { useColorScheme } from "nativewind";
import Animated, {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { fontFamily, illustration, mobileRoles, withAlpha } from "@vedic-patro/design-tokens";
import { weatherClasses as wc } from "@vedic-patro/design-tokens/classes/weather-classes";
import { formatBsDate } from "@vedic-patro/domain/calendar/bs-date-format";
import { FactIcon } from "@vedic-patro/ui/kit/weather";
import { Sheet, Text as UiText } from "@vedic-patro/ui";
import { stripToneFill } from "@vedic-patro/design-tokens/classes/strip-tones";
import {
  bandDetail,
  bandLength,
  buildStripRows,
  DAY_W,
  GHATI_W,
  HOUR_ROW_H,
  LANE_H,
  nameSize,
  REACH_MAX,
  STICKY_MIN_W,
  stripHourLabel,
  stripDayData,
  stripNightBands,
  stripNow,
  stripSkyEvents,
  textWidth,
  type Band,
  type BandDetail,
  type StripDay,
  type StripMode,
  type StripReadyDay,
  type Tone,
} from "@vedic-patro/read-models/panchanga/day-strip";

export type { StripDay };
import { formatPakshaLabel } from "@vedic-patro/read-models/panchanga/panchanga-format";
import { useLocale } from "@vedic-patro/i18n/react";
import { nepaliTextStyle } from "../../../native/text-style";

function useTones() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = mobileRoles(isDark ? "dark" : "light");
  const fill = (tone: Tone, alt?: boolean) => stripToneFill(tone, alt, isDark, colors.foreground);
  const ink = (tone: Tone) => (tone === "bad" ? colors.danger : tone === "good" ? colors.success : colors.foreground);
  return { fill, ink, colors };
}

/**
 * A band's name and end time. In a long band it slides to the middle of the band's part on screen,
 * so the name stays in view while the strip scrolls; in a short one it shrinks a little to fit.
 */
function BandName({ band, height, scrollX, viewport, color }: { band: Band; height: number; scrollX: SharedValue<number>; viewport: SharedValue<number>; color: string }) {
  const { lang } = useLocale();
  const size = nameSize(lang);
  const width = band.w - 4;
  // Name and end time on one line; the bare clock when "until" does not fit; the name alone after that.
  const nameW = textWidth(band.name, size);
  const time = band.time && nameW + textWidth(band.time, size - 1) <= width ? band.time : band.clock && nameW + textWidth(band.clock, size - 1) <= width ? band.clock : undefined;
  const textW = Math.min(width, nameW + (time ? textWidth(time, size - 1) : 0));
  const sticky = band.w >= STICKY_MIN_W;
  const label = (
    <RNText
      numberOfLines={1}
      // A sticky name sizes its own box (no fit-to-width: with no width to fit, it shrank to a few points).
      adjustsFontSizeToFit={!sticky}
      minimumFontScale={0.8}
      // A line as tall as the bar: Devanagari's tall ascent otherwise sat the name at the bar's top.
      style={{ color, fontSize: size, lineHeight: height, fontFamily: fontFamily.native.semibold, textAlign: "center" }}
    >
      {band.name}
      {time ? <RNText style={{ fontSize: band.compact ? size - 3 : size - 1, fontFamily: fontFamily.native.regular, opacity: 0.7 }}>{`  ${time}`}</RNText> : null}
    </RNText>
  );
  // Only a long band follows the scroll; a short one (hora, choghadiya) is a plain view, so the strip
  // does not mount a few hundred animated styles.
  if (!sticky) {
    return (
      <View pointerEvents="none" style={{ position: "absolute", left: 2, top: 0, height, width, justifyContent: "center", alignItems: "center" }}>
        {label}
      </View>
    );
  }
  return (
    <StickyName band={band} height={height} textW={textW} scrollX={scrollX} viewport={viewport}>
      {label}
    </StickyName>
  );
}

/** A row name held at the left edge from where its stretch starts; the next name overtakes and covers it (same width, on the card colour). */
function SpanLabel({ span, minW, scrollX, color, bg }: { span: { x: number; w: number; text: string }; minW: number; scrollX: SharedValue<number>; color: string; bg: string }) {
  const style = useAnimatedStyle(() => ({
    position: "absolute",
    left: span.x,
    top: 0,
    paddingHorizontal: 12, // design-ok: the row label inset the other rows get from px-3
    backgroundColor: bg,
    minWidth: minW,
    transform: [{ translateX: Math.max(0, scrollX.get() - span.x) }],
  }));
  return (
    <Animated.View style={style}>
      <RNText style={{ color, fontSize: 11 /* design-ok */, lineHeight: 18, fontFamily: fontFamily.native.semibold }}>{span.text}</RNText>
    </Animated.View>
  );
}

function StickyName({ band, height, textW, scrollX, viewport, children }: { band: Band; height: number; textW: number; scrollX: SharedValue<number>; viewport: SharedValue<number>; children: React.ReactNode }) {
  // The name's real width, once drawn: the estimate runs long, which left a gap between the name and the band's
  // end (the name was pushed off the edge early, with a stretch of empty band after it).
  const realW = useSharedValue(textW);
  // Every style here, none beside it: a plain style next to an animated one in an array is dropped,
  // and the name lost its place and width (long bars showed no name, or one cut at the bar's end).
  const box = useAnimatedStyle(() => {
    const w = realW.get();
    const lo = Math.max(band.x + 4, scrollX.get() + 8);
    // Read live: captured as a plain number it stayed 0 after a rebuild, and long names went off screen.
    const hi = Math.min(band.x + band.w - 4, scrollX.get() + (viewport.get() || 400) - 8);
    // Room for the whole name on screen: centred there. Less: it stays at the screen edge, held inside its own band
    // (never jumping to the band's middle), and slides off only with the band's end.
    const left = hi - lo >= w ? (lo + hi) / 2 - w / 2 : Math.min(lo, band.x + band.w - 4 - w);
    return {
      position: "absolute" as const,
      left: 0,
      top: 0,
      height,
      maxWidth: band.w - 4,
      justifyContent: "center" as const,
      alignItems: "center" as const,
      transform: [{ translateX: left - band.x }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={box} onLayout={(e) => realW.set(e.nativeEvent.layout.width)}>
      {children}
    </Animated.View>
  );
}

/**
 * The daily panchanga as a table that slides sideways, the way the weather page's hourly table
 * does: each row's name on a line of its own above it (held at the left while the row scrolls),
 * several days end to end, a line where each day (sunrise) begins, its name held at the top left.
 */
export const PanchangaDayStrip = memo(function PanchangaDayStrip({ days, browsedAd, todayAd, nowMin, mode = "Day-Night" }: { days: StripDay[]; browsedAd: string; todayAd: string; nowMin?: number; mode?: StripMode }) {
  const { lang, digits, t } = useLocale();
  const { fill, ink, colors } = useTones();
  const viewport = useSharedValue(0);
  const scrollRef = useRef<Animated.ScrollView>(null);
  const opened = useRef<string | null>(null);
  const laidOut = useRef(false);
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollX.set(e.contentOffset.x);
  });
  const pinned = useAnimatedStyle(() => ({ alignSelf: "flex-start" as const, transform: [{ translateX: Math.max(0, scrollX.get()) }] }));
  const [dayAt, setDayAt] = useState(0);
  const heldW = useSharedValue(0);
  const cardColor = colors.card;
  // The held name is pushed off to the left by the next day's name, instead of sitting over it.
  const heldPush = useAnimatedStyle(() => {
    const nextStart = (Math.floor(Math.max(0, scrollX.get()) / DAY_W) + 1) * DAY_W - scrollX.get();
    // All of it here: a plain style beside an animated one in an array is dropped.
    return { position: "absolute", left: 0, top: 0, backgroundColor: cardColor, transform: [{ translateX: Math.min(0, nextStart - heldW.get()) }] };
  });
  useAnimatedReaction(
    () => Math.max(0, Math.floor((scrollX.get() + 1) / DAY_W)),
    (k, prev) => {
      if (k !== prev) scheduleOnRN(setDayAt, k);
    },
  );

  // Days end to end only while each is loaded: a gap would shift every later day.
  const ready = useMemo(() => {
    const out: StripReadyDay[] = [];
    for (const day of days) {
      const data = stripDayData(day, mode);
      if (!data) break;
      out.push({ day, data });
    }
    return out;
    // `digits` changes with the language and the 12 / 24-hour clock, which the labels are made in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digits, mode, days[0]?.p, days[1]?.p, days[2]?.p, days[0]?.civil, days[1]?.civil, days[2]?.civil]);
  // Where the live time falls. Each strip day runs sunrise to sunrise, so before today's sunrise
  // (00:48 on Thursday) the time is still yesterday's Vedic day, near that day's end.
  const now = stripNow(ready, todayAd, nowMin);
  const nowX = now?.x ?? null;
  const browsedIdx = Math.max(0, ready.findIndex((r) => r.day.dateAd === browsedAd));
  // Like the weather table opening at "Now": today opens at the current hour, any other day at its sunrise.
  // Done on the scroll view's layout, once per view: when the tree is rebuilt (a language switch) the
  // new view starts at 0, and the held names must start there too, not where the old view was.
  const firstDay = ready[0]?.day.dateAd ?? null;
  const openAt = nowX != null ? Math.max(0, nowX - 2 * 35) : browsedIdx * DAY_W;
  const setScrollView = useCallback(
    (view: Animated.ScrollView | null) => {
      if (view && view !== scrollRef.current) {
        opened.current = null;
        laidOut.current = false;
        scrollX.set(0);
      }
      scrollRef.current = view;
    },
    [scrollX],
  );
  // A scroll sent before the new view is laid out is dropped, so wait for its layout; the scroll
  // event then moves the held names (setting them here put them off screen when it was dropped).
  const open = () => {
    if (!firstDay || !laidOut.current || opened.current === firstDay) return;
    opened.current = firstDay;
    scrollRef.current?.scrollTo({ x: openAt, animated: false });
  };
  useEffect(open);
  const [picked, setPicked] = useState<Band | null>(null);
  const rows = useMemo(
    () =>
      buildStripRows(
        ready.map((r) => r.data),
        ready.map((r) => (r.day.p ? formatPakshaLabel(r.day.p, lang) : undefined)),
        lang,
        digits,
        (time: string) => t("now_hero.until", { time }),
      ),
    [ready, lang, digits, t],
  );
  if (ready.length === 0) return <View className="mx-3 my-3 h-[320px] rounded-lg bg-muted/40" />;

  const width = ready.length * DAY_W;
  const hourLabel = (hour: number) => stripHourLabel(hour, digits);
  const dayName = (r: (typeof ready)[number]) => {
    const weekday = lang === "en" ? r.data.weekdayEn : r.data.weekdayNe;
    const date = r.day.p?.bs_date ? formatBsDate(r.day.p.bs_date, lang, digits) : r.day.dateAd;
    // "Today" is the Vedic day the live time is in, not the civil date.
    const today = now && ready[now.day] === r ? `${t("today")} · ` : "";
    return `${today}${weekday} · ${date}`;
  };
  const held = ready[Math.min(dayAt, ready.length - 1)];

  return (
    <View
      className="border-y border-border bg-card"
      onLayout={(e) => viewport.set(e.nativeEvent.layout.width)}
    >
      <Animated.ScrollView ref={setScrollView} onLayout={() => {
          laidOut.current = true;
          open();
        }}
        horizontal showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={onScroll}>
        <View style={{ width }}>
          {/* Night, behind everything: sunset to the next sunrise of each day. */}
          {ready.map((r, di) =>
            stripNightBands(r.data).map(([from, to]) => (
              <View
                key={`night-${di}-${from}`}
                pointerEvents="none"
                style={{ position: "absolute", top: 0, bottom: 0, left: di * DAY_W + from * GHATI_W, width: (to - from) * GHATI_W, backgroundColor: withAlpha(colors.foreground, 0.04) }}
              />
            )),
          )}

          {/* Each day's start and the live time, behind the bars so they never run through a name. */}
          {nowX != null ? (
            <View pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, left: nowX, width: 2, backgroundColor: colors.danger }} />
          ) : null}
          {ready.slice(1).map((r, i) => (
            <View key={`line-${r.day.dateAd}`} pointerEvents="none" className={wc.dayLine} style={{ left: (i + 1) * DAY_W - 1 }} />
          ))}

          <View className="flex-row">
            {ready.map((r) => (
              <View key={r.day.dateAd} style={{ width: DAY_W }} className={wc.dayHead}>
                <Text className={wc.dayHeadText} style={nepaliTextStyle()} numberOfLines={1}>
                  {dayName(r)}
                </Text>
              </View>
            ))}
          </View>

          <View>
          {/* Clock hours, and when the sun and moon rise and set. */}
          <View className="border-t border-border" style={{ height: HOUR_ROW_H }}>
            {ready.map((r, di) => (
              <Fragment key={`hours-${di}`}>
                {r.data.civilHourTicks.map(({ hour, g }) => (
                  <Text key={`${di}-${hour}-${g}`} className="text-xs text-foreground" style={{ position: "absolute", left: di * DAY_W + g * GHATI_W + 3, top: 3 }}>
                    {hourLabel(hour)}
                  </Text>
                ))}
                {stripSkyEvents(r.data).map((ev) => (
                  <View key={`${di}-${ev.key}`} className="flex-row items-center" style={{ position: "absolute", left: Math.max(2, di * DAY_W + ev.g * GHATI_W - 8), top: 20, gap: 1 }}>
                    <FactIcon icon={{ kind: "icon", name: ev.icon }} size={18} />
                    <RNText style={{ color: ev.sun ? illustration.orange53b : colors.mutedForeground, fontSize: 11 /* design-ok */, fontFamily: fontFamily.native.semibold }}>
                      {formatClockNepali(ev.label, lang) ?? digits(ev.label)}
                    </RNText>
                  </View>
                ))}
              </Fragment>
            ))}
          </View>

          {rows.map((row) => (
            <Fragment key={row.key}>
              {/* Over the hour lines and the day line (zIndex), on the card colour so they pass behind it. */}
              <View className={row.labelSpans ? "border-y border-border" : "border-y border-border px-3"} style={{ zIndex: 1 }}>
                {row.labelSpans ? (
                  <View style={{ height: 18 }}>
                    {row.labelSpans.map((sp) => (
                      <SpanLabel key={sp.x} span={sp} minW={Math.max(...row.labelSpans!.map((x) => textWidth(x.text, 11))) + 24} scrollX={scrollX} color={colors.mutedForeground} bg={cardColor} />
                    ))}
                  </View>
                ) : (
                <Animated.View style={pinned}>
                  <View className="flex-row items-center bg-card pr-2">
                    <RNText style={{ color: colors.mutedForeground, fontSize: 11 /* design-ok */, lineHeight: 18, fontFamily: fontFamily.native.semibold }}>
                      {row.dayLabels?.[Math.min(dayAt, row.dayLabels.length - 1)] ?? row.label}
                    </RNText>
                  </View>
                </Animated.View>
                )}
              </View>
              <View style={{ height: row.height + 6 }}>
                {row.bands.map((b) => {
                  const h = b.h ?? (b.lane != null ? LANE_H - 2 : row.height);
                  const top = b.top ?? 3 + (b.lane ?? 0) * LANE_H;
                  // A window too short for its name: the name sits beside the band in the row (its lane is kept
                  // clear), not inside it, where the band's own width cut it to "गुलि…".
                  const runsOn = b.lane != null && b.w < (b.reach ?? 0);
                  return (
                    <Fragment key={b.key}>
                      <Pressable onPress={() => setPicked(b)} style={{ position: "absolute", left: b.x + 1, top, width: Math.max(0, b.w - 2), height: h, borderRadius: 5 /* design-ok */, backgroundColor: fill(b.tone, b.alt), overflow: "hidden" }}>
                        {!runsOn && b.w > 16 ? <BandName band={{ ...b, x: b.x + 1 }} height={h} scrollX={scrollX} viewport={viewport} color={ink(b.tone)} /> : null}
                      </Pressable>
                      {b.changeover ? (
                        <View
                          pointerEvents="none"
                          style={{ position: "absolute", left: b.x - 1, top: top - 2, width: 2.5, height: h + 4, borderRadius: 1 /* design-ok */, backgroundColor: withAlpha(colors.foreground, 0.55) }}
                        />
                      ) : null}
                      {runsOn ? (
                        <RNText
                          numberOfLines={1}
                          style={{ position: "absolute", left: b.x + 5, top, width: REACH_MAX, height: h, lineHeight: h, color: ink(b.tone), fontSize: nameSize(lang) - 1, fontFamily: fontFamily.native.semibold }}
                        >
                          {b.name}
                        </RNText>
                      ) : null}
                    </Fragment>
                  );
                })}
              </View>
            </Fragment>
          ))}

          {/* Every hour, a thin line down through all the rows (behind the row names only). */}
          {ready.map((r, di) =>
            r.data.civilHourTicks.map(({ hour, g }) => (
              <View
                key={`grid-${di}-${hour}-${g}`}
                pointerEvents="none"
                style={{ position: "absolute", top: 0, bottom: 0, left: di * DAY_W + g * GHATI_W, width: StyleSheet.hairlineWidth, backgroundColor: withAlpha(colors.foreground, 0.14) }}
              />
            )),
          )}
          </View>

        </View>
      </Animated.ScrollView>
      {held ? (
        // Plain styles on the animated view: className is not applied to it.
        <Animated.View
          pointerEvents="none"
          onLayout={(e) => heldW.set(e.nativeEvent.layout.width)}
          style={heldPush}
        >
          <View className={wc.dayHead}>
            <Text className={wc.dayHeadText} style={nepaliTextStyle()} numberOfLines={1}>
              {dayName(held)}
            </Text>
          </View>
        </Animated.View>
      ) : null}
      <Sheet open={picked != null} onClose={() => setPicked(null)} title={picked?.row?.label ?? picked?.title ?? ""} closeLabel={t("common.close")} maxHeightPercent={70}>
        {picked ? <BandInfo d={bandDetail(picked, ready.map((r) => r.day), lang)} /> : null}
      </Sheet>
    </View>
  );
});

/** A tapped band: its full name and शुभ/अशुभ, when it starts and ends, how long it lasts, and what it is. */
function BandInfo({ d }: { d: BandDetail }) {
  const { t, digits } = useLocale();
  const lasts = d.minutes == null ? null : bandLength(d.minutes, t, digits);
  const edge = (label: string, e: BandDetail["start"], missing: string) => (
    <View className={wc.bandEdge}>
      <UiText className={wc.bandEdgeLabel}>{label}</UiText>
      <UiText className={wc.bandEdgeClock}>{e?.clock ?? "—"}</UiText>
      <UiText className={wc.bandEdgeDate}>{e ? e.date : missing}</UiText>
    </View>
  );
  return (
    <View className={wc.bandSheet}>
      <View className={wc.bandHead}>
        <UiText className={wc.bandName}>{d.lord ? t("panchanga.day_cycle.hora_of", { name: d.lord }) : d.name}</UiText>
        {d.tone ? (
          <View className={`${wc.bandPill} ${d.tone === "good" ? wc.bandPillGood : wc.bandPillBad}`}>
            <UiText className={`${wc.bandPillText} ${d.tone === "good" ? wc.bandPillTextGood : wc.bandPillTextBad}`}>
              {t(d.tone === "good" ? "panchanga.day_cycle.good" : "panchanga.day_cycle.bad")}
            </UiText>
          </View>
        ) : null}
      </View>
      <View className={wc.bandTimes}>
        {edge(t("panchanga.day_cycle.starts"), d.start, t("panchanga.day_cycle.before_view"))}
        <View className={wc.bandEdgeDivider} />
        {edge(t("panchanga.day_cycle.ends"), d.end, t("panchanga.day_cycle.after_view"))}
      </View>
      {lasts ? <UiText className={wc.bandLasts}>{`${t("panchanga.day_cycle.lasts")} · ${lasts}`}</UiText> : null}
      {d.about.length ? (
        <View className={wc.bandAbout}>
          {d.about.map((k) => <UiText key={k} className={wc.bandAboutText}>{t(k)}</UiText>)}
        </View>
      ) : null}
    </View>
  );
}
