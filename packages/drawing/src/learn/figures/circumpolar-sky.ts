// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
export const CX = 236;

export const CY = 176;

export const R = 132;

/** Kathmandu. The limits are ±(90 − φ). */
export const LAT = 27.7;

export const D2R = Math.PI / 180;

/* North to the left, so the pole rises out of the left-hand horizon. */
export const ux = -Math.cos(LAT * D2R);

export const uy = -Math.sin(LAT * D2R);

/* Perpendicular to the axis — the direction a diurnal chord runs. */
export const px = -Math.sin(LAT * D2R);

export const py = Math.cos(LAT * D2R);

/**
 * The circular segment cut off by a declination-δ chord, on the pole side.
 *
 * This is the परिध्रुवीय cap when δ = +(90−φ) and the never-visible cap when
 * δ = −(90−φ). Shading them is what turns three separate chords into two
 * *zones*, which is the thing the article is actually claiming.
 */
export function cap(dec: number): string {
  const [x1, y1, x2, y2] = chord(dec);
  const sweep = dec > 0 ? 1 : 0;
  return `M${x1} ${y1} A${R} ${R} 0 0 ${sweep} ${x2} ${y2} Z`;
}

/** Endpoints of the chord a declination-δ star traces. */
export function chord(dec: number): [number, number, number, number] {
  const s = Math.sin(dec * D2R);
  const c = Math.cos(dec * D2R);
  const cx = CX + R * s * ux;
  const cy = CY + R * s * uy;
  return [cx - R * c * px, cy - R * c * py, cx + R * c * px, cy + R * c * py];
}
