/**
 * The maths behind the market chart: which slice of the data is on screen (pinch and pan move it),
 * how many candles fit (longer views merge days into weeks or months, as trading apps do), and the
 * price levels for the grid. Pure, so it is tested without a phone.
 */

/** One bar: a day's (or a merged span's) open, high, low, close and volume; `at` indexes the first day. */
export type Candle = { o: number; h: number; l: number; c: number; v: number; at: number; to: number };

/** The visible part of `n` points: [start, end) as fractional indices. */
export type Window = { start: number; end: number };

/** Fewest points a view may show (a pinch stops zooming in here). */
export const MIN_VISIBLE = 8;

/** Keeps a window inside the data and at least {@link MIN_VISIBLE} wide (or all of it, if shorter). */
export function clampWindow(w: Window, n: number): Window {
  const minSpan = Math.min(n, MIN_VISIBLE);
  let span = Math.max(minSpan, Math.min(n, w.end - w.start));
  if (!Number.isFinite(span)) span = n;
  let start = Math.max(0, Math.min(n - span, w.start));
  if (!Number.isFinite(start)) start = 0;
  return { start, end: start + span };
}

/** The window after a pinch of `scale` (>1 zooms in) about `focus` (0–1 across the plot). */
export function zoomWindow(w: Window, n: number, scale: number, focus: number): Window {
  const span = w.end - w.start;
  const next = span / Math.max(0.05, scale);
  const pivot = w.start + span * Math.min(1, Math.max(0, focus));
  return clampWindow({ start: pivot - (pivot - w.start) * (next / span), end: pivot + (w.end - pivot) * (next / span) }, n);
}

/** The window after a drag of `dxFraction` of the plot width (positive drags right: earlier days). */
export function panWindow(w: Window, n: number, dxFraction: number): Window {
  const shift = -(w.end - w.start) * dxFraction;
  return clampWindow({ start: w.start + shift, end: w.end + shift }, n);
}

/** The last `count` points (a time-range button), or everything. */
export function lastWindow(n: number, count: number): Window {
  return clampWindow({ start: n - count, end: n }, n);
}

/** Days merged into one bar so a view of `visible` days draws at most `maxBars` bars: 1, 5 (a week) or 21 (a month)… */
export function barSpan(visible: number, maxBars: number): number {
  for (const s of [1, 5, 21, 63, 252]) if (visible / s <= maxBars) return s;
  return Math.ceil(visible / maxBars);
}

/** Merges consecutive days `span` at a time into bars (open of the first, close of the last). */
export function mergeCandles(days: Candle[], span: number): Candle[] {
  if (span <= 1) return days;
  const out: Candle[] = [];
  // Aligned to the data's end, so the latest bar is always a whole span ending today.
  const first = days.length % span;
  if (first) out.push(merge(days.slice(0, first)));
  for (let i = first; i < days.length; i += span) out.push(merge(days.slice(i, i + span)));
  return out;
}

/**
 * The bars covering days [from, to), `span` days to a bar, grouped by absolute position (day 0–4,
 * 5–9…), so a bar never changes while the reader pans.
 */
export function bucketCandles(days: Candle[], from: number, to: number, span: number): Candle[] {
  const lo = Math.max(0, Math.floor(from / span) * span);
  const hi = Math.min(days.length, Math.ceil(to / span) * span);
  const out: Candle[] = [];
  for (let i = lo; i < hi; i += span) out.push(span === 1 ? days[i]! : merge(days.slice(i, Math.min(hi, i + span))));
  return out;
}

function merge(group: Candle[]): Candle {
  let h = -Infinity;
  let l = Infinity;
  let v = 0;
  for (const d of group) {
    if (d.h > h) h = d.h;
    if (d.l < l) l = d.l;
    v += d.v;
  }
  return { o: group[0]!.o, c: group.at(-1)!.c, h, l, v, at: group[0]!.at, to: group.at(-1)!.to };
}

/**
 * Indices of at most `max` points of `values[from..to)` that keep the line's shape: each bucket keeps
 * its lowest and highest point, so no peak or dip disappears when a long history is drawn small.
 */
export function thinIndices(values: number[], from: number, to: number, max: number): number[] {
  const count = to - from;
  if (count <= max) return Array.from({ length: Math.max(0, count) }, (_, i) => from + i);
  const buckets = Math.max(1, Math.floor(max / 2));
  const size = count / buckets;
  const out: number[] = [];
  for (let b = 0; b < buckets; b++) {
    const s = from + Math.floor(b * size);
    const e = Math.min(to, from + Math.floor((b + 1) * size));
    let lo = s;
    let hi = s;
    for (let i = s; i < e; i++) {
      if (values[i]! < values[lo]!) lo = i;
      if (values[i]! > values[hi]!) hi = i;
    }
    if (lo === hi) out.push(lo);
    else out.push(Math.min(lo, hi), Math.max(lo, hi));
  }
  if (out.at(-1) !== to - 1) out.push(to - 1);
  if (out[0] !== from) out.unshift(from);
  return out;
}

/** About `count` round price levels covering [lo, hi] (1, 2, 2.5 or 5 × a power of ten apart). */
export function niceTicks(lo: number, hi: number, count = 4): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * pow >= raw) ?? 10) * pow;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}
