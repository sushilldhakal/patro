import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
// The card and the island are pictures of iOS's own views, so they draw in the system font at the card's sizes.
import { Platform, Pressable, ScrollView, Text as SystemText, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { withAlpha } from "@vedic-patro/design-tokens";
import { accountClasses } from "@vedic-patro/design-tokens/classes/account-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { isoToZoned } from "@vedic-patro/domain/calendar/event-time";
import { formatDigits } from "@vedic-patro/domain/calendar/bs-calendar";
import { useWidgetStylePick } from "@/components/account/SettingsPanel";
import { SiteFooter } from "@/components/branding/SiteFooter";
import { Ionicons } from "@/components/icons/Ionicons";
import { openLocationPlaces } from "@/components/search/LocationPlacesScreen";
import { Chip } from "@/components/reminders/AddReminderForm";
import { Segmented } from "@/components/ui/Segmented";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { refreshWidgets } from "@/lib/notifications/sync";
import { useThemeColors } from "@/lib/theme-context";
import { usePanchangaLocation } from "@/lib/use-panchanga-location";
import { cardPlaces } from "@/lib/widgets/widget-style";
import { previewCard, useCardBuilt } from "@/lib/widgets/panchanga-card";
import {
  CARD_LAYOUTS,
  CARD_LOOKS,
  CHOGHA_COLOR,
  CARD_PARTS,
  CARD_SIZES,
  ISLAND_ITEMS,
  ISLAND_MAX,
  WATCH_WEATHER,
  type CardLook,
  type CardPart,
  type IslandBit,
  type IslandItem,
  type PanchangaCardProps,
} from "@/widgets/panchanga-card-props";

// The card's own colours (widgets/PanchangaActivity.ios.tsx), for the preview.
const LOOKS = {
  night: { tint: "#141A3AC7", tile: "#2B3468", ink: "#F2F3FB", muted: "#C9CFF2", accent: "#F4D58D" }, // design-ok: the card's own colours
  day: { tint: "#FBF8F2DE", tile: "#EADFC8", ink: "#1F1D1A", muted: "#5F594F", accent: "#0E5C5E" }, // design-ok
} as const;
// A sample iPhone: its wallpaper, frame and the Dynamic Island's own colours.
const PHONE = { wall: ["#3D3F63", "#7A6577", "#9A7C83"], frame: "#0B0B0D", island: "#000000", ink: "#FFFFFF", soft: "#B9BDD6", moon: "#F4D58D", button: "#00000059", icon: "#FFFFFF38" } as const; // design-ok: a Lock Screen sample
// The phone is drawn at an iPhone's own size in points and scaled down, so the card in it is the real card in miniature.
const SCREEN_W = 393;
const SCREEN_H = 852;
const BEZEL = 12;
const SCALE = 0.72;
const VIEW_H = 270;
// Where the scaled phone stands in the window: its bottom half (the card) or its top (the Dynamic Island).
const PHONE_H = (SCREEN_H + BEZEL * 2) * SCALE;
const SHIFT = { lock: VIEW_H + 18 - PHONE_H, island: 26 } as const;

// iOS's own type and corners in the phone picture.
const IOS = {
  screen: { flex: 1, alignItems: "center", overflow: "hidden", borderRadius: 56 }, // design-ok: the screen's own corner
  islandText: { fontSize: 13, fontWeight: "600" }, // design-ok: the island's own size
  islandSmall: { fontSize: 10, lineHeight: 14 }, // design-ok: two picks one over the other in the island
  clock: { marginTop: 48, fontSize: 96, fontWeight: "600", letterSpacing: -2 }, // design-ok: the Lock Screen clock's own size
} as const;
// Points of iOS's own views in the phone picture (the island, icons, Lock Screen buttons, the card) are iOS's sizes.
const CLS = {
  card: "w-full overflow-hidden rounded-3xl",
  item: "min-w-0 shrink flex-row items-center gap-1",
  island: "mt-3 h-[37px] min-w-[126px] flex-row items-center justify-between gap-24 rounded-full px-3.5",
  icons: "mt-12 w-full flex-row flex-wrap gap-y-7 px-4",
  icon: "h-[62px] w-[62px] rounded-[16px]", // design-ok: an app icon's own size
  buttons: "mb-9 mt-6 w-full flex-row justify-between px-11",
  button: "h-[50px] w-[50px] items-center justify-center rounded-full",
  section: "rounded-3xl border border-border bg-card px-4",
  tiles: "flex-row flex-wrap justify-between gap-y-3",
  tile: "min-h-[56px] w-[48.5%] flex-row items-center gap-3 rounded-2xl border px-3.5 py-3",
  order: "ml-auto h-6 w-6 items-center justify-center rounded-full bg-primary",
} as const;
type IonName = ComponentProps<typeof Ionicons>["name"];
const PART_ICONS: Record<CardPart, IonName> = {
  tithi: "moon",
  limbs: "flower",
  daylight: "sunny",
  festival: "sparkles",
  calendar: "calendar",
  tasks: "checkbox",
  weather: "partly-sunny",
};
const ISLAND_ICONS: Record<IslandItem, IonName> = { moon: "moon", sky: "sunny", date: "calendar", city: "time", temp: "thermometer", lit: "contrast", lagna: "planet" };
/** The card's SF Symbols, drawn in the preview with the nearest Ionicon. */
const ionFor = (sf: string): IonName =>
  sf.includes("bolt") ? "thunderstorm" : sf.includes("snow") ? "snow" : sf.includes("rain") || sf.includes("drizzle") ? "rainy" : sf.includes("fog") || sf.startsWith("cloud") ? "cloudy" : sf.startsWith("sun") ? "sunny" : "moon";

/**
 * A city's clock as the card's timer draws it: the time since its 12-hour mark, 1:00 to 12:59. A card still to come
 * (weather mode) counts from a later mark, so whole 12 hours are stepped off to read now.
 */
function sinceMark(now: number, from: number): string {
  const m = ((((Math.floor((now - from) / 60_000) - 60) % 720) + 720) % 720) + 60;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

/** The minute, ticking: for the sample clock and the cities' clocks in the preview. */
function useMinute(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** The card as iOS lays it out (widgets/PanchangaActivity.ios.tsx), at its own size: a player's card. */
function CardFace({ card, look, now }: { card: PanchangaCardProps | null; look: CardLook; now: number }) {
  const { lang } = useLocale();
  const c = LOOKS[look];
  const digits = (s: string) => formatDigits(s, lang === "en" ? "en" : "ne");
  const angas = card && card.limbsOn !== false ? (card.angas ?? card.limbs) : "";
  const cities = card?.layout === "cities" && card.cityA;
  const festival = card && card.festivalOn !== false ? card.festival : "";
  const hasDay = Boolean(card && card.dayFrom && card.dayTo > card.dayFrom);
  const bar = Boolean(card && hasDay && card.daylightOn !== false);
  const rows = card ? [angas, bar, festival || card.weather, card.event || card.task].filter(Boolean).length : 0;
  // As the activity: every row on = a smaller cover and tighter gaps.
  const dense = rows >= 4;
  const k = card?.size === "small" ? 0.9 : card?.size === "large" && !dense ? 1.1 : 1;
  const T = ({ s, size, bold, medium, color }: { s: string; size: number; bold?: boolean; medium?: boolean; color?: string }) => (
    <SystemText style={{ color: color ?? c.ink, fontSize: size, fontWeight: bold ? "700" : medium ? "500" : "400" }} numberOfLines={1}>
      {s}
    </SystemText>
  );
  const item = (s: string, icon: IonName) =>
    s ? (
      <View className={CLS.item}>
        <Ionicons name={icon} size={12} color={c.accent} />
        <T s={s} size={13} color={c.muted} />
      </View>
    ) : null;
  const pair = (a: string, aIcon: IonName, b: string, bIcon: IonName) =>
    a || b ? (
      <View className="flex-row items-center justify-between gap-2.5">
        {item(a, aIcon)}
        {item(b, bIcon)}
      </View>
    ) : null;
  const dayShare = card && card.dayTo > card.dayFrom ? Math.min(1, Math.max(0, (now - card.dayFrom) / (card.dayTo - card.dayFrom))) : 0;
  const cityClock = (name: string, from: number) => (
    <View className="flex-row items-baseline gap-1">
      <T s={name} size={12} bold color={c.muted} />
      <T s={digits(sinceMark(now, from))} size={Math.round(20 * k)} bold />
    </View>
  );
  const until = card?.tithiOn ? card.tithiUntil : "";
  const small = card ? (cities ? [`${card.month} ${card.day}`, card.weekday, until] : [card.weekday, card.adDate, until]).filter(Boolean).join(" · ") : "";
  const cover = Math.round((dense ? 52 : 60) * k);
  const box = { backgroundColor: c.tint, paddingHorizontal: 16, paddingVertical: dense ? 12 : 14, gap: dense ? 6 : 9 }; // design-ok: the activity's own insets
  return (
    <View className={CLS.card} style={box}>
      <View className="flex-row items-center gap-3">
        <View className="items-center justify-center" style={{ width: cover, height: cover, borderRadius: Math.round(cover * 0.22), backgroundColor: c.tile }}>
          <Ionicons name="moon" size={Math.round(cover * 0.6)} color={c.accent} />
        </View>
        <View className="min-w-0 flex-1">
          {cities ? (
            <View className="flex-row gap-3">
              {cityClock(card.cityA, card.cityAFrom)}
              {card.cityB ? cityClock(card.cityB, card.cityBFrom) : null}
            </View>
          ) : (
            <T s={card ? `${card.month} ${card.day}, ${card.year}` : " "} size={Math.round(19 * k)} bold />
          )}
          {card?.tithiOn ? <T s={card.tithiFull} size={Math.round(15 * k)} bold color={c.accent} /> : null}
          <T s={small} size={13} color={c.muted} />
        </View>
      </View>
      {card && bar ? (
        <View className="flex-row items-center gap-2">
          <Ionicons name={card.dayNight ? "moon" : "sunny"} size={12} color={c.accent} />
          <T s={card.dayStart} size={12} medium color={c.muted} />
          <View className="flex-1 gap-1">
            <View className="h-1 overflow-hidden rounded-full" style={{ backgroundColor: withAlpha(c.muted, 0.25) }}>
              <View className="h-full" style={{ width: `${Math.round(dayShare * 100)}%`, backgroundColor: c.accent }} />
            </View>
            {card.chogha ? (
              <View className="flex-row gap-0.5">
                {[...card.chogha].map((t, i) => (
                  <View key={i} className="h-0.5 flex-1 rounded-full" style={{ backgroundColor: t === "g" ? CHOGHA_COLOR.g : t === "b" ? CHOGHA_COLOR.b : c.muted }} />
                ))}
              </View>
            ) : null}
          </View>
          <T s={card.dayEnd} size={12} medium color={c.muted} />
        </View>
      ) : null}
      {angas ? <T s={angas} size={13} medium /> : null}
      {card ? pair(festival, "sparkles", card.weather, ionFor(card.weatherIcon || "cloud")) : null}
      {card ? pair(card.event, "calendar", card.task, "checkbox") : null}
    </View>
  );
}

/**
 * A tilted iPhone at the top of the page, drawn at its own size and scaled down: its Lock Screen with the card, or,
 * once the reader is at the Dynamic Island's choices, its top with the island over the Home Screen.
 */
function PhonePreview({ look, mode }: { look: CardLook; mode: "lock" | "island" }) {
  const { lang } = useLocale();
  const colors = useThemeColors();
  const build = useCardBuilt();
  const now = useMinute();
  const card = previewCard(look, build);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const clock = isoToZoned(new Date(now).toISOString(), zone).time;
  const digits = (s: string) => formatDigits(s, lang === "en" ? "en" : "ne");
  // The island as the card draws it: one pick split either side of the camera (its symbol, or its name, left; its
  // value right), two a side each, three with the first two one over the other in small type.
  const one = (b: IslandBit | undefined, small = false) => {
    const text = [IOS.islandText, small && IOS.islandSmall, { color: PHONE.ink }];
    return !b ? null : b.from ? (
      <SystemText style={text} numberOfLines={1}>
        {digits(sinceMark(now, b.from))}
      </SystemText>
    ) : !b.text ? (
      <Ionicons name={ionFor(b.sym ?? "")} size={17} color={PHONE.moon} />
    ) : (
      <View className="flex-row items-center gap-0.5">
        {b.sym ? <Ionicons name={ionFor(b.sym)} size={small ? 9 : 13} color={PHONE.moon} /> : null}
        <SystemText style={text} numberOfLines={1}>
          {b.text}
        </SystemText>
      </View>
    );
  };
  const picks = [...(card?.islandLeft ?? []), ...(card?.islandRight ?? [])];
  // One pick in words, as the card does: the date whole left of the camera, else a symbol and its value, or the
  // name and the value (a rashi, a bare clock).
  const solo = picks.length === 1 && (picks[0]!.text || picks[0]!.from) ? picks[0] : undefined;
  const whole = solo?.k === "date";
  const lead = solo ? (
    whole ? (
      one({ k: "date", text: solo.text })
    ) : solo.sym ? (
      one({ k: solo.k, sym: solo.sym })
    ) : (
      <SystemText style={[IOS.islandText, { color: PHONE.soft }]} numberOfLines={1}>
        {solo.label}
      </SystemText>
    )
  ) : picks.length === 3 ? (
    <View>
      {one(picks[0], true)}
      {one(picks[1], true)}
    </View>
  ) : (
    one(picks[0])
  );
  const trail = solo ? (whole ? null : one({ k: solo.k, text: solo.text, from: solo.from })) : one(picks[picks.length === 3 ? 2 : 1]);
  const shift = useSharedValue<number>(SHIFT[mode]);
  useEffect(() => {
    shift.value = withTiming(SHIFT[mode], { duration: 420 });
  }, [mode, shift]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: shift.value }] }));
  const [width, setWidth] = useState(0);
  return (
    <View className="w-full overflow-hidden" style={{ height: VIEW_H }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View className="absolute inset-0" style={slide}>
        <View
          style={{
            position: "absolute",
            width: SCREEN_W + BEZEL * 2,
            height: SCREEN_H + BEZEL * 2,
            // Scaled about its centre: this puts the drawn phone's top edge at the window's top, centred across it.
            left: (width - SCREEN_W - BEZEL * 2) / 2,
            top: -((SCREEN_H + BEZEL * 2) * (1 - SCALE)) / 2,
            borderRadius: 68, // design-ok: an iPhone's own corner
            padding: BEZEL,
            backgroundColor: PHONE.frame,
            transform: [{ perspective: 1400 }, { rotateX: "14deg" }, { rotateY: "12deg" }, { rotateZ: "3deg" }, { scale: SCALE }],
          }}
        >
          <LinearGradient colors={[...PHONE.wall]} style={IOS.screen}>
            <View className={CLS.island} style={{ backgroundColor: PHONE.island }}>
              {lead}
              {trail}
            </View>
            {mode === "island" ? (
              <View className={CLS.icons}>
                {Array.from({ length: 16 }, (_, i) => (
                  <View key={i} className="w-1/4 items-center">
                    <View className={CLS.icon} style={{ backgroundColor: PHONE.icon }} />
                  </View>
                ))}
              </View>
            ) : (
              <>
                <SystemText style={[IOS.clock, { color: PHONE.ink }]}>{clock}</SystemText>
                <View className="flex-1" />
                <View className="w-full px-3.5">
                  <CardFace card={card} look={look} now={now} />
                </View>
                <View className={CLS.buttons}>
                  {(["flashlight", "camera"] as const).map((icon) => (
                    <View key={icon} className={CLS.button} style={{ backgroundColor: PHONE.button }}>
                      <Ionicons name={icon} size={22} color={PHONE.ink} />
                    </View>
                  ))}
                </View>
              </>
            )}
          </LinearGradient>
        </View>
      </Animated.View>
      {/* The phone fades into the page at both edges of the window. */}
      <LinearGradient pointerEvents="none" colors={[colors.background, withAlpha(colors.background, 0)]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: 48 }} />
      <LinearGradient pointerEvents="none" colors={[withAlpha(colors.background, 0), colors.background]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 28 }} />
    </View>
  );
}

/** A section: a small grey name over a card whose rows are split by thin lines. */
function Section({ title, children, onLayout }: { title: string; children: ReactNode; onLayout?: (e: LayoutChangeEvent) => void }) {
  return (
    <View className="gap-2" onLayout={onLayout}>
      <Text className="px-1 text-sm text-muted-foreground" style={nepaliTextStyle(14)}>
        {title}
      </Text>
      <View className={CLS.section}>{children}</View>
    </View>
  );
}
const Line = () => <View className="h-px bg-border" />;

/** One row of a section: its name over its control, or beside it (`inline`). */
function Row({ title, inline, children }: { title: string; inline?: boolean; children: ReactNode }) {
  return (
    <View className={cn("py-4", inline ? "flex-row items-center gap-3" : "gap-3")}>
      <Text className={accountClasses.settingsRowTitle} style={nepaliTextStyle(15)}>
        {title}
      </Text>
      {inline ? <View className="flex-1">{children}</View> : children}
    </View>
  );
}

/** A choice as a tile, two to a line: on = filled with a coloured icon, off = a dashed outline. */
function Tile({ icon, label, on, radio, dim, order, onPress }: { icon: IonName; label: string; on: boolean; radio?: boolean; dim?: boolean; order?: number; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={dim}
      accessibilityRole={radio ? "radio" : "checkbox"}
      accessibilityState={radio ? { selected: on, disabled: dim } : { checked: on, disabled: dim }}
      className={cn(CLS.tile, on ? "border-border bg-background" : "border-dashed border-border", dim && "opacity-40")}
    >
      <Ionicons name={on ? icon : (`${icon}-outline` as IonName)} size={20} color={on ? colors.primary : colors.mutedForeground} />
      <Text className={cn("shrink text-base", on ? "text-foreground" : "text-muted-foreground")} style={nepaliTextStyle(15)} numberOfLines={2}>
        {label}
      </Text>
      {order ? (
        <View className={CLS.order}>
          <Text className="text-xs font-semibold text-primary-foreground">{String(order)}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Preferences → Lock Screen card: the card on or off (or only when weather comes), its look, layout and cities, its
 *  text size and rows, and the Dynamic Island, under a phone that shows each choice as it is made. Everything is free. */
export function LockScreenCardSettings() {
  const { t, lang } = useLocale();
  // Opened before the app's first widget refresh (a deep link at launch, or Expo Go): build the card now for the preview.
  useEffect(() => {
    if (!previewCard("night", 0)) void refreshWidgets(lang === "en" ? "en" : "ne", { preview: true }).catch(() => {});
  }, [lang]);
  const { style, pick, problem } = useWidgetStylePick();
  const [look, setLook] = useState<CardLook>(style.card === "off" ? "night" : style.card);
  const [mode, setMode] = useState<"lock" | "island">("lock");
  const [islandY, setIslandY] = useState(Infinity);
  // Only iPhones with a Dynamic Island have a status bar this deep (59–68 pt; notched ones 44–50, iPads 20–24), on
  // the long side in landscape: the island's choices show only there.
  const insets = useSafeAreaInsets();
  const hasIsland = Platform.OS === "ios" && Math.max(insets.top, insets.left, insets.right) > 52;
  const state = style.card === "off" ? "off" : style.when === "weather" ? "weather" : "on";
  const setState = (s: typeof state) => (s === "off" ? pick({ card: "off" }) : pick({ card: look, when: s === "weather" ? "weather" : "always" }));
  const lockPick = (next: Parameters<typeof pick>[0]) => {
    setMode("lock");
    pick(next);
  };
  const islandPick = (next: Parameters<typeof pick>[0]) => {
    setMode("island");
    pick(next);
  };
  const { location } = usePanchangaLocation();
  const [cityA, cityB] = cardPlaces(style, { label: location.label, tz: location.params.timezone ?? "Asia/Kathmandu" }, lang === "en" ? "en" : "ne");
  // The app's own place picker (saved places, search to add one), in pick mode: the app's place stays.
  const chooseCity = (key: "city" | "city2") =>
    openLocationPlaces((p) => {
      const place = { label: p.label, tz: p.params.timezone ?? "Asia/Kathmandu" };
      // Picking the app's own place means "follow it": stored as no city, so the card moves when the place does
      // (a fixed copy kept showing an old city after the primary place changed).
      const own = key === "city" && p.label === location.label && place.tz === (location.params.timezone ?? "Asia/Kathmandu");
      lockPick(key === "city" ? { firstCity: own ? null : place } : { city2: place });
    });
  const two = style.layout === "cities";
  const showCities = two || [...style.left, ...style.right].includes("city");
  // The island's picks in order (the first in `left`, the rest in `right`): a tap adds one at the end, up to three,
  // or takes it off; one always stays.
  const picks = [...style.left, ...style.right];
  const togglePick = (id: IslandItem) => {
    const next = picks.includes(id) ? (picks.length > 1 ? picks.filter((x) => x !== id) : picks) : picks.length < ISLAND_MAX ? [...picks, id] : picks;
    if (next !== picks) islandPick({ left: next.slice(0, 1), right: next.slice(1) });
  };
  return (
    <View className={cn("min-h-0 w-full flex-1", accountClasses.column)}>
      <PhonePreview look={look} mode={mode} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-6 pb-6 pt-2"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const { contentOffset, layoutMeasurement } = e.nativeEvent;
          setMode(contentOffset.y + layoutMeasurement.height * 0.55 > islandY ? "island" : "lock");
        }}
      >
        <Section title={t("ui.settings.widgets_card")}>
          <Row title={t("ui.settings.card_page")}>
            <Segmented
              value={state}
              options={[
                { id: "off" as const, label: t("ui.settings.widgets_card_off") },
                { id: "on" as const, label: t("ui.settings.card_state_on") },
                { id: "weather" as const, label: t("ui.settings.card_state_weather") },
              ]}
              onChange={(s) => {
                setMode("lock");
                setState(s);
              }}
            />
            {problem ? (
              <Text className={cn(accountClasses.settingsRowText, "text-destructive")} style={nepaliTextStyle(13)}>
                {t("ui.settings.widgets_card_failed", { reason: problem })}
              </Text>
            ) : null}
          </Row>
          {state === "weather" ? (
            <>
              <Line />
              <Row title={t("ui.settings.card_watch")}>
                <View className="flex-row flex-wrap gap-2">
                  {WATCH_WEATHER.map((id) => (
                    <Chip
                      key={id}
                      label={t(`ui.settings.card_watch_${id}`)}
                      active={style.watch.includes(id)}
                      onPress={() => lockPick({ watch: style.watch.includes(id) ? style.watch.filter((x) => x !== id) : [...style.watch, id] })}
                    />
                  ))}
                </View>
                <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(13)}>
                  {t("ui.settings.card_watch_note")}
                </Text>
              </Row>
            </>
          ) : null}
          <Line />
          <Row title={t("ui.settings.card_look")}>
            <Segmented
              value={look}
              options={CARD_LOOKS.map((id) => ({ id, label: t(`ui.settings.widgets_card_${id}`) }))}
              onChange={(id) => {
                setLook(id);
                setMode("lock");
                if (style.card !== "off") pick({ card: id });
              }}
            />
          </Row>
          <Line />
          <Row title={t("ui.settings.card_layout")}>
            <Segmented value={style.layout} options={CARD_LAYOUTS.map((id) => ({ id, label: t(`ui.settings.card_layout_${id}`) }))} onChange={(layout) => lockPick({ layout })} />
          </Row>
          {showCities ? (
            <>
              <Line />
              <CityRow title={t(two ? "ui.settings.card_city_a" : "ui.settings.card_city")} place={cityA.label} onPress={() => chooseCity("city")} />
              {two ? (
                <>
                  <Line />
                  <CityRow title={t("ui.settings.card_city_b")} place={cityB.label} onPress={() => chooseCity("city2")} />
                </>
              ) : null}
            </>
          ) : null}
        </Section>

        <Section title={t("ui.settings.card_preview_lock")}>
          <Row title={t("ui.settings.card_size")} inline>
            <Segmented value={style.size} options={CARD_SIZES.map((id) => ({ id, label: t(`ui.settings.card_size_${id}`) }))} onChange={(size) => lockPick({ size })} />
          </Row>
          <Line />
          <View className={cn(CLS.tiles, "py-4")}>
            {CARD_PARTS.map((id) => (
              <Tile
                key={id}
                icon={PART_ICONS[id]}
                label={t(`ui.settings.card_part_${id}`)}
                on={style.parts.includes(id)}
                onPress={() => lockPick({ parts: style.parts.includes(id) ? style.parts.filter((x) => x !== id) : [...style.parts, id] })}
              />
            ))}
          </View>
        </Section>

        {hasIsland ? (
          <Section title={t("ui.settings.island")} onLayout={(e) => setIslandY(e.nativeEvent.layout.y)}>
            <Row title={t("ui.settings.island_picks")}>
              <View className={CLS.tiles}>
                {ISLAND_ITEMS.map((id) => {
                  const at = picks.indexOf(id);
                  return (
                    <Tile key={id} icon={ISLAND_ICONS[id]} label={t(`ui.settings.island_${id}`)} on={at >= 0} order={at >= 0 ? at + 1 : undefined} dim={at < 0 && picks.length >= ISLAND_MAX} onPress={() => togglePick(id)} />
                  );
                })}
              </View>
              <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(13)}>
                {t("ui.settings.island_note")}
              </Text>
            </Row>
          </Section>
        ) : null}
        <SiteFooter />
      </ScrollView>
    </View>
  );
}

/** A city of the card: its name on the right; a tap opens the app's place picker. */
function CityRow({ title, place, onPress }: { title: string; place: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${place}`} className="flex-row items-center gap-3 py-4">
      <Text className={cn("flex-1", accountClasses.settingsRowTitle)} style={nepaliTextStyle(15)} numberOfLines={1}>
        {title}
      </Text>
      <Text className={cn("max-w-[55%]", accountClasses.settingsRowText)} style={nepaliTextStyle(15)} numberOfLines={1}>
        {place}
      </Text>
      <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
    </Pressable>
  );
}
