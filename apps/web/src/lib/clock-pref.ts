import { useSyncExternalStore } from "react";
import { getClockStyle, setClockStyle, subscribeClockStyle, type ClockStyle } from "@vedic-patro/domain/calendar/clock-style";
import { getLocalStorageItem, setLocalStorageItem } from "@vedic-patro/ui/browser-storage";

/** The reader's 12 / 24-hour clock, kept in the browser (the app's Preferences → General choice). */
const KEY = "clockStyle";

/** Read once on the client at start; the server render keeps each page's own default. */
export function restoreClockStyle() {
  const raw = getLocalStorageItem(KEY);
  if (raw === "12" || raw === "24") setClockStyle(raw);
}

export function chooseClockStyle(next: ClockStyle) {
  setClockStyle(next);
  setLocalStorageItem(KEY, next);
}

/** The chosen clock, or null (each page's own default: the patro 24-hour). */
export function useClockStyle(): ClockStyle | null {
  return useSyncExternalStore(subscribeClockStyle, getClockStyle, () => null);
}
