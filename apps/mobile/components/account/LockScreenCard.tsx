import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
// The card and the island are pictures of iOS's own views, so they draw in the system font at the card's sizes.
import { Pressable, ScrollView, Text as SystemText, View, type LayoutChangeEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { withAlpha } from "@vedic-patro/design-tokens";
import { accountClasses } from "@vedic-patro/design-tokens/classes/account-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { isoToZoned } from "@vedic-patro/domain/calendar/event-time";
import { formatDigits } from "@vedic-patro/domain/calendar/bs-calendar";
import { useWidgetStylePick } from "@/components/account/SettingsPanel";
import { SiteFooter } from "@/components/branding/SiteFooter";
import { Ionicons } from "@/components/icons/Ionicons";
import { Chip } from "@/components/reminders/AddReminderForm";
import { Segmented } from "@/components/ui/Segmented";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { refreshWidgets } from "@/lib/notifications/sync";
import { useThemeColors } from "@/lib/theme-context";
import { previewCard, useCardBuilt } from "@/lib/widgets/panchanga-card";
import {
  CARD_CITIES,
  CARD_LAYOUTS,
  CARD_LOOKS,
  CARD_PARTS,
  CARD_SIZES,
  ISLAND_PICTURES,
  ISLAND_SHOWS,
  WATCH_WEATHER,
  type CardLook,
  type CardPart,
  type IslandShow,
  type PanchangaCardProps,
} from "@/widgets/panchanga-card-props";

// The card's own colours (widgets/PanchangaActivity.ios.tsx), for the preview.
const LOOKS = {
  night: { bg: "#141A3A", ink: "#EEF0FA", muted: "#C9CFF2", accent: "#F4D58D" }, // design-ok: the card's own colours
  day: { bg: "#FBF8F2", ink: "#1F1D1A", muted: "#6B655C", accent: "#0E5C5E" }, // design-ok
} as const;
// A sample iPhone: its wallpaper, frame and the Dynamic Island's own colours.
const PHONE = { wall: ["#3D3F63", "#7A6577", "#9A7C83"], frame: "#0B0B0D", island: "#000000", ink: "#FFFFFF", moon: "#F4D58D", button: "#00000059", icon: "#FFFFFF38" } as const; // design-ok: a Lock Screen sample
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
  clock: { marginTop: 48, fontSize: 96, fontWeight: "600", letterSpacing: -2 }, // design-ok: the Lock Screen clock's own size
} as const;
// Points of iOS's own views in the phone picture (the island, icons, Lock Screen buttons, the card) are iOS's sizes.
const CLS = {
  card: "w-full gap-[5px] overflow-hidden rounded-3xl", // design-ok: the card's own spacing
  item: "min-w-0 shrink flex-row items-center gap-1",
  island: "mt-3 h-[37px] w-[236px] flex-row items-center justify-between rounded-full px-4",
  icons: "mt-12 w-full flex-row flex-wrap gap-y-7 px-4",
  icon: "h-[62px] w-[62px] rounded-[16px]", // design-ok: an app icon's own size
  buttons: "mb-9 mt-6 w-full flex-row justify-between px-11",
  button: "h-[50px] w-[50px] items-center justify-center rounded-full",
  section: "rounded-3xl border border-border bg-card px-4",
  tiles: "flex-row flex-wrap justify-between gap-y-3",
  tile: "min-h-[56px] w-[48.5%] flex-row items-center gap-3 rounded-2xl border px-3.5 py-3",
  cityRow: "flex-row items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5",
  firstPill: "flex-row items-center gap-1 rounded-full border px-3 py-1.5",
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
const ISLAND_ICONS: Record<IslandShow, IonName> = { date: "calendar", city: "time", temp: "partly-sunny", moon: "moon", lagna: "planet" };
/** The card's SF Symbols, drawn in the preview with the nearest Ionicon. */
const ionFor = (sf: string): IonName =>
  sf.includes("bolt") ? "thunderstorm" : sf.includes("snow") ? "snow" : sf.includes("rain") || sf.includes("drizzle") ? "rainy" : sf.includes("fog") || sf.startsWith("cloud") ? "cloudy" : sf.startsWith("sun") ? "sunny" : "moon";

/** The minute, ticking: for the sample clock and the cities' clocks in the preview. */
function useMinute(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** The card as iOS lays it out (widgets/PanchangaActivity.ios.tsx), at its own size. */
function CardFace({ card, look, now }: { card: PanchangaCardProps | null; look: CardLook; now: number }) {
  const { lang } = useLocale();
  const c = LOOKS[look];
  const digits = (s: string) => formatDigits(s, lang === "en" ? "en" : "ne");
  // As the card draws it: the time since the city's 12-hour mark, 1:00 to 12:59.
  const sinceMark = (from: number) => {
    const m = Math.floor((now - from) / 60_000);
    return digits(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`);
  };
  const k = card?.size === "small" ? 0.88 : card?.size === "large" ? 1.12 : 1;
  const T = ({ s, size, bold, color }: { s: string; size: number; bold?: boolean; color?: string }) => (
    <SystemText style={{ color: color ?? c.ink, fontSize: size, fontWeight: bold ? "700" : "400" }} numberOfLines={1}>
      {s}
    </SystemText>
  );
  const item = (s: string, icon: IonName) =>
    s ? (
      <View className={CLS.item}>
        <Ionicons name={icon} size={11} color={c.accent} />
        <T s={s} size={12} color={c.muted} />
      </View>
    ) : null;
  const pair = (a: string, aIcon: IonName, b: string, bIcon: IonName) =>
    a || b ? (
      <View className="flex-row items-center justify-between gap-2.5">
        {item(a, aIcon)}
        {item(b, bIcon)}
      </View>
    ) : null;
  const sub = card ? [card.tithiOn ? card.tithiUntil : "", card.limbs].filter(Boolean).join(" · ") : "";
  const cities = card?.layout === "cities" && card.cityA;
  const dayShare = card && card.dayTo > card.dayFrom ? Math.min(1, Math.max(0, (now - card.dayFrom) / (card.dayTo - card.dayFrom))) : 0;
  const cityClock = (name: string, from: number) => (
    <View>
      <T s={name} size={12} bold color={c.muted} />
      <T s={sinceMark(from)} size={Math.round(22 * k)} bold />
    </View>
  );
  return (
    <View className={CLS.card} style={{ backgroundColor: c.bg, padding: card?.size === "large" ? 12 : 14 }}>
      {cities ? (
        <View className="flex-row items-center gap-4">
          {cityClock(card.cityA, card.cityAFrom)}
          {card.cityB ? cityClock(card.cityB, card.cityBFrom) : null}
          <View className="flex-1" />
          <View className="items-end gap-0.5">
            <Ionicons name="moon" size={Math.round(30 * k)} color={c.accent} />
            <T s={`${card.month} ${card.day} · ${card.weekday}`} size={12} bold color={c.muted} />
          </View>
        </View>
      ) : (
        <View className="flex-row items-center gap-3">
          <View className="min-w-0 flex-1">
            <T s={card ? `${card.month} ${card.day}, ${card.year}` : " "} size={Math.round(26 * k)} bold />
            {card?.tithiOn ? <T s={card.tithiFull} size={Math.round(16 * k)} bold color={c.accent} /> : null}
            {sub ? <T s={sub} size={12} color={c.muted} /> : null}
          </View>
          <View className="items-end gap-1">
            <Ionicons name="moon" size={Math.round(38 * k)} color={c.accent} />
            {card ? <T s={`${card.weekday} · ${card.adDate}`} size={12} bold color={c.muted} /> : null}
          </View>
        </View>
      )}
      {cities && (card.tithiOn || sub) ? <T s={[card.tithiOn ? card.tithiFull : "", sub].filter(Boolean).join(" · ")} size={Math.round(14 * k)} bold color={c.accent} /> : null}
      {card && card.dayFrom && card.dayTo > card.dayFrom ? (
        <View className="flex-row items-center gap-1.5">
          <Ionicons name={card.dayNight ? "moon" : "sunny"} size={11} color={c.accent} />
          <T s={card.dayStart} size={12} color={c.muted} />
          <View className="h-1 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: withAlpha(c.muted, 0.25) }}>
            <View className="h-full" style={{ width: `${Math.round(dayShare * 100)}%`, backgroundColor: c.accent }} />
          </View>
          <T s={card.dayEnd} size={12} color={c.muted} />
        </View>
      ) : null}
      {card ? pair(card.festival, "sparkles", card.weather, ionFor(card.weatherIcon || "cloud")) : null}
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
  useCardBuilt();
  const now = useMinute();
  const card = previewCard(look);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const clock = isoToZoned(new Date(now).toISOString(), zone).time;
  const digits = (s: string) => formatDigits(s, lang === "en" ? "en" : "ne");
  const islandValue = !card
    ? ""
    : card.island === "city" && card.cityFrom
      ? digits(`${Math.floor((now - card.cityFrom) / 3_600_000)}:${String(Math.floor((now - card.cityFrom) / 60_000) % 60).padStart(2, "0")}`)
      : card.islandText || `${card.month} ${card.day}`;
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
              <Ionicons name={card?.islandSymbol === "sun.max.fill" ? "sunny" : "moon"} size={16} color={PHONE.moon} />
              <View className="flex-row items-center gap-1">
                {card?.islandIcon ? <Ionicons name={ionFor(card.islandIcon)} size={12} color={PHONE.moon} /> : null}
                <SystemText style={[IOS.islandText, { color: PHONE.ink }]} numberOfLines={1}>
                  {islandValue || " "}
                </SystemText>
              </View>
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
function Tile({ icon, label, on, radio, onPress }: { icon: IonName; label: string; on: boolean; radio?: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={radio ? "radio" : "checkbox"}
      accessibilityState={radio ? { selected: on } : { checked: on }}
      className={cn(CLS.tile, on ? "border-border bg-background" : "border-dashed border-border")}
    >
      <Ionicons name={on ? icon : (`${icon}-outline` as IonName)} size={20} color={on ? colors.primary : colors.mutedForeground} />
      <Text className={cn("shrink text-base", on ? "text-foreground" : "text-muted-foreground")} style={nepaliTextStyle(15)} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Preferences → Lock Screen card: the card on or off (or only when weather comes), its look, layout and cities, its
 *  text size and rows, and the Dynamic Island, under a phone that shows each choice as it is made. Everything is free. */
export function LockScreenCardSettings() {
  const { t, lang } = useLocale();
  const router = useRouter();
  const colors = useThemeColors();
  // Opened before the app's first widget refresh (a deep link at launch, or Expo Go): build the card now for the preview.
  useEffect(() => {
    if (!previewCard("night")) void refreshWidgets(lang === "en" ? "en" : "ne", { preview: true }).catch(() => {});
  }, [lang]);
  const { style, pick, problem } = useWidgetStylePick();
  const [look, setLook] = useState<CardLook>(style.card === "off" ? "night" : style.card);
  const [mode, setMode] = useState<"lock" | "island">("lock");
  const [islandY, setIslandY] = useState(Infinity);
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
  const cityName = (id: string) => {
    const c = CARD_CITIES.find((x) => x.id === id);
    return c ? (lang === "en" ? c.en : c.ne) : "";
  };
  const showCities = style.layout === "cities" || style.island === "city";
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
              <Pressable onPress={() => router.push("/account/lock-screen-cities")} accessibilityRole="button" className="flex-row items-center gap-3 py-4">
                <View className="min-w-0 flex-1 gap-0.5">
                  <Text className={accountClasses.settingsRowTitle} style={nepaliTextStyle(15)}>
                    {t("ui.settings.card_cities")}
                  </Text>
                  <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(13)} numberOfLines={1}>
                    {(style.layout === "cities" ? [style.city, style.city2] : [style.city]).map(cityName).join(", ")}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
              </Pressable>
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

        <Section title={t("ui.settings.island")} onLayout={(e) => setIslandY(e.nativeEvent.layout.y)}>
          <Row title={t("ui.settings.island_picture")}>
            <Segmented value={style.picture} options={ISLAND_PICTURES.map((id) => ({ id, label: t(`ui.settings.island_picture_${id}`) }))} onChange={(picture) => islandPick({ picture })} />
            <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(13)}>
              {t("ui.settings.island_picture_note")}
            </Text>
          </Row>
          <Line />
          <Row title={t("ui.settings.island_side")}>
            <View className={CLS.tiles}>
              {ISLAND_SHOWS.map((id) => (
                <Tile key={id} radio icon={ISLAND_ICONS[id]} label={t(`ui.settings.island_${id}`)} on={style.island === id} onPress={() => islandPick({ island: id })} />
              ))}
            </View>
          </Row>
        </Section>
        <SiteFooter />
      </ScrollView>
    </View>
  );
}

/** Preferences → Lock Screen card → Cities: the cities for the two-city card and the Dynamic Island's clock. */
export function LockScreenCitySettings() {
  const { t, lang } = useLocale();
  const colors = useThemeColors();
  const { style, pick } = useWidgetStylePick();
  const two = style.layout === "cities";
  const now = useMinute();
  return (
    <View className="gap-3">
      <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(14)}>
        {t(two ? "ui.settings.card_cities_two" : "ui.settings.card_cities_one")}
      </Text>
      {CARD_CITIES.map((c) => {
        const first = style.city === c.id;
        const chosen = first || (two && style.city2 === c.id);
        return (
          <Pressable
            key={c.id}
            onPress={() => (chosen ? undefined : pick(two ? { city2: c.id } : { city: c.id }))}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: chosen }}
            className={CLS.cityRow}
          >
            <View className="min-w-0 flex-1">
              <Text className="text-base text-foreground" style={nepaliTextStyle(15)} numberOfLines={1}>
                {lang === "en" ? c.en : c.ne}
              </Text>
              <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(13)}>
                {formatDigits(isoToZoned(new Date(now).toISOString(), c.tz).time, lang === "en" ? "en" : "ne")}
              </Text>
            </View>
            {two && chosen ? (
              <Pressable
                onPress={() => (first ? undefined : pick({ city: c.id, city2: style.city }))}
                accessibilityRole="button"
                accessibilityState={{ selected: first }}
                className={cn(CLS.firstPill, first ? "border-foreground bg-foreground" : "border-border bg-background")}
              >
                <Ionicons name={first ? "star" : "star-outline"} size={13} color={first ? colors.background : colors.primary} />
                <Text className={cn("text-sm font-semibold", first ? "text-background" : "text-primary")} style={nepaliTextStyle(13)}>
                  {t("ui.settings.card_city_primary")}
                </Text>
              </Pressable>
            ) : null}
            <Ionicons name={chosen ? "checkmark-circle" : "ellipse-outline"} size={24} color={chosen ? colors.primary : colors.mutedForeground} />
          </Pressable>
        );
      })}
    </View>
  );
}
