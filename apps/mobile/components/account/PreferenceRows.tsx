// The rows of the Preferences page and the side menu, as iOS Settings draws them: a group's name over one card of
// rows, a note under it; each row a tinted icon and a name, then the control that changes it at one tap.
import type { ComponentProps, ReactNode } from "react";
import { Pressable, Switch, View } from "react-native";
import { nativeShadow, withAlpha } from "@vedic-patro/design-tokens";
import { accountClasses } from "@vedic-patro/design-tokens/classes/account-classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { ACCOUNT_TINTS, ListGroup, type AccountTint } from "@vedic-patro/ui/kit/account";
import { haptics } from "@vedic-patro/ui/motion";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";

type IonName = ComponentProps<typeof Ionicons>["name"];
export type SegmentOption = { key: string; label: string; icon?: IonName; iconOnly?: boolean; active: boolean; onPress: () => void };

const CLS = {
  track: "h-9 shrink-0 flex-row rounded-full bg-muted p-0.5",
  wrap: "flex-row flex-wrap gap-0.5 rounded-2xl bg-muted p-0.5",
  pill: "h-8 items-center justify-center rounded-full px-3 active:opacity-70",
  icon: "h-8 w-10 items-center justify-center rounded-full active:opacity-70",
  on: "text-sm font-bold text-foreground",
  off: "text-sm font-semibold text-muted-foreground",
} as const;

/** A choice among a few: a pill track, the current one raised. `wrap` lets many choices run onto more lines. */
export function PrefSegment({ options, wrap, stretch }: { options: SegmentOption[]; wrap?: boolean; stretch?: boolean }) {
  const colors = useThemeColors();
  return (
    <View accessibilityRole="tablist" className={cn(wrap ? CLS.wrap : CLS.track, stretch && "flex-1")}>
      {options.map((o) => (
        <Pressable
          key={o.key}
          accessibilityRole="tab"
          accessibilityState={{ selected: o.active }}
          accessibilityLabel={o.label}
          onPress={() => {
            if (o.active) return;
            haptics.tick();
            o.onPress();
          }}
          hitSlop={4}
          className={cn(o.iconOnly ? CLS.icon : CLS.pill, stretch && "flex-1")}
          style={o.active ? [{ backgroundColor: colors.background }, nativeShadow("sm")] : undefined}
        >
          {o.iconOnly && o.icon ? (
            <Ionicons name={o.icon} size={17} color={o.active ? colors.foreground : colors.mutedForeground} />
          ) : (
            <Text numberOfLines={1} className={o.active ? CLS.on : CLS.off} style={nepaliTextStyle()}>
              {o.label}
            </Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}

/** A group: its name over one card of rows (hairlines between them), and a short note under the card. */
export function PrefGroup({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  return (
    <View className="gap-1.5">
      <ListGroup title={title}>{children}</ListGroup>
      {note ? (
        <Text className="px-4 text-xs leading-snug text-muted-foreground" style={nepaliTextStyle(12)}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

/** The row's tinted round icon, as ListRow draws it. */
function RowIcon({ icon, tint }: { icon: IonName; tint: AccountTint }) {
  const color = ACCOUNT_TINTS[tint];
  return (
    <View className={accountClasses.rowIcon} style={{ backgroundColor: withAlpha(color, 0.16) }}>
      <Ionicons name={icon} size={16} color={color} />
    </View>
  );
}

const RowName = ({ label }: { label: string }) => (
  <Text className={cn("min-w-0 flex-1", accountClasses.rowTitle)} numberOfLines={1} style={nepaliTextStyle(15)}>
    {label}
  </Text>
);

/** A setting of two or three choices: icon and name, the pill track on the right; with more choices, under the name. */
export function SegmentRow({ icon, tint, label, options }: { icon: IonName; tint: AccountTint; label: string; options: SegmentOption[] }) {
  if (options.length > 3) {
    return (
      <View className="gap-2 px-4 py-2.5">
        <View className="flex-row items-center gap-3">
          <RowIcon icon={icon} tint={tint} />
          <RowName label={label} />
        </View>
        <View className="ml-11 flex-row">
          <PrefSegment options={options} stretch />
        </View>
      </View>
    );
  }
  return (
    <View className={accountClasses.row}>
      <RowIcon icon={icon} tint={tint} />
      <RowName label={label} />
      <PrefSegment options={options} />
    </View>
  );
}

/** One of a set: a radio, the name and a line saying what it is; the whole row takes the tap. */
export function ChoiceRow({ label, hint, on, onPress }: { label: string; hint?: string; on: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={() => {
        if (on) return;
        haptics.tick();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      className={cn(accountClasses.row, "active:bg-muted")}
    >
      <View className={accountClasses.rowIcon}>
        <Ionicons name={on ? "radio-button-on" : "radio-button-off"} size={22} color={on ? colors.secondary : colors.mutedForeground} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className={cn(accountClasses.rowTitle, on && "text-secondary")} style={nepaliTextStyle(15)}>
          {label}
        </Text>
        {hint ? (
          <Text className={accountClasses.rowSubtitle} numberOfLines={3} style={nepaliTextStyle(13)}>
            {hint}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

/** A setting that is on or off: icon, name (and a line under it), a switch. */
export function SwitchRow({ icon, tint, label, hint, value, onChange }: { icon: IonName; tint: AccountTint; label: string; hint?: string; value: boolean; onChange: (on: boolean) => void }) {
  const colors = useThemeColors();
  return (
    <View className={accountClasses.row}>
      <RowIcon icon={icon} tint={tint} />
      <View className="min-w-0 flex-1">
        <Text className={accountClasses.rowTitle} numberOfLines={1} style={nepaliTextStyle(15)}>
          {label}
        </Text>
        {hint ? (
          <Text className={accountClasses.rowSubtitle} style={nepaliTextStyle(13)}>
            {hint}
          </Text>
        ) : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.secondary }} accessibilityLabel={label} />
    </View>
  );
}
