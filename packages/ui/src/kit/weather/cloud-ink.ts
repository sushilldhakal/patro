import { weatherInk } from "@vedic-patro/design-tokens";

/** Meteocons' near-white cloud and fog colours (gradient top; bottom, outline and fog). */
const CLOUD_TOP = new RegExp(weatherInk.meteoconCloud.top.join("|"), "gi");
const CLOUD_EDGE = new RegExp(weatherInk.meteoconCloud.edge.join("|"), "gi");

/** A Meteocon with its white clouds redrawn grey, so they show on a light card. */
export function meteoconOnLight(xml: string): string {
  const [top, edge] = weatherInk.cloudOnLight;
  return xml.replace(CLOUD_TOP, top).replace(CLOUD_EDGE, edge);
}

/** "#rrggbb" as Lottie's 0–1 channels. */
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Lottie colour runs (r, g, b) to replace: the same cloud colours as the SVGs, by channel. */
const LOTTIE_SWAPS = (() => {
  const [top, edge] = weatherInk.cloudOnLight.map(channels);
  return [
    ...weatherInk.meteoconCloud.top.map((h) => [channels(h), top!] as const),
    ...weatherInk.meteoconCloud.edge.map((h) => [channels(h), edge!] as const),
  ];
})();

const near = (a: number, b: number) => Math.abs(a - b) < 0.003;

/** Replaces a matching (r, g, b) run in place at `i`; true if it did. */
function swapAt(k: number[], i: number): boolean {
  for (const [from, to] of LOTTIE_SWAPS) {
    if (near(k[i]!, from[0]!) && near(k[i + 1]!, from[1]!) && near(k[i + 2]!, from[2]!)) {
      k[i] = to[0]!;
      k[i + 1] = to[1]!;
      k[i + 2] = to[2]!;
      return true;
    }
  }
  return false;
}

/** A Meteocon Lottie (a deep copy) with its white clouds and fog redrawn grey, for a light card. */
export function lottieOnLight(animation: object): object {
  const copy = JSON.parse(JSON.stringify(animation)) as unknown;
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== "object") return;
    const node = o as Record<string, { k?: unknown; p?: number }>;
    // A solid colour: c.k = [r, g, b, a].
    const solid = node.c?.k;
    if (Array.isArray(solid) && typeof solid[0] === "number") swapAt(solid as number[], 0);
    // A gradient: g.k.k = [offset, r, g, b] × p stops, then opacity stops.
    const stops = (node.g?.k as { k?: unknown } | undefined)?.k;
    if (Array.isArray(stops) && typeof stops[0] === "number" && typeof node.g?.p === "number") {
      for (let s = 0; s < node.g.p; s++) swapAt(stops as number[], s * 4 + 1);
    }
    Object.values(node).forEach(walk);
  };
  walk(copy);
  return copy as object;
}
