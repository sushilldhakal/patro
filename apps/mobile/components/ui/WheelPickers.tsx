import { useMemo, useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { adMonthLabel, bsMonthLabel, bsToAdOrNull, getCurrentBs } from "@vedic-patro/domain/calendar/bs-calendar";
import type { Era } from "@vedic-patro/domain/calendar/era";
import { civilIsoFromDate, civilIsoWeekday } from "@vedic-patro/domain/calendar/patro-day";
import { PatroDayTimeHeader } from "@vedic-patro/ui/kit/shell";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Ionicons } from "@/components/icons/Ionicons";
import { Text } from "@/components/ui/Text";
import { Wheel } from "@/components/ui/Wheel";
import { useClockStyle } from "@/lib/clock-pref";
import { useLocale } from "@/lib/i18n";
import { nepaliTextStyle } from "@/lib/nepali-text";
import { useThemeColors } from "@/lib/theme-context";

/**
 * Tap-to-pick fields for a birth date (the app's day picker, in BS or AD) and a time (hour / minute wheels,
 * 12- or 24-hour as the reader's clock, in a bottom sheet with Cancel and Done).
 * Values stay in the form's own strings: "YYYY-MM-DD" and "HH:MM".
 */

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A birth date: the app's own day picker (day grid, month grid, a year box to type a year straight in, BS or AD), the
 * one the day page opens. Turning a month or year moves the chosen date; tapping a day sets it and closes.
 */
export function DateField({ value, era, onChange, placeholder }: { value: string; era: string; onChange: (v: string) => void; placeholder: string }) {
  const { lang, digits } = useLocale();
  const [open, setOpen] = useState(false);
  const calendar: Era = era === "ad" ? "ad" : "bs";
  const now = new Date();
  const today = calendar === "ad" ? { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() } : getCurrentBs();
  const parsed = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  // An empty field opens on a date twenty-five years back, the usual distance to a birth year.
  const date = parsed ? { year: Number(parsed[1]), month: Number(parsed[2]), day: Number(parsed[3]) } : { year: today.year - 25, month: 1, day: 1 };
  const ad = calendar === "ad" ? new Date(date.year, date.month - 1, date.day) : bsToAdOrNull(date.year, date.month, date.day);
  const set = (year: number, month: number, day: number) => onChange(`${year}-${pad(month)}-${pad(day)}`);
  const monthName = (m: number) => (calendar === "ad" ? adMonthLabel(m, lang) : bsMonthLabel(m, lang));
  const shown = parsed ? `${digits(date.day)} ${monthName(date.month)} ${digits(date.year)}` : "";

  return (
    <>
      <FieldButton icon="calendar-outline" label={shown || placeholder} empty={!shown} onPress={() => setOpen(true)} />
      <PatroDayTimeHeader
        buttonless
        open={open}
        onOpenChange={setOpen}
        era={calendar}
        year={date.year}
        month={date.month}
        day={date.day}
        weekday={ad ? civilIsoWeekday(civilIsoFromDate(ad)) : 0}
        today={today}
        onSelect={set}
        // The sheet alone has no previous/next-day buttons.
        onStepDay={() => {}}
        onToday={() => set(today.year, today.month, today.day)}
      />
    </>
  );
}

export function TimeField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const { t, digits } = useLocale();
  const twelve = useClockStyle() === "12";
  const parsed = /^(\d{1,2}):(\d{2})$/.exec(value);
  const init = parsed ? { h: Number(parsed[1]), m: Number(parsed[2]) } : { h: 6, m: 0 };
  const [draft, setDraft] = useState(init);
  const [open, setOpen] = useState(false);
  const am = [t("ui.time.am"), t("ui.time.pm")];
  const amPm = am.join("|");
  const hour12Items = useMemo(() => Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: digits(i + 1) })), [digits]);
  const hour24Items = useMemo(() => Array.from({ length: 24 }, (_, i) => ({ value: i, label: digits(pad(i)) })), [digits]);
  const minuteItems = useMemo(() => Array.from({ length: 60 }, (_, i) => ({ value: i, label: digits(pad(i)) })), [digits]);
  const amPmItems = useMemo(() => amPm.split("|").map((label, i) => ({ value: i, label })), [amPm]);
  const setHour12 = useMemo(() => (h12: number) => setDraft((prev) => ({ ...prev, h: (h12 % 12) + (prev.h >= 12 ? 12 : 0) })), []);
  const setPm = useMemo(() => (pm: number) => setDraft((prev) => ({ ...prev, h: (prev.h % 12) + (pm ? 12 : 0) })), []);
  const setHour = useMemo(() => (h: number) => setDraft((prev) => ({ ...prev, h })), []);
  const setMinute = useMemo(() => (m: number) => setDraft((prev) => ({ ...prev, m })), []);
  const shown = parsed
    ? twelve
      ? `${digits(init.h % 12 || 12)}:${digits(pad(init.m))} ${am[init.h < 12 ? 0 : 1]}`
      : digits(`${pad(init.h)}:${pad(init.m)}`)
    : "";

  return (
    <>
      <FieldButton
        icon="time-outline"
        label={shown || placeholder}
        empty={!shown}
        onPress={() => {
          setDraft(init);
          setOpen(true);
        }}
      />
      <WheelSheet
        open={open}
        onClose={() => setOpen(false)}
        onDone={() => {
          onChange(`${pad(draft.h)}:${pad(draft.m)}`);
          setOpen(false);
        }}
      >
        {twelve ? (
          <>
            <Wheel value={draft.h % 12 || 12} items={hour12Items} onChange={setHour12} />
            <Wheel value={draft.m} items={minuteItems} onChange={setMinute} />
            <Wheel value={draft.h >= 12 ? 1 : 0} items={amPmItems} onChange={setPm} />
          </>
        ) : (
          <>
            <Wheel value={draft.h} items={hour24Items} onChange={setHour} />
            <Wheel value={draft.m} items={minuteItems} onChange={setMinute} />
          </>
        )}
      </WheelSheet>
    </>
  );
}

function FieldButton({ icon, label, empty, onPress }: { icon: "calendar-outline" | "time-outline"; label: string; empty: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="h-12 flex-row items-center gap-3 rounded-xl border border-border bg-card px-4 active:bg-muted"
    >
      <Text className={empty ? "flex-1 text-base text-muted-foreground" : "flex-1 text-base text-foreground"} style={nepaliTextStyle(16)}>
        {label}
      </Text>
      <Ionicons name={icon} size={20} color={colors.mutedForeground} />
    </Pressable>
  );
}

function WheelSheet({ open, onClose, onDone, children }: { open: boolean; onClose: () => void; onDone: () => void; children: ReactNode }) {
  const { t } = useLocale();
  const colors = useThemeColors();
  return (
    <BottomSheetModal visible={open} onClose={onClose} variant="bottom" sheetStyle={{ backgroundColor: colors.card, borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>
      <View className="flex-row items-center justify-between border-b border-border px-4 py-3">
        <Pressable onPress={onClose} hitSlop={8}>
          <Text className="text-lg text-muted-foreground">{t("common.cancel")}</Text>
        </Pressable>
        <Pressable onPress={onDone} hitSlop={8}>
          <Text className="text-lg font-semibold text-secondary">{t("common.done")}</Text>
        </Pressable>
      </View>
      <View className="flex-row px-2 pb-6">{children}</View>
    </BottomSheetModal>
  );
}
