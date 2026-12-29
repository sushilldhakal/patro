/**
 * Overlay label colours for the 3D sky, applied inline. They sit on the dark canvas in both themes, so they never
 * take the theme's foreground (the app's Text would otherwise turn an arbitrary colour class black in light mode).
 */
import { illustration, midnight, neutral, wheel, withAlpha } from "@vedic-patro/design-tokens";

export const SKY_LABEL_COLOR = {
  rashi: illustration.amber61,
  nakshatra: illustration.green66,
  month: illustration.amber77b,
  pada: illustration.green70b,
  cardinal: midnight.vermilion,
  azimuth: illustration.sky67,
  station: illustration.amber70,
  tilt: illustration.amber70,
  axis: illustration.sky78,
  poleStar: illustration.sky91,
  vedicStar: illustration.amber77,
  nebula: illustration.violet80b,
  asterism: illustration.sky93,
  tropic: illustration.amber64,
  observer: illustration.red71,
  hud: neutral.white,
  hudDim: withAlpha(neutral.white, 0.72),
  overlayDim: withAlpha(wheel.ink, 0.62),
} as const;
