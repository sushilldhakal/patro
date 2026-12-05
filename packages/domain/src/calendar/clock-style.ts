/**
 * The reader's clock: "12" (1:05 pm) or "24" (13:05), set in Preferences → General and kept by the app.
 * null until they choose: each screen then keeps its own default (the patro 24-hour, English weather 12-hour).
 */
import { normalizeLang } from "../locale";

export type ClockStyle = "12" | "24";

let style: ClockStyle | null = null;
const listeners = new Set<() => void>();

export function setClockStyle(next: ClockStyle | null): void {
  if (next === style) return;
  style = next;
  listeners.forEach((fn) => fn());
}

/** Called when the reader changes the clock, so every page draws its times again. */
export function subscribeClockStyle(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getClockStyle(): ClockStyle | null {
  return style;
}

/** "HH:MM" (24-hour) as the reader's clock: English "1:05 pm", Nepali "दिउँसो १:०५"; the 24-hour form untouched. */
export function formatClock12(hhmm: string, lang: string | undefined): string {
  const match = hhmm.match(/(\d{1,2}):(\d{2})/);
  if (!match) return hhmm;
  const h = Number(match[1]) % 24;
  const m = match[2];
  const h12 = h % 12 || 12;
  if (normalizeLang(lang) === "en") return `${h12}:${m} ${h < 12 ? "am" : "pm"}`;
  // The times of day a Nepali reader says before the clock.
  const part = h >= 4 && h < 12 ? "बिहान" : h >= 12 && h < 16 ? "दिउँसो" : h >= 16 && h < 19 ? "साँझ" : "राति";
  return `${part} ${h12}:${m}`;
}

/**
 * An "H:MM" / "HH:MM" clock (ASCII digits) as the reader chose it: 12-hour when picked in
 * Preferences, else as given. Digits stay ASCII; the caller localizes them.
 */
export function readerClock(hhmm: string, lang?: string): string {
  return getClockStyle() === "12" && /^\d{1,2}:\d\d$/.test(hhmm) ? formatClock12(hhmm, lang) : hhmm;
}
