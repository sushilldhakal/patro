/** Shared by apps/web/src/components/panchanga/use-panchanga-mode.ts and apps/mobile/components/panchanga/use-panchanga-mode.ts (moved here from both, unchanged). */
import { dateTimeFormat, validTimeZone } from "../calendar/zoned-time";

export function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function defaultClockForTimezone(timezone: string): string {
  const parts = dateTimeFormat("en-GB", {
    timeZone: validTimeZone(timezone),
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const h = parts.find((p) => p.type === "hour")?.value ?? "12";
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  return formatClockParts(Number(h) % 24, Number(m));
}

export function formatClockParts(hour: number, minute: number): string {
  return `${pad2(hour)}:${pad2(minute)}`;
}

/** `HH:MM` as hour and minute, each clamped to the clock (junk reads as 0). */
export function parseClockParts(clock: string): { hour: number; minute: number } {
  const [h, m] = clock.split(":");
  const hour = Number(h);
  const minute = Number(m);
  return {
    hour: Number.isFinite(hour) ? Math.min(23, Math.max(0, hour)) : 0,
    minute: Number.isFinite(minute) ? Math.min(59, Math.max(0, minute)) : 0,
  };
}
