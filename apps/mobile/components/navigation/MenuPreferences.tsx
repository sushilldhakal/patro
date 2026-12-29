import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import { Ionicons } from "@/components/icons/Ionicons";
import { useAuth } from "@/lib/auth/AuthContext";
import { usePanchangaLocation } from "@/lib/use-panchanga-location";
import { useLocale } from "@/lib/i18n";
import { useTheme } from "@/lib/theme-context";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useCalculationSystemToggle, useCalendarSystemToggle } from "@vedic-patro/features/patro-date";
import { useAyanamshaMode, useAyanamshaSelector } from "@vedic-patro/features/kundali";
import { ListGroup, ListRow } from "@vedic-patro/ui/kit/account";
import { SupportGroup } from "@/components/account/SupportGroup";
import { PrefSegment, type SegmentOption } from "@/components/account/PreferenceRows";

/**
 * The side menu ("More"): only what is yours. The pages themselves are on the bar's three hubs; "all
 * pages" lists every one. Settings (the account page, which holds log in too), saved places and birth profiles first, then the switches people
 * reach for most (BS | AD, language, theme, Drik | Surya Siddhanta and, with Drik, the ayanamsha), each a segmented pill under its name
 * that changes at one tap, then rate, feedback and share.
 */
export function MenuPreferences({ onNavigate, onPlaces }: { onNavigate: (href: string) => void; onPlaces: () => void }) {
  const { t, lang, setLang } = useLocale();
  const { isDark, setPreference, colors } = useTheme();
  const { isAuthenticated } = useAuth();
  const { location } = usePanchangaLocation();
  const calendar = useCalendarSystemToggle();
  const calculation = useCalculationSystemToggle();
  const [mode, setMode] = useAyanamshaMode();
  const ayanamsha = useAyanamshaSelector({ mode, onModeChange: setMode });
  const drik = calculation.options.some((o) => o.system === "drik" && o.active);

  return (
    <View className="gap-4">
      <ListGroup>
        <ListRow icon="sliders" tint="violet" title={t("ui.settings.title")} onPress={() => onNavigate("/account")} />
        <ListRow icon="map-pin" tint="teal" title={t("ui.settings.saved_places")} value={location.label} onPress={onPlaces} />
        {isAuthenticated ? (
          <ListRow icon="people" tint="indigo" title={t("account_page.profiles_title")} onPress={() => onNavigate("/account/profiles")} />
        ) : null}
      </ListGroup>
      <View className="rounded-3xl border border-border bg-card px-4">
        <Preference first icon="calendar-outline" label={t("calendar_system.label")}>
          {calendar.options.map((o) => ({ key: o.calendar, label: o.label, active: o.active, onPress: () => calendar.select(o.calendar) }))}
        </Preference>
        <Preference icon="language-outline" label={t("language")}>
          {[
            { key: "ne", label: t("switch_to_nepali"), active: lang === "ne", onPress: () => void setLang("ne") },
            { key: "en", label: t("switch_to_english"), active: lang === "en", onPress: () => void setLang("en") },
          ]}
        </Preference>
        <Preference icon="contrast-outline" label={t("theme_label")}>
          {[
            { key: "light", label: t("theme_light"), icon: "sunny-outline", iconOnly: true, active: !isDark, onPress: () => setPreference("light") },
            { key: "dark", label: t("theme_dark"), icon: "moon-outline", iconOnly: true, active: isDark, onPress: () => setPreference("dark") },
          ]}
        </Preference>
        <Preference icon="planet-outline" label={t("calculation_system.label")}>
          {calculation.options.map((o) => ({
            key: o.system,
            label: o.system === "drik" ? o.label : t("calculation_system.surya_short"),
            active: o.active,
            onPress: () => calculation.select(o.system),
          }))}
        </Preference>
        {drik ? (
          <View className="gap-2.5 border-t border-border py-3">
            <View className="flex-row items-center gap-3">
              <Ionicons name="compass-outline" size={18} color={colors.mutedForeground} />
              <Text className="min-w-0 flex-1 text-sm font-semibold text-foreground" numberOfLines={1} style={nepaliTextStyle()}>
                {ayanamsha.heading}
              </Text>
            </View>
            {/* The short names ("Lahiri", not "Lahiri (Standard Vedic)"); Preferences → Astrology says what each is. */}
            <PrefSegment wrap options={ayanamsha.chips.map((c) => ({ key: c.id, label: c.label.replace(/\s*\(.*?\)/, ""), active: c.active, onPress: c.select }))} />
          </View>
        ) : null}
      </View>
      <SupportGroup />
    </View>
  );
}

/** One line: the preference's icon and name on the left, a compact segmented pill on the right. */
function Preference({ icon, label, first, children }: { icon: keyof typeof Ionicons.glyphMap; label: string; first?: boolean; children: SegmentOption[] }) {
  const { colors } = useTheme();
  return (
    <View className={first ? "min-h-14 flex-row items-center gap-3" : "min-h-14 flex-row items-center gap-3 border-t border-border"}>
      <Ionicons name={icon} size={18} color={colors.mutedForeground} />
      <Text className="min-w-0 flex-1 text-sm font-semibold text-foreground" numberOfLines={1} style={nepaliTextStyle()}>
        {label}
      </Text>
      <PrefSegment options={children} />
    </View>
  );
}
