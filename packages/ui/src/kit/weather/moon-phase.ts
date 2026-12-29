// Which moon icon a tithi shows (web and native glyphs).
import type { WeatherFactIconName } from "@vedic-patro/features/weather";

/** The Meteocon moon for a tithi (0-based: पूर्णिमा 14, औंसी 29). */
export function moonPhaseIconName(tithiIndex: number): WeatherFactIconName {
  const t = ((Math.round(tithiIndex) % 30) + 30) % 30;
  if (t === 29) return "moon-new";
  if (t <= 5) return "moon-waxing-crescent";
  if (t <= 7) return "moon-first-quarter";
  if (t <= 13) return "moon-waxing-gibbous";
  if (t === 14) return "moon-full";
  if (t <= 20) return "moon-waning-gibbous";
  if (t <= 22) return "moon-last-quarter";
  return "moon-waning-crescent";
}
