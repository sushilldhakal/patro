import { AD_MONTHS_SHORT, BS_MONTH_NAMES, BS_MONTHS_NE, WEEKDAYS_EN, WEEKDAYS_NE, bsFromCivilIso, formatDigits } from "@vedic-patro/domain/calendar/bs-calendar";
import { tFor } from "@vedic-patro/i18n/runtime";
import type { WidgetCount } from "@/widgets/today-widget-props";

/** A festival or public holiday ahead, by its AD date, named in the reader's language. */
export type Festival = { iso: string; title: string };

/** The festivals and holidays ahead as the last widget refresh found them (the countdown's "next festival"). */
let ahead: Festival[] = [];
export const setFestivalsAhead = (list: Festival[]) => {
  ahead = list;
};

const dayMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/**
 * The Countdown widget on the day `today`: the days to the reader's day (`date`, ISO AD), or with none picked to the
 * next festival or holiday from `today` on. Past the day it counts the days since. Undefined: nothing to count to.
 * Nepali shows the BS date only (no English month names); English adds the AD date.
 */
export function countFor(today: string, pick: { countTitle: string; countDate: string }, lang: "ne" | "en", festivals: Festival[] = ahead): WidgetCount | undefined {
  const next = pick.countDate ? null : festivals.find((f) => f.iso >= today);
  const iso = pick.countDate || next?.iso;
  if (!iso) return undefined;
  const en = lang === "en";
  const n = Math.round((dayMs(iso) - dayMs(today)) / 86_400_000);
  const bs = bsFromCivilIso(iso);
  const bsDate = `${(en ? BS_MONTH_NAMES : BS_MONTHS_NE)[bs.month - 1] ?? ""} ${formatDigits(bs.day, lang)}`;
  const [, mo = 1, d = 1] = iso.split("-").map(Number);
  return {
    title: pick.countTitle || next?.title || "",
    n: n === 0 ? tFor(lang, "widgets.today") : formatDigits(Math.abs(n), lang),
    unit: n === 0 ? "" : tFor(lang, n < 0 ? "widgets.days_ago" : Math.abs(n) === 1 ? "widgets.day_one" : "widgets.days"),
    weekday: (en ? WEEKDAYS_EN : WEEKDAYS_NE)[new Date(dayMs(iso) + 43_200_000).getUTCDay()] ?? "",
    date: en ? `${bsDate} · ${AD_MONTHS_SHORT[mo - 1]} ${d}` : bsDate,
  };
}
