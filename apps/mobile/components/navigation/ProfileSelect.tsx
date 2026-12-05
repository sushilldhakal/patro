import { useState } from "react";
import { Pressable, ScrollView, TextInput, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { haptics } from "@vedic-patro/ui/motion";
import { useRashifalProfilePicker } from "@vedic-patro/features/rashifal";
import { useSaitProfilePicker } from "@vedic-patro/features/sait";
import { Ionicons } from "@/components/icons/Ionicons";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Text } from "@/components/ui/Text";
import { useAuth } from "@/lib/auth/AuthContext";
import type { Profile } from "@/lib/auth/client";
import { requestSignIn } from "@/lib/menu-request";
import { useLocale } from "@/lib/i18n";
import { cn } from "@vedic-patro/design-tokens/cn";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { inkOn } from "@/lib/theme";
import { useThemeColors } from "@/lib/theme-context";

type Args = { selectedId: string | null; onSelect: (profile: Profile | null) => void };
type Picker = Pick<ReturnType<typeof useRashifalProfilePicker>, "status" | "options" | "select"> & {
  copy: { label: string; signIn: string; empty: string; loading: string };
};

/** With more saved profiles than this the list gets a search box. */
const SEARCH_FROM = 8;

/** The chosen profile as one row of the page; it opens the list of everyone. Signed out it offers sign-in, with no profile it opens the account. */
function Select({ picker }: { picker: Picker }) {
  const router = useRouter();
  const colors = useThemeColors();
  const { height } = useWindowDimensions();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ready = picker.status === "ready";
  const chosen = picker.options.find((o) => o.active) ?? picker.options[0];
  const q = query.trim().toLowerCase();
  const found = q ? picker.options.filter((o) => o.name.toLowerCase().includes(q)) : picker.options;
  const label =
    picker.status === "guest" ? picker.copy.signIn : picker.status === "empty" ? picker.copy.empty : picker.status === "loading" ? picker.copy.loading : (chosen?.name ?? "");
  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const press = () => {
    haptics.tick();
    if (ready) setOpen(true);
    else if (picker.status === "guest") requestSignIn();
    else if (picker.status === "empty") router.push("/account" as never);
  };
  const avatar = (id: string | null, name: string, active: boolean) => (
    <View className={cn("h-9 w-9 items-center justify-center rounded-full", active ? "bg-secondary" : "bg-muted")}>
      {ready && id ? (
        <Text className="text-sm font-bold" style={[nepaliTextStyle(14), { color: active ? inkOn(colors.secondary) : colors.mutedForeground }]}>
          {(Array.from(name.trim())[0] ?? "•").toLocaleUpperCase()}
        </Text>
      ) : (
        <Ionicons name={ready ? "apps-outline" : "person-outline"} size={18} color={active ? inkOn(colors.secondary) : colors.mutedForeground} />
      )}
    </View>
  );
  return (
    <>
      <Pressable
        onPress={press}
        disabled={picker.status === "loading"}
        accessibilityRole="button"
        accessibilityLabel={`${picker.copy.label}: ${label}`}
        className="min-h-14 flex-row items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2 active:opacity-70"
        style={{ borderCurve: "continuous" }}
      >
        {avatar(chosen?.id ?? null, label, ready)}
        <Text numberOfLines={ready ? 1 : 2} className="min-w-0 flex-1 text-base font-semibold text-foreground" style={nepaliTextStyle(16)}>
          {label}
        </Text>
        {picker.status === "loading" ? null : (
          <Ionicons name={ready ? "chevron-down" : "chevron-forward"} size={18} color={colors.mutedForeground} />
        )}
      </Pressable>
      <BottomSheetModal visible={open} onClose={close} maxHeight="80%" keyboardAvoiding>
        <View className="gap-3 px-4 pb-2">
          <Text className="text-lg font-bold text-foreground" style={nepaliTextStyle(18)}>
            {picker.copy.label}
          </Text>
          {picker.options.length > SEARCH_FROM ? (
            <View className="h-11 flex-row items-center gap-2 rounded-xl border border-border px-3">
              <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t("ui.search.search")}
                placeholderTextColor={colors.mutedForeground}
                autoCorrect={false}
                className="flex-1 text-base text-foreground"
              />
            </View>
          ) : null}
        </View>
        <ScrollView style={{ maxHeight: height * 0.55 }} keyboardShouldPersistTaps="handled" contentContainerClassName="pb-2">
          {found.map((o) => (
            <Pressable
              key={o.id ?? "none"}
              onPress={() => {
                haptics.tick();
                close();
                if (!o.active) picker.select(o.id);
              }}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: o.active }}
              className={cn("mx-2 min-h-14 flex-row items-center gap-3 rounded-2xl px-2 py-2", o.active ? "bg-muted" : "active:bg-muted")}
            >
              {avatar(o.id, o.name, o.active)}
              <Text numberOfLines={1} className={cn("min-w-0 flex-1 text-base text-foreground", o.active && "font-semibold")} style={nepaliTextStyle(16)}>
                {o.name}
              </Text>
              {o.active ? <Ionicons name="checkmark" size={20} color={colors.secondary} /> : null}
            </Pressable>
          ))}
        </ScrollView>
      </BottomSheetModal>
    </>
  );
}

/** Rashifal: whose reading, all signs or one saved profile. */
export function RashifalProfileSelect(args: Args) {
  const { isAuthenticated } = useAuth();
  return <Select picker={useRashifalProfilePicker({ isAuthenticated, ...args })} />;
}

/** साइत: whose birth chart the days are checked against. */
export function SaitProfileSelect(args: Args) {
  const { isAuthenticated } = useAuth();
  const picker = useSaitProfilePicker({ isAuthenticated, ...args }) as Picker;
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-foreground" style={nepaliTextStyle(14)}>
        {picker.copy.label}
      </Text>
      <Select picker={picker} />
    </View>
  );
}
