import { useCallback, useState } from "react";
import { defaultClockForTimezone, formatClockParts, parseClockParts } from "@vedic-patro/domain/panchanga/panchanga-mode";

const normalize = (raw: string) => {
  const { hour, minute } = parseClockParts(raw);
  return formatClockParts(hour, minute);
};

/** The panchanga page's `HH:MM` clock: a link's ?time= wins, otherwise the place's time now (never a clock from an earlier visit). */
export function usePanchangaClock(defaultTimezone: string, initial?: { clock?: string }) {
  const [clock, setClockState] = useState(() => (initial?.clock ? normalize(initial.clock) : defaultClockForTimezone(defaultTimezone)));
  const setClock = useCallback((next: string) => setClockState(normalize(next)), []);
  return { clock, setClock };
}
