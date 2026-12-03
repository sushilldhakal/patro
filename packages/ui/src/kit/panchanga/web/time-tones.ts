/** good = शुभ (green), bad = अशुभ (red), neutral = a plain fact (a direction, a place). */
export type TimeTone = "good" | "bad" | "neutral";

const TONE_VAR: Record<TimeTone, string> = {
  good: "var(--color-success)",
  bad: "var(--color-danger)",
  neutral: "var(--muted-foreground)",
};
/** The tone's colour, or a wash of it over the card (light and dark alike). */
export const toneColor = (k: TimeTone) => TONE_VAR[k];
export const toneTint = (k: TimeTone, pct = 12) => `color-mix(in srgb, ${TONE_VAR[k]} ${pct}%, transparent)`;

