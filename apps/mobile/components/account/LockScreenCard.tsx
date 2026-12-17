import { useEffect, useState } from "react";
import { View } from "react-native";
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
import { previewCard } from "@/lib/widgets/panchanga-card";
import { CARD_CITIES, CARD_LOOKS, ISLAND_SHOWS, type CardLook } from "@/widgets/panchanga-card-props";

// The card's own colours (widgets/PanchangaActivity.ios.tsx), for the preview.
const LOOKS = {
  night: { bg: "#141A3A", ink: "#EEF0FA", muted: "#C9CFF2", accent: "#F4D58D" }, // design-ok: the card's own colours
  day: { bg: "#FBF8F2", ink: "#1F1D1A", muted: "#6B655C", accent: "#0E5C5E" }, // design-ok
} as const;
const SCREEN = { bg: "#2A2F4F", ink: "#FFFFFF", island: "#000000", moon: "#F4D58D" } as const; // design-ok: a Lock Screen sample
const CLS = {
  screen: "w-full max-w-[320px] items-center gap-3 overflow-hidden rounded-3xl px-3 pb-4 pt-3",
  island: "flex-row items-center gap-3 rounded-full px-4 py-2",
  card: "mt-6 w-full gap-1 rounded-2xl p-4",
} as const;
const ISLAND_ICONS = { date: "calendar-outline", city: "time-outline", temp: "thermometer-outline", lagna: "planet-outline" } as const;

/** The minute, ticking: for the sample clock and the city clock in the preview. Each second until the card's data is in. */
function useMinute(waiting: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), waiting ? 1_000 : 15_000);
    return () => clearInterval(id);
  }, [waiting]);
  return now;
}

/** A Lock Screen sample: the Dynamic Island with the chosen value, the clock, and the card under it. */
function CardPreview({ look, island, city }: { look: CardLook; island: (typeof ISLAND_SHOWS)[number]; city: string }) {
  const { lang } = useLocale();
  const card = previewCard(look);
  const now = useMinute(card == null);
  const c = LOOKS[look];
  const digits = (s: string) => formatDigits(s, lang === "en" ? "en" : "ne");
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const clock = digits(isoToZoned(new Date(now).toISOString(), zone).time);
  const cityZone = CARD_CITIES.find((x) => x.id === city)?.tz ?? "Asia/Kathmandu";
  const value =
    island === "city"
      ? digits(isoToZoned(new Date(now).toISOString(), cityZone).time)
      : card && card.island === island && card.islandText
        ? card.islandText
        : island === "date" && card
          ? `${card.month} ${card.day}`
          : "";
  return (
    <View className="items-center">
      <View className={CLS.screen} style={{ backgroundColor: SCREEN.bg }}>
        <View className={CLS.island} style={{ backgroundColor: SCREEN.island, minWidth: 150 }}>
          <Ionicons name="moon" size={14} color={SCREEN.moon} />
          <View className="flex-1" />
          {value ? (
            <Text className="text-xs font-semibold" style={[nepaliTextStyle(12), { color: SCREEN.ink }]} numberOfLines={1}>
              {value}
            </Text>
          ) : (
            <Ionicons name={ISLAND_ICONS[island]} size={14} color={SCREEN.ink} />
          )}
        </View>
        <Text className="text-5xl font-semibold" style={{ color: SCREEN.ink }}>
          {clock}
        </Text>
        <View className={CLS.card} style={{ backgroundColor: c.bg }}>
          <View className="flex-row items-center gap-3">
            <View className="min-w-0 flex-1 gap-0.5">
              <Text className="text-xs font-semibold" style={[nepaliTextStyle(12), { color: c.muted }]} numberOfLines={1}>
                {card ? `${card.weekday} · ${card.adDate}` : " "}
              </Text>
              <Text className="text-2xl font-bold" style={[nepaliTextStyle(22), { color: c.ink }]} numberOfLines={1}>
                {card ? `${card.month} ${card.day}, ${card.year}` : " "}
              </Text>
              <Text className="text-sm font-semibold" style={[nepaliTextStyle(14), { color: c.accent }]} numberOfLines={1}>
                {card?.tithiFull ?? " "}
              </Text>
              {card && (card.tithiUntil || card.limbs) ? (
                <Text className="text-xs" style={[nepaliTextStyle(12), { color: c.muted }]} numberOfLines={1}>
                  {[card.tithiUntil, card.limbs].filter(Boolean).join(" · ")}
                </Text>
              ) : null}
            </View>
            <Ionicons name="moon" size={40} color={c.accent} />
          </View>
          <View className="flex-row items-center gap-3">
            <Ionicons name="sunny-outline" size={12} color={c.accent} />
            <Text className="text-xs" style={[nepaliTextStyle(12), { color: c.muted }]}>
              {card ? `${card.sunrise}  ·  ${card.sunset}` : " "}
            </Text>
            <View className="flex-1" />
            <Text className="shrink text-xs" style={[nepaliTextStyle(12), { color: c.muted }]} numberOfLines={1}>
              {card?.festival ?? ""}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

/** Preferences → Lock Screen card: its look and what the Dynamic Island shows. */
export function LockScreenCardSettings() {
  const { t, lang } = useLocale();
  const colors = useThemeColors();
  const { style, pick, problem } = useWidgetStylePick();
  const lookShown: CardLook = style.card === "off" ? "night" : style.card;
  return (
    <View className="gap-5">
      <CardPreview look={lookShown} island={style.island} city={style.city} />

      <SettingsCard icon="phone" tint="violet" title={t("ui.settings.widgets_card")} caption={t("ui.settings.widgets_card_body")}>
        <View className="gap-2">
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
        </View>
      </SettingsCard>

      <SettingsCard icon="sparkles" tint="indigo" title={t("ui.settings.island")} caption={t("ui.settings.island_body")}>
        <View className="gap-3">
          <View className="flex-row flex-wrap gap-2">
            {ISLAND_SHOWS.map((id) => (
              <Chip key={id} label={t(`ui.settings.island_${id}`)} active={style.island === id} onPress={() => pick({ island: id })} />
            ))}
          </View>
          {style.island === "city" ? (
            <View className="gap-2">
              <Text className={accountClasses.settingsRowTitle} style={nepaliTextStyle(14)}>
                {t("ui.settings.island_city_pick")}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {CARD_CITIES.map((c) => (
                  <Chip key={c.id} label={lang === "en" ? c.en : c.ne} active={style.city === c.id} onPress={() => pick({ city: c.id })} />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </SettingsCard>

    </View>
  );
}
