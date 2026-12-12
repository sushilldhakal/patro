import { useCallback, useState } from "react";
import { setLocalStorageItem } from "@/lib/browser";
import { defaultClockForTimezone, formatClockParts, parseClockParts } from "@vedic-patro/domain/panchanga/panchanga-mode";
export { defaultClockForTimezone, formatClockParts, parseClockParts } from "@vedic-patro/domain/panchanga/panchanga-mode";

const CLOCK_KEY = "dhakalPatroPanchClock";

export function usePanchangaClock(
  defaultTimezone: string,
  initial?: { clock?: string },
) {
  const [clock, setClockState] = useState(() => {
    // A link's ?time= wins; otherwise the place's time now, not a clock saved on an earlier visit.
    const raw = initial?.clock;
    if (raw) {
      const { hour, minute } = parseClockParts(raw);
      return formatClockParts(hour, minute);
    }
    return defaultClockForTimezone(defaultTimezone);
  });

  const setClock = useCallback((next: string) => {
    const { hour, minute } = parseClockParts(next);
    const normalized = formatClockParts(hour, minute);
    setClockState(normalized);
    setLocalStorageItem(CLOCK_KEY, normalized);
  }, []);

  return { clock, setClock };
}
