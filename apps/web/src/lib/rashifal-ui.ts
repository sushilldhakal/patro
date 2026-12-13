import {
  CalendarDays,
  CalendarRange,
  Orbit,
  Sun,
  type LucideIcon,
} from "lucide-react";
import type { RashifalPeriod } from "@/lib/api";

export {
  toNepaliDigits,
} from "@vedic-patro/domain/jyotish/rashifal-ui";

/**
 * Period tabs are icon-only on the page, so each icon has to carry the whole
 * meaning: the Sun is one sunrise, the two calendar glyphs are the week and the
 * month, and the orbit is a year — Jupiter's own sign-per-year circuit, which is
 * also the graha the server's yearly reading leans on.
 */
export const RASHIFAL_PERIOD_ICON: Record<RashifalPeriod, LucideIcon> = {
  daily: Sun,
  weekly: CalendarDays,
  monthly: CalendarRange,
  yearly: Orbit,
};
