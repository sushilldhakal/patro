import { TextInput } from "react-native";
import { cn } from "@vedic-patro/design-tokens/cn";
import { webTypeScale } from "@vedic-patro/design-tokens";
import { vastuClasses } from "@vedic-patro/design-tokens/classes/vastu-classes";
import { useLocale } from "@vedic-patro/i18n/react";
import { Box, Icon, Pressable, Text } from "@vedic-patro/ui";
import { iconCheck, iconMinus, iconPlus } from "../icons";

type Option = { id: string; label: string };

/** A few choices side by side, all visible: one tap instead of a picker sheet. */
export function Segmented({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (id: string) => void }) {
  return (
    <Box className={vastuClasses.formSegment} nativeClassName="flex-row">
      {options.map((option) => {
        const on = option.id === value;
        return (
          <Pressable
            key={option.id}
            role="tab"
            selected={on}
            label={`${label}: ${option.label}`}
            onPress={() => onChange(option.id)}
            className={cn(vastuClasses.formSegmentItem, on && "bg-secondary")}
          >
            <Text numberOfLines={1} className={cn("text-sm font-semibold", on ? "text-secondary-foreground" : "text-muted-foreground")}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </Box>
  );
}

/** A count as a row: its name, then − n +. `options` are the allowed counts in order. */
export function StepperRow({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (id: string) => void }) {
  const { digits } = useLocale();
  const at = options.findIndex((option) => option.id === value);
  const step = (by: number) => {
    const next = options[at + by];
    return (
      <Pressable label={`${label} ${by > 0 ? "+" : "−"}`} disabled={!next} onPress={() => next && onChange(next.id)} className={vastuClasses.formStep}>
        <Icon node={by > 0 ? iconPlus : iconMinus} size={18} tone="secondary" />
      </Pressable>
    );
  };
  return (
    <Box className={vastuClasses.formStepRow} nativeClassName="flex-row">
      <Text className="min-w-0 flex-1 text-base text-foreground">{label}</Text>
      {step(-1)}
      <Text className="w-8 text-center text-lg font-bold text-foreground">{digits(value)}</Text>
      {step(1)}
    </Box>
  );
}

/** Pick any number of these. */
export function ToggleChips({ chips }: { chips: { id: string; label: string; on: boolean; toggle: () => void }[] }) {
  return (
    <Box className="gap-2" nativeClassName="flex-row flex-wrap">
      {chips.map((chip) => (
        <Pressable key={chip.id} role="checkbox" selected={chip.on} label={chip.label} onPress={chip.toggle} className={cn(vastuClasses.formChip, chip.on ? vastuClasses.formChipOn : vastuClasses.formChipOff)}>
          {chip.on ? <Icon node={iconCheck} size={15} tone="secondary" /> : null}
          <Text className={cn("text-sm font-semibold", chip.on ? "text-secondary" : "text-foreground")}>{chip.label}</Text>
        </Pressable>
      ))}
    </Box>
  );
}

/** A number and its unit. The size is set without a line height: iOS draws a TextInput's line box low. */
export function MeasureInput({ label, unit, value, invalid, onChange }: { label: string; unit: string; value: string; invalid: boolean; onChange: (value: string) => void }) {
  return (
    <Box className={cn(vastuClasses.formMeasure, invalid ? "border-destructive" : "border-border")} nativeClassName="flex-row">
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        accessibilityLabel={`${label}, ${unit}`}
        className="h-full min-w-0 flex-1 py-0 font-semibold text-foreground"
        style={{ fontSize: webTypeScale.lg.size }}
      />
      <Text className="text-base text-muted-foreground">{unit}</Text>
    </Box>
  );
}
