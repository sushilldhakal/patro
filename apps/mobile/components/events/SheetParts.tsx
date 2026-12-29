import type { ComponentProps, ReactNode } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import { cn } from "@vedic-patro/design-tokens/cn";
import { neutral } from "@vedic-patro/design-tokens";
import { haptics } from "@vedic-patro/ui/motion";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";

/** The new-entry sheets' parts (appointment, event, task and window reminder), so every one looks the same. */
type IconName = ComponentProps<typeof Ionicons>["name"];

export function RoundButton({ icon, label, onPress, filled, busy }: { icon: "close" | "checkmark"; label: string; onPress: () => void; filled?: boolean; busy?: boolean }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={() => {
        haptics.tick();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      className={cn("h-11 w-11 items-center justify-center rounded-full active:opacity-70", filled ? "bg-secondary" : "bg-muted")}
    >
      {busy ? (
        <ActivityIndicator color={neutral.white} />
      ) : (
        <Ionicons name={icon} size={22} color={filled ? neutral.white : colors.mutedForeground} />
      )}
    </Pressable>
  );
}

/** One of Apple Calendar's grouped, rounded sections. */
export function Group({ children }: { children: ReactNode }) {
  return <View className="rounded-3xl bg-muted px-4 dark:bg-foreground/5">{children}</View>;
}

export function Divider() {
  return <View className="h-px bg-border" />;
}

/** The big title with the accent underline, as Google Calendar's "Add title". */
export function TitleField({ value, onChange, placeholder, maxLength }: { value: string; onChange: (v: string) => void; placeholder: string; maxLength?: number }) {
  const colors = useThemeColors();
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      maxLength={maxLength}
      placeholder={placeholder}
      placeholderTextColor={colors.mutedForeground}
      accessibilityLabel={placeholder}
      className="border-b-2 border-secondary px-1 pb-2 pt-1 text-foreground"
      style={nepaliTextStyle(26)}
    />
  );
}

export function Row({ icon, label, value, onPress, chevron, updown }: { icon?: IconName; label: string; value: string; onPress?: () => void; chevron?: boolean; updown?: boolean }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} className="min-h-12 flex-row items-center justify-between gap-3 active:opacity-70">
      <View className="flex-row items-center gap-3">
        {icon ? <Ionicons name={icon} size={20} color={colors.mutedForeground} /> : null}
        <Text className="text-body text-foreground" style={nepaliTextStyle(16)}>{label}</Text>
      </View>
      <View className="min-w-0 flex-row items-center gap-1">
        <Text className="text-body text-muted-foreground" style={nepaliTextStyle(16)} numberOfLines={1}>{value}</Text>
        {chevron ? <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} /> : null}
        {updown ? <Ionicons name="chevron-expand" size={16} color={colors.mutedForeground} /> : null}
      </View>
    </Pressable>
  );
}

export function Option({ label, detail, active, tone, onPress }: { label: string; detail?: string; active: boolean; tone?: "good" | "bad"; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="menuitem" accessibilityState={{ selected: active }} className="min-h-11 flex-row items-center gap-3 active:opacity-60">
      <View className="w-5 items-center">{active ? <Ionicons name="checkmark" size={18} color={colors.foreground} /> : null}</View>
      {tone ? <View className={cn("h-2 w-2 rounded-full", tone === "bad" ? "bg-destructive" : "bg-success")} /> : null}
      <Text className="min-w-0 flex-1 text-body text-foreground" style={nepaliTextStyle(15)}>{label}</Text>
      {detail ? <Text className="text-caption text-muted-foreground" style={nepaliTextStyle(13)}>{detail}</Text> : null}
    </Pressable>
  );
}
