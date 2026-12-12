// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
export const rashiIndex = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30);

/** in-plane angle (deg): sidereal longitude λ → screen direction (मेष ०° at top). */
export const alphaOf = (lonSid: number) => lonSid + 90;
