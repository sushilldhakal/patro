/** What both canvases work out the same way: what is in sight, and how small it is drawn. */
import type { PersonKind } from "@vedic-patro/domain/family/family-tree";
import type { CanvasItem, FamilyCanvasProps } from "./contract";

export const MAX_ZOOM = 1.6;
export const START_ZOOM = 0.94;
/** Below this a name cannot be read: people are drawn as blocks. */
export const CARD_ZOOM = 0.42;
/** A tap on a block comes this close. */
export const READ_ZOOM = 0.9;
export const RAIL_WIDTH = 56;
export const RAIL_H = 44;
export const MAP_W = 104;
export const MAP_H = 128;
export const TONES: readonly PersonKind[] = ["male", "daughter", "married-in", "deceased"];

export type Region = { x1: number; y1: number; x2: number; y2: number };

/** The zoom that shows the whole drawing, never closer than a readable card. */
export function fitZoom(width: number, height: number, viewWidth: number, viewHeight: number): number {
  "worklet";
  return Math.min(START_ZOOM, (viewWidth - 16) / width, (viewHeight - 16) / height);
}

const meets = (r: Region, x1: number, y1: number, x2: number, y2: number) => x2 >= r.x1 && x1 <= r.x2 && y2 >= r.y1 && y1 <= r.y2;

export const inSight = (items: CanvasItem[], r: Region) => items.filter((i) => meets(r, i.x, i.y, i.x + i.width, i.y + i.height));

/** The lines in sight, as one path. */
export const linePath = (lines: FamilyCanvasProps["lines"], r: Region) =>
  lines
    .filter((l) => meets(r, l.x1, l.y1, l.x2, l.y2))
    .map((l) => l.d)
    .join("");

/** Each kind's people as one path of blocks, those the filter leaves out apart. */
export function blockPaths(items: CanvasItem[]): { key: string; tone: PersonKind; opacity: number; d: string }[] {
  const paths = new Map<string, string[]>();
  for (const i of items) {
    if (!i.tone) continue;
    const key = i.faded ? `${i.tone}-faded` : i.tone;
    const list = paths.get(key) ?? [];
    list.push(`M${i.x} ${i.y}h${i.width}v${i.height}h${-i.width}z`);
    paths.set(key, list);
  }
  return TONES.flatMap((tone) =>
    [
      { key: `${tone}-faded`, opacity: 0.15 },
      { key: tone as string, opacity: 0.65 },
    ].flatMap(({ key, opacity }) => (paths.has(key) ? [{ key, tone, opacity, d: paths.get(key)!.join("") }] : [])),
  );
}

/** The first names written on blocks, each as large as its block lets it, left out where it would be too small to read. */
export function blockLabels(items: CanvasItem[], zoom: number): { key: string; text: string; x: number; y: number; size: number }[] {
  return items.flatMap((i) => {
    if (!i.short || !i.tone || i.faded) return [];
    const size = Math.min(i.height * 0.6, (i.width * 0.92) / (0.55 * i.short.length));
    if (size * zoom >= 5) return [{ key: i.key, text: i.short, x: i.x + i.width / 2, y: i.y + i.height / 2, size }];
    // Too long to fit at the smallest readable size: its first letters.
    const small = 5 / zoom;
    const fits = Math.floor((i.width * 0.92) / (0.55 * small)) - 1;
    return fits >= 3 ? [{ key: i.key, text: `${i.short.slice(0, fits)}…`, x: i.x + i.width / 2, y: i.y + i.height / 2, size: small }] : [];
  });
}

/** Every how many generations the rail has room for a label. */
export function railStep(rows: { y: number }[], zoom: number): number {
  const pitch = rows.length > 1 ? (rows[1]!.y - rows[0]!.y) * zoom : RAIL_H * 2;
  return Math.max(1, Math.ceil((RAIL_H + 4) / Math.max(pitch, 1)));
}

/** The map's scale: the whole drawing in its box. */
export const mapScale = (width: number, height: number) => Math.min(MAP_W / width, MAP_H / height);
