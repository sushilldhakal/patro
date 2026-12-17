import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { withAlpha } from "@vedic-patro/design-tokens";
import { accountClasses } from "@vedic-patro/design-tokens/classes/account-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { isoToZoned } from "@vedic-patro/domain/calendar/event-time";
import { formatDigits } from "@vedic-patro/domain/calendar/bs-calendar";
import { SettingsCard } from "@/components/account/AccountList";
import { CARD_SWATCH, StyleTile, useWidgetStylePick } from "@/components/account/SettingsPanel";
import { Ionicons } from "@/components/icons/Ionicons";
import { Chip } from "@/components/reminders/AddReminderForm";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";
import { refreshWidgets } from "@/lib/notifications/sync";
import { previewCard, useCardBuilt } from "@/lib/widgets/panchanga-card";
import { Segmented } from "@/components/ui/Segmented";
import {
  CARD_CITIES,
  CARD_LAYOUTS,
  CARD_LOOKS,
  CARD_PARTS,
  CARD_SIZES,
  CARD_WHEN,
  ISLAND_PICTURES,
  ISLAND_SHOWS,
  WATCH_WEATHER,
  type CardCityId,
  type CardLook,
  type CardPart,
  type PanchangaCardProps,
} from "@/widgets/panchanga-card-props";

// The card's own colours (widgets/PanchangaActivity.ios.tsx), for the preview.
const LOOKS = {
  night: { bg: "#141A3A", ink: "#EEF0FA", muted: "#C9CFF2", accent: "#F4D58D" }, // design-ok: the card's own colours
  day: { bg: "#FBF8F2", ink: "#1F1D1A", muted: "#6B655C", accent: "#0E5C5E" }, // design-ok
} as const;
const SCREEN = { bg: "#2A2F4F", ink: "#FFFFFF", island: "#000000", moon: "#F4D58D" } as const; // design-ok: a Lock Screen sample
const CLS = {
  screen: "w-full max-w-[320px] items-center gap-3 overflow-hidden rounded-3xl px-3 pb-4 pt-3",
  island: "flex-row items-center gap-3 rounded-full px-4 py-2",
  card: "mt-6 w-full gap-1.5 rounded-2xl p-3.5",
  row: "flex-row items-center gap-1.5",
  bar: "h-1 flex-1 overflow-hidden rounded-full",
  partTile: "w-[48%] flex-row items-center gap-2 rounded-2xl border px-3 py-3",
  group: "gap-2",
} as const;
type IonName = ComponentProps<typeof Ionicons>["name"];
const PART_ICONS: Record<CardPart, IonName> = {
  tithi: "moon-outline",
  limbs: "flower-outline",
  daylight: "sunny-outline",
  festival: "sparkles-outline",
  calendar: "calendar-outline",
  tasks: "checkbox-outline",
  weather: "partly-sunny-outline",
};
/** The card's SF Symbols, drawn in the preview with the nearest Ionicon. */
const ionFor = (sf: string): IonName =>
  sf.includes("bolt") ? "thunderstorm" : sf.includes("snow") ? "snow" : sf.includes("rain") || sf.includes("drizzle") ? "rainy" : sf.includes("fog") || sf.startsWith("cloud") ? "cloudy" : sf.startsWith("sun") ? "sunny" : "moon";
const scaleOf = (size: PanchangaCardProps["size"]) => (size === "small" ? 0.88 : size === "large" ? 1.12 : 1);

/** The minute, ticking: for the sample clock and the cities' clocks in the preview. */
function useMinute(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** A Lock Screen sample, drawn like the card itself (widgets/PanchangaActivity.ios.tsx): the Dynamic Island, the clock and the card. */
function CardPreview({ look }: { look: CardLook }) {
  const { lang } = useLocale();
  useCardBuilt();
  const now = useMinute();
  const card = previewCard(look);
  const c = LOOKS[look];
  const digits = (s: string) => formatDigits(s, lang === "en" ? "en" : "ne");
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const clock = digits(isoToZoned(new Date(now).toISOString(), zone).time);
  // As the card draws it: the time since the city's 12-hour mark, 1:00 to 12:59.
  const sinceMark = (from: number) => {
    const m = Math.floor((now - from) / 60_000);
    return digits(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`);
  };
  const k = scaleOf(card?.size ?? "medium");
  const muted = (s: string, icon?: IonName) =>
    s ? (
      <View className={cn(CLS.row, "min-w-0 shrink")}>
        {icon ? <Ionicons name={icon} size={11} color={c.accent} /> : null}
        <Text className="shrink text-xs" style={[nepaliTextStyle(12), { color: c.muted }]} numberOfLines={1}>
          {s}
        </Text>
      </View>
    ) : null;
  const pair = (a: string, aIcon: IonName, b: string, bIcon: IonName) =>
    a || b ? (
      <View className="flex-row items-center justify-between gap-2">
        {muted(a, aIcon)}
        {muted(b, bIcon)}
      </View>
    ) : null;
  const islandValue = !card
    ? ""
    : card.island === "city" && card.cityFrom
      ? sinceMark(card.cityFrom)
      : card.islandText || `${card.month} ${card.day}`;
  const sub = card ? [card.tithiOn ? card.tithiUntil : "", card.limbs].filter(Boolean).join(" · ") : "";
  const cities = card?.layout === "cities" && card.cityA;
  const dayShare = card && card.dayTo > card.dayFrom ? Math.min(1, Math.max(0, (now - card.dayFrom) / (card.dayTo - card.dayFrom))) : 0;
  const cityClock = (name: string, from: number) => (
    <View className="gap-0.5">
      <Text className="text-xs font-semibold" style={[nepaliTextStyle(12), { color: c.muted }]} numberOfLines={1}>
        {name}
      </Text>
      <Text className="font-semibold" style={[nepaliTextStyle(Math.round(22 * k)), { color: c.ink }]} numberOfLines={1}>
        {sinceMark(from)}
      </Text>
    </View>
  );
  return (
    <View className="items-center">
      <View className={CLS.screen} style={{ backgroundColor: SCREEN.bg }}>
        <View className={CLS.island} style={{ backgroundColor: SCREEN.island, minWidth: 150 }}>
          <Ionicons name={card?.islandSymbol === "sun.max.fill" ? "sunny" : "moon"} size={14} color={SCREEN.moon} />
          <View className="flex-1" />
          {card?.islandIcon ? <Ionicons name={ionFor(card.islandIcon)} size={12} color={SCREEN.moon} /> : null}
          <Text className="text-xs font-semibold" style={[nepaliTextStyle(12), { color: SCREEN.ink }]} numberOfLines={1}>
            {islandValue || " "}
          </Text>
        </View>
        <Text className="text-5xl font-semibold" style={{ color: SCREEN.ink }}>
          {clock}
        </Text>
        <View className={CLS.card} style={{ backgroundColor: c.bg }}>
          {cities ? (
            <View className="flex-row items-center gap-4">
              {cityClock(card.cityA, card.cityAFrom)}
              {card.cityB ? cityClock(card.cityB, card.cityBFrom) : null}
              <View className="flex-1" />
              <View className="items-end gap-0.5">
                <Ionicons name="moon" size={Math.round(28 * k)} color={c.accent} />
                {muted(`${card.month} ${card.day} · ${card.weekday}`)}
              </View>
            </View>
          ) : (
            <View className="flex-row items-center gap-3">
              <View className="min-w-0 flex-1 gap-0.5">
                <Text className="font-bold" style={[nepaliTextStyle(Math.round(22 * k)), { color: c.ink }]} numberOfLines={1}>
                  {card ? `${card.month} ${card.day}, ${card.year}` : " "}
                </Text>
                {card?.tithiOn ? (
                  <Text className="font-semibold" style={[nepaliTextStyle(Math.round(14 * k)), { color: c.accent }]} numberOfLines={1}>
                    {card.tithiFull}
                  </Text>
                ) : null}
                {muted(sub)}
              </View>
              <View className="items-end gap-1">
                <Ionicons name="moon" size={Math.round(36 * k)} color={c.accent} />
                {card ? muted(`${card.weekday} · ${card.adDate}`) : null}
              </View>
            </View>
          )}
          {cities && (card.tithiOn || sub) ? (
            <Text className="font-semibold" style={[nepaliTextStyle(Math.round(13 * k)), { color: c.accent }]} numberOfLines={1}>
              {[card.tithiOn ? card.tithiFull : "", sub].filter(Boolean).join(" · ")}
            </Text>
          ) : null}
          {card && card.dayTo > card.dayFrom && card.dayFrom ? (
            <View className={CLS.row}>
              <Ionicons name={card.dayNight ? "moon" : "sunny"} size={11} color={c.accent} />
              {muted(card.dayStart)}
              <View className={CLS.bar} style={{ backgroundColor: withAlpha(c.muted, 0.25) }}>
                <View className="h-full" style={{ width: `${Math.round(dayShare * 100)}%`, backgroundColor: c.accent }} />
              </View>
              {muted(card.dayEnd)}
            </View>
          ) : null}
          {card ? pair(card.festival, "sparkles", card.weather, ionFor(card.weatherIcon || "cloud")) : null}
          {card ? pair(card.event, "calendar", card.task, "checkbox") : null}
        </View>
      </View>
    </View>
  );
}

/** A labelled group of choices inside a settings card. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className={CLS.group}>
      <Text className={accountClasses.settingsRowTitle} style={nepaliTextStyle(14)}>
        {title}
      </Text>
      {children}
    </View>
  );
}

/** One city row of chips. */
function CityChips({ value, onPick }: { value: CardCityId; onPick: (id: CardCityId) => void }) {
  const { lang } = useLocale();
  return (
    <View className="flex-row flex-wrap gap-2">
      {CARD_CITIES.map((c) => (
        <Chip key={c.id} label={lang === "en" ? c.en : c.ne} active={value === c.id} onPress={() => onPick(c.id)} />
      ))}
    </View>
  );
}

/** Preferences → Lock Screen card: its look, when it shows, its text size, layout and rows, the Dynamic Island, and the cities. Everything is free. */
export function LockScreenCardSettings() {
  const { t, lang } = useLocale();
  // Opened before the app's first widget refresh (a deep link at launch): build the card now for the preview.
  useEffect(() => {
    if (!previewCard("night")) void refreshWidgets(lang === "en" ? "en" : "ne").catch(() => {});
  }, [lang]);
  const colors = useThemeColors();
  const { style, pick, problem } = useWidgetStylePick();
  const lookShown: CardLook = style.card === "off" ? "night" : style.card;
  const togglePart = (id: CardPart) => pick({ parts: style.parts.includes(id) ? style.parts.filter((x) => x !== id) : [...style.parts, id] });
  return (
    <View className="gap-5">
      <CardPreview look={lookShown} />

      <SettingsCard icon="phone" tint="violet" title={t("ui.settings.widgets_card")} caption={t("ui.settings.widgets_card_body")}>
        <View className="gap-4">
          <View className="flex-row flex-wrap gap-2">
            <StyleTile label={t("ui.settings.widgets_card_off")} on={style.card === "off"} onPress={() => pick({ card: "off" })}>
              <View className="h-full w-full items-center justify-center" style={{ backgroundColor: withAlpha(colors.foreground, 0.12) }}>
                <Ionicons name="close" size={24} color={colors.foreground} />
              </View>
            </StyleTile>
            {CARD_LOOKS.map((id) => (
              <StyleTile key={id} label={t(`ui.settings.widgets_card_${id}`)} on={style.card === id} onPress={() => pick({ card: id })}>
                <View className="h-full w-full items-center justify-center" style={{ backgroundColor: CARD_SWATCH[id][0], borderWidth: 1, borderColor: colors.border }}>
                  <Ionicons name="moon" size={24} color={CARD_SWATCH[id][1]} />
                </View>
              </StyleTile>
            ))}
          </View>
          {problem ? (
            <Text className={cn(accountClasses.settingsRowText, "text-destructive")} style={nepaliTextStyle(13)}>
              {t("ui.settings.widgets_card_failed", { reason: problem })}
            </Text>
          ) : null}
          <Group title={t("ui.settings.card_when")}>
            <Segmented value={style.when} options={CARD_WHEN.map((id) => ({ id, label: t(`ui.settings.card_when_${id}`) }))} onChange={(when) => pick({ when })} />
          </Group>
          {style.when === "weather" ? (
            <Group title={t("ui.settings.card_watch")}>
              <View className="flex-row flex-wrap gap-2">
                {WATCH_WEATHER.map((id) => (
                  <Chip
                    key={id}
                    label={t(`ui.settings.card_watch_${id}`)}
                    active={style.watch.includes(id)}
                    onPress={() => pick({ watch: style.watch.includes(id) ? style.watch.filter((x) => x !== id) : [...style.watch, id] })}
                  />
                ))}
              </View>
              <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(13)}>
                {t("ui.settings.card_watch_note")}
              </Text>
            </Group>
          ) : null}
        </View>
      </SettingsCard>

      <SettingsCard icon="layout" tint="teal" title={t("ui.settings.card_parts")}>
        <View className="gap-4">
          <Group title={t("ui.settings.card_size")}>
            <Segmented value={style.size} options={CARD_SIZES.map((id) => ({ id, label: t(`ui.settings.card_size_${id}`) }))} onChange={(size) => pick({ size })} />
          </Group>
          <Group title={t("ui.settings.card_layout")}>
            <Segmented value={style.layout} options={CARD_LAYOUTS.map((id) => ({ id, label: t(`ui.settings.card_layout_${id}`) }))} onChange={(layout) => pick({ layout })} />
          </Group>
          <View className="flex-row flex-wrap justify-between gap-y-2">
            {CARD_PARTS.map((id) => {
              const on = style.parts.includes(id);
              return (
                <Pressable
                  key={id}
                  onPress={() => togglePart(id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  className={cn(CLS.partTile, on ? "border-secondary bg-card" : "border-border bg-background")}
                >
                  <Ionicons name={PART_ICONS[id]} size={18} color={on ? colors.secondary : colors.mutedForeground} />
                  <Text className={cn("shrink text-sm", on ? "font-semibold text-foreground" : "text-muted-foreground")} style={nepaliTextStyle(14)} numberOfLines={1}>
                    {t(`ui.settings.card_part_${id}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </SettingsCard>

      <SettingsCard icon="sparkles" tint="indigo" title={t("ui.settings.island")} caption={t("ui.settings.island_body")}>
        <View className="gap-4">
          <Group title={t("ui.settings.island_picture")}>
            <Segmented value={style.picture} options={ISLAND_PICTURES.map((id) => ({ id, label: t(`ui.settings.island_picture_${id}`) }))} onChange={(picture) => pick({ picture })} />
            <Text className={accountClasses.settingsRowText} style={nepaliTextStyle(13)}>
              {t("ui.settings.island_picture_note")}
            </Text>
          </Group>
          <Group title={t("ui.settings.island_side")}>
            <View className="flex-row flex-wrap gap-2">
              {ISLAND_SHOWS.map((id) => (
                <Chip key={id} label={t(`ui.settings.island_${id}`)} active={style.island === id} onPress={() => pick({ island: id })} />
              ))}
            </View>
          </Group>
        </View>
      </SettingsCard>

      {style.layout === "cities" || style.island === "city" ? (
        <SettingsCard icon="globe" tint="blue" title={t("ui.settings.card_cities")}>
          <View className="gap-4">
            <Group title={t("ui.settings.card_city_first")}>
              <CityChips value={style.city} onPick={(city) => pick({ city })} />
            </Group>
            {style.layout === "cities" ? (
              <Group title={t("ui.settings.card_city_second")}>
                <CityChips value={style.city2} onPick={(city2) => pick({ city2 })} />
              </Group>
            ) : null}
          </View>
        </SettingsCard>
      ) : null}
    </View>
  );
}
