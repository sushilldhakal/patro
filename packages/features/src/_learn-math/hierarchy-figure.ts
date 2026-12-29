// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
import { illustration } from "@vedic-patro/design-tokens";

export type Accent = "teal" | "amber" | "sky";

export function accentVar(accent: Accent): string {
  /* Only three accents exist as tokens; the Moon borrows the app's cool blue
     so its stream reads apart from the Sun's warm one in both themes. */
  return accent === "amber"
    ? "var(--tm-amber)"
    : accent === "teal"
      ? "var(--tm-teal)"
      : illustration.sky63;
}
