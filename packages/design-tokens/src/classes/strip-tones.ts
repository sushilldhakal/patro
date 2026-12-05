import { illustration } from "../illustration";
import { withAlpha } from "../color";

/** The panchanga strip's band kinds (read-models/panchanga/day-strip `Tone`). */
export type StripTone = "tithi" | "nak" | "yoga" | "karana" | "lagna" | "good" | "bad" | "plain";

/**
 * A band's fill. Stronger on a dark card (the light theme's tints all but vanished there);
 * neighbouring spans alternate strong / faint, so each changeover reads at a glance.
 */
export function stripToneFill(tone: StripTone, alt: boolean | undefined, isDark: boolean, foreground: string): string {
  const pair = (c: string) => withAlpha(c, isDark ? (alt ? 0.2 : 0.48) : alt ? 0.1 : 0.32);
  switch (tone) {
    case "tithi": return pair(illustration.amber78);
    case "nak": return pair(illustration.teal36);
    case "yoga": return pair(illustration.orange36);
    case "karana": return pair(illustration.sky31);
    case "lagna": return withAlpha(foreground, isDark ? (alt ? 0.06 : 0.16) : alt ? 0.03 : 0.1);
    case "good": return withAlpha(illustration.green40, isDark ? 0.3 : 0.16);
    case "bad": return withAlpha(illustration.red57, isDark ? 0.3 : 0.16);
    default: return withAlpha(illustration.amber78, isDark ? 0.32 : 0.2);
  }
}
