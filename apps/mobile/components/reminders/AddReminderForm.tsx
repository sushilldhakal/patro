import { useEffect, useState } from "react";
import { Alert, Pressable, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { cssInterop } from "nativewind";
import { Divider, Group, Option, RoundButton, Row, TitleField } from "@/components/events/SheetParts";
import { Text } from "@/components/ui/Text";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { createReminder, listReminders } from "@/lib/notifications/api";
import { notifStore } from "@/lib/notifications/store";
import {
  LEAD_MINUTE_OPTIONS,
  REMINDER_NAME_MAX,
  REMINDER_NOTE_MAX,
  WINDOW_OPTIONS,
  encodeReminderLabel,
  type WindowKind,
} from "@/lib/notifications/types";
import { useThemeColors } from "@/lib/theme-context";
import { cn } from "@vedic-patro/design-tokens/cn";
import { WEEKDAYS_SHORT, WEEKDAYS_SHORT_NE } from "@vedic-patro/domain/calendar/bs-calendar";
import { mobileShellClasses as msc } from "@vedic-patro/design-tokens/classes/shell/mobile-shell-classes";
import { SelectionFill } from "@vedic-patro/ui";
import { CSS_EASE_OUT, DURATION, PRESS_SCALE, haptics, useReducedMotionPref } from "@vedic-patro/ui/motion";

const ScalePressable = cssInterop(Animated.createAnimatedComponent(Pressable), { className: "style" });

export const WEEKDAYS_NE = WEEKDAYS_SHORT_NE;
export const WEEKDAYS_EN = WEEKDAYS_SHORT;

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const reduced = useReducedMotionPref();
  const [pressed, setPressed] = useState(false);
  return (
    <ScalePressable
      onPress={() => {
        haptics.tick();
        onPress();
      }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      pressRetentionOffset={16}
      className={cn(msc.reminderChip, active ? "border-secondary bg-card" : "border-border bg-card")}
      style={{
        transform: [{ scale: !reduced && pressed ? PRESS_SCALE : 1 }],
        transitionProperty: "transform",
        transitionDuration: reduced ? 0 : DURATION.fast,
        transitionTimingFunction: CSS_EASE_OUT,
      }}
    >
      <SelectionFill active={active} className="rounded-full bg-secondary" />
      <Text
        className={cn(msc.reminderChipLabel, active ? "text-secondary-foreground" : "text-foreground")}
        style={nepaliTextStyle(13)}
      >
        {label}
      </Text>
    </ScalePressable>
  );
}

type Props = {
  /** Resets the form to `initialKey` each time this turns true. */
  active: boolean;
  online: boolean;
  initialKey?: string;
  /** A line under the title, e.g. the window's time today. */
  subtitle?: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
};

/**
 * New शुभ / अशुभ window reminder, drawn as the new-appointment sheet: ✕, the title and ✓ on top, the name,
 * a note, then rows that open their choices under them (which window, how early, which days).
 */
export function AddReminderForm({ active, online, initialKey, subtitle, onClose, onCreated }: Props) {
  const { t, pick, lang } = useLocale();
  const l = lang === "en" ? "en" : "ne";
  const colors = useThemeColors();
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [kind, setKind] = useState<WindowKind>("ashubh");
  const [windowKey, setWindowKey] = useState("rahu_kalam");
  const [lead, setLead] = useState<number>(10);
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [panel, setPanel] = useState<"window" | "lead" | "days" | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (active) {
      setName("");
      setNote("");
      setPanel(null);
    }
    const opt = WINDOW_OPTIONS.find((o) => o.key === initialKey);
    if (active && opt) {
      setKind(opt.kind);
      setWindowKey(opt.key);
    }
  }, [active, initialKey]);

  const windowName = (o: (typeof WINDOW_OPTIONS)[number]) => `${o.kind === "shubh" ? t("ui.reminders.shubh") : t("ui.reminders.ashubh")} · ${pick(o.ne, o.en)}`;
  const chosen = WINDOW_OPTIONS.find((o) => o.key === windowKey);
  const leadName = (m: number) => (m === 0 ? t("ui.reminders.at_start_2") : t("ui.reminders.m_min", { m }));
  const dayNames = l === "ne" ? WEEKDAYS_NE : WEEKDAYS_EN;
  const toggle = (p: NonNullable<typeof panel>) => setPanel((cur) => (cur === p ? null : p));

  const save = async () => {
    if (saving) return;
    if (!online) {
      Alert.alert(t("ui.reminders.connection_needed"), t("ui.reminders.creating_a_reminder_needs_a_connection"));
      return;
    }
    setSaving(true);
    try {
      await createReminder({
        profile_id: null,
        window_kind: kind,
        window_key: windowKey,
        lead_minutes: lead,
        weekdays,
        label: encodeReminderLabel(name, note),
        enabled: true,
      });
      const refreshed = await listReminders();
      await notifStore.setReminders(refreshed);
      await onCreated();
    } catch {
      Alert.alert(t("ui.reminders.could_not_create"), t("ui.reminders.please_try_again"));
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = (d: number) =>
    setWeekdays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));

  return (
    <View className="gap-4 px-4 pb-6 pt-3">
      <View className="flex-row items-center justify-between">
        <RoundButton icon="close" label={t("events.cancel")} onPress={onClose} />
        <Text className="text-title font-semibold text-foreground" style={nepaliTextStyle(17)}>
          {t("ui.reminders.new_reminder")}
        </Text>
        <RoundButton icon="checkmark" label={t("ui.reminders.create_reminder")} onPress={() => void save()} filled={online} busy={saving} />
      </View>
      {subtitle ? (
        <Text className="-mt-2 text-center text-caption text-muted-foreground" style={nepaliTextStyle(13)}>
          {subtitle}
        </Text>
      ) : null}

      <TitleField value={name} onChange={setName} placeholder={t("ui.reminders.name_placeholder")} maxLength={REMINDER_NAME_MAX} />

      <Group>
        <TextInput
          value={note}
          onChangeText={setNote}
          maxLength={REMINDER_NOTE_MAX}
          placeholder={t("ui.reminders.description_placeholder")}
          placeholderTextColor={colors.mutedForeground}
          accessibilityLabel={t("ui.reminders.description")}
          multiline
          textAlignVertical="top"
          className="min-h-20 py-3 text-body text-foreground"
          style={nepaliTextStyle(16)}
        />
      </Group>

      <Group>
        <Row label={t("ui.reminders.window")} value={chosen ? pick(chosen.ne, chosen.en) : ""} onPress={() => toggle("window")} updown />
        {panel === "window"
          ? WINDOW_OPTIONS.map((o) => (
              <Option
                key={o.key}
                label={windowName(o)}
                tone={o.kind === "shubh" ? "good" : "bad"}
                active={windowKey === o.key}
                onPress={() => {
                  setWindowKey(o.key);
                  setKind(o.kind);
                  setPanel(null);
                }}
              />
            ))
          : null}
      </Group>

      <Group>
        <Row label={t("ui.reminders.remind_me")} value={leadName(lead)} onPress={() => toggle("lead")} updown />
        {panel === "lead"
          ? LEAD_MINUTE_OPTIONS.map((m) => (
              <Option key={m} label={leadName(m)} active={lead === m} onPress={() => { setLead(m); setPanel(null); }} />
            ))
          : null}
        <Divider />
        {/* No day picked means every day; the list stays open while days are ticked. */}
        <Row
          label={t("ui.reminders.days")}
          value={weekdays.length === 0 || weekdays.length === 7 ? t("ui.reminders.every_day") : weekdays.map((d) => dayNames[d]).join(" ")}
          onPress={() => toggle("days")}
          updown
        />
        {panel === "days" ? (
          <>
            <Option label={t("ui.reminders.every_day")} active={weekdays.length === 0} onPress={() => setWeekdays([])} />
            {dayNames.map((label, d) => (
              <Option key={label} label={label} active={weekdays.includes(d)} onPress={() => toggleDay(d)} />
            ))}
          </>
        ) : null}
      </Group>
    </View>
  );
}
