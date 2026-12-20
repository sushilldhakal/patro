// Pieces of the widget pages: a widget drawn scaled, the size marks, a phone drawn small, a settings row as a card.
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { DAY, INK, NIGHT, T } from "@/components/account/WidgetFaces";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";

const IOS = {
  phone: { width: 46, height: 84, borderRadius: 11, borderWidth: 2, borderColor: "#2E3245", backgroundColor: NIGHT.phone }, // design-ok: a phone drawn small
  notch: { width: 14, height: 4, borderRadius: 2, backgroundColor: "#000000" }, // design-ok
  thumbCard: { width: 34, height: 16, borderRadius: 4, backgroundColor: INK.disc }, // design-ok
  thumbApp: { width: 6, height: 6, borderRadius: 2, backgroundColor: INK.faint }, // design-ok
  lockRound: { width: 8, height: 8, borderRadius: 4, backgroundColor: INK.disc }, // design-ok
  lockWide: { width: 20, height: 8, borderRadius: 2, backgroundColor: INK.disc }, // design-ok
} as const;
const MARKS = {
  home: [
    { width: 14, height: 14, borderRadius: 4 }, // design-ok: small
    { width: 30, height: 14, borderRadius: 4 }, // design-ok: medium
    { width: 18, height: 18, borderRadius: 5 }, // design-ok: large
  ],
  lock: [
    { width: 14, height: 14, borderRadius: 7 }, // design-ok: circular
    { width: 30, height: 14, borderRadius: 4 }, // design-ok: rectangular
    { width: 30, height: 5, borderRadius: 3 }, // design-ok: inline
  ],
} as const;
const CLS = {
  thumbRow: "flex-row items-center gap-4 rounded-3xl border border-border bg-card px-4 py-3",
  thumbBox: "h-[84px] w-[72px] items-center justify-center",
  phone: "items-center gap-1.5 overflow-hidden pt-1.5",
  apps: "w-full flex-row flex-wrap justify-between gap-y-1 px-2",
} as const;

/** A widget drawn at its real size `w`×`h` and shown at `s` of it. */
export function Scaled({ w, h, s, children }: { w: number; h: number; s: number; children: ReactNode }) {
  return (
    <View style={{ width: w * s, height: h * s }}>
      <View style={{ width: w, height: h, transform: [{ translateX: (-w * (1 - s)) / 2 }, { translateY: (-h * (1 - s)) / 2 }, { scale: s }] }}>{children}</View>
    </View>
  );
}

/** A widget's size as a mark (small, medium, large on the Home Screen; round, wide, inline on the Lock Screen), the
 *  one shown filled when `on` is given. */
export function SizeMarks({ kind, on }: { kind: keyof typeof MARKS; on?: number }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-1.5" accessible={false}>
      {MARKS[kind].map((m, i) => (
        <View key={i} style={[m, { backgroundColor: colors.mutedForeground, opacity: on === undefined || on === i ? 1 : 0.3 }]} />
      ))}
    </View>
  );
}

/** A phone drawn small: with the card under the clock, or with a widget among the apps. */
export function PhoneThumb({ show }: { show: "card" | "apps" | "lock" }) {
  return (
    <View className={CLS.phone} style={IOS.phone}>
      <View style={IOS.notch} />
      {show === "lock" ? (
        // Lock Screen widgets: a round and a wide one under the clock.
        <>
          <T s="1:48" size={10} weight="bold" color={INK.full} />
          <View className="mt-1 flex-row gap-0.5">
            <View style={IOS.lockRound} />
            <View style={IOS.lockWide} />
          </View>
        </>
      ) : show === "card" ? (
        <>
          <T s="1:48" size={10} weight="bold" color={INK.full} />
          <View className="mb-2 mt-auto" style={IOS.thumbCard} />
        </>
      ) : (
        <View className={CLS.apps}>
          <View className="w-full" style={[IOS.thumbCard, { backgroundColor: DAY.bg }]} />
          {Array.from({ length: 12 }, (_, i) => (
            <View key={i} style={IOS.thumbApp} />
          ))}
        </View>
      )}
    </View>
  );
}

/** A settings row as its own card: a picture of what it opens, its name, its state and a chevron. */
export function ThumbRow({ thumb, title, subtitle, onPress }: { thumb: ReactNode; title: string; subtitle: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${subtitle}`} className={CLS.thumbRow}>
      <View className={CLS.thumbBox}>{thumb}</View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="text-lg text-foreground" style={nepaliTextStyle(17)}>
          {title}
        </Text>
        <Text className="text-sm text-muted-foreground" style={nepaliTextStyle(14)} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.mutedForeground} />
    </Pressable>
  );
}
