import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { todayAdStringInTimezone, zonedWallTimeToInstant } from "@vedic-patro/domain/calendar/zoned-time";

/** Longest wait between checks, so a paused JS clock or a zone-rule change cannot leave today a day behind. */
const MOST_WAIT_MS = 6 * 3_600_000;

/**
 * Today's AD date in `timeZone`, moving on at that zone's midnight and whenever the app comes
 * back to the front. Tab screens stay mounted, so a date read once kept showing yesterday as
 * today the morning after.
 */
export function useTodayAd(timeZone: string): string {
  const [today, setToday] = useState(() => todayAdStringInTimezone(new Date(), timeZone));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      const now = new Date();
      const day = todayAdStringInTimezone(now, timeZone);
      setToday(day);
      const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
      const midnight = zonedWallTimeToInstant(y, m, d + 1, 0, 0, timeZone).getTime();
      timer = setTimeout(refresh, Math.min(Math.max(midnight - now.getTime(), 0) + 1_000, MOST_WAIT_MS));
    };
    refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [timeZone]);

  return today;
}
