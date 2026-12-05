/**
 * Shared drawing kit for the yantra pages: a pen that turns yantra geometry (in units of the main
 * circle's radius R, centre 0,0, y up, East at the top) into SVG paths and placed labels, and the
 * frame builder that styles a yantra for one construction step or for the finished picture.
 * Both apps draw a YantraFrame with nothing but <path> and <text>.
 */
import { splitAksharas } from "@vedic-patro/domain/yantra/aksharas";

export const YANTRA_VIEW = 1000;
const C = YANTRA_VIEW / 2;

export const YANTRA_INK = {
  paper: "#FBF6EA",
  ink: "#3B2F2A",
  muted: "#CDC3B2",
  guide: "#9E9484",
  highlight: "#C62828",
  marma: "#1565C0",
  triangle: "#B71C1C",
  lotus: "#2E7D32",
  lotusFill: "#EAF4E4",
  circle: "#B8860B",
  bhupura: "#1B5E20",
  trikonaFill: "#F8C9C4",
  bija: "#B71C1C",
  text: "#3B2F2A",
} as const;

type Tone = "triangle" | "lotus" | "circle" | "bhupura" | "bindu" | "trikona" | "bija" | "text";

export type YantraShape =
  | { key: string; step: number; kind: "guide" | "marma" | "line" | "fill"; tone?: Tone; d: string }
  | { key: string; step: number; kind: "text"; tone: "bija" | "text"; x: number; y: number; text: string; size: number; rotate: number };

export type YantraFrame = {
  viewBox: string;
  paper: string;
  paths: { key: string; d: string; stroke: string; fill: string; strokeWidth: number; dash?: string }[];
  /** x, y is the glyph's centre; draw with text-anchor middle, baseline at y + size·0.35, rotated about (x, y). */
  labels: { key: string; x: number; y: number; text: string; size: number; rotate: number; fill: string; bold: boolean }[];
};

/** Bhupura gate shape, in units of R. */
export type BhupuraDims = { side: number; gap: number; neck: number; head: number; neckLength: number; headDepth: number };

/** Drawing helpers for one yantra, R view units to the main circle's radius; (ox, oy) moves its centre, in R. */
export function yantraPen(R: number, ox = 0, oy = 0) {
  const px = (x: number) => +(C + (x + ox) * R).toFixed(2);
  const py = (y: number) => +(C - (y + oy) * R).toFixed(2);
  const pt = (x: number, y: number) => `${px(x)} ${py(y)}`;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const polar = (r: number, deg: number) => pt(r * Math.cos(rad(deg)), r * Math.sin(rad(deg)));
  const circle = (r: number) => {
    const rr = +(r * R).toFixed(2);
    return `M ${px(-r)} ${py(0)} a ${rr} ${rr} 0 1 0 ${2 * rr} 0 a ${rr} ${rr} 0 1 0 ${-2 * rr} 0 Z`;
  };
  /** A filled dot of `size` view units. */
  const dot = (x: number, y: number, size: number) =>
    `M ${px(x) - size} ${py(y)} a ${size} ${size} 0 1 0 ${2 * size} 0 a ${size} ${size} 0 1 0 ${-2 * size} 0 Z`;
  const polygon = (points: [number, number][]) => `M ${points.map(([x, y]) => pt(x, y)).join(" L ")} Z`;
  /** Regular polygon of n corners on radius r, one corner at `deg`. */
  const regular = (n: number, r: number, deg: number) =>
    polygon(Array.from({ length: n }, (_, k) => [r * Math.cos(rad(deg + (360 * k) / n)), r * Math.sin(rad(deg + (360 * k) / n))]));

  /** A petal with its tip at `deg` on `outer`, its base spanning ±half degrees on `inner`. */
  const petal = (inner: number, outer: number, deg: number, half: number) => {
    const depth = outer - inner;
    return [
      `M ${polar(inner, deg - half)}`,
      `C ${polar(inner + 0.55 * depth, deg - half)} ${polar(outer - 0.12 * depth, deg - half * 0.4)} ${polar(outer, deg)}`,
      `C ${polar(outer - 0.12 * depth, deg + half * 0.4)} ${polar(inner + 0.55 * depth, deg + half)} ${polar(inner, deg + half)}`,
      `A ${inner * R} ${inner * R} 0 0 1 ${polar(inner, deg - half)}`,
      "Z",
    ].join(" ");
  };
  /** A ring of `count` petals, the first tip at `firstDeg`. */
  const lotus = (count: number, inner: number, outer: number, firstDeg = 90) =>
    Array.from({ length: count }, (_, k) => petal(inner, outer, firstDeg - (k * 360) / count, 180 / count)).join(" ");
  /**
   * A pointed petal: its sides swell a little past the base, then curve in to a sharp tip (an onion-dome
   * outline), the lotus petal printed on most yantras. `width` scales the swell (1 = as wide as the base).
   */
  const pointedPetal = (inner: number, outer: number, deg: number, half: number, width = 1) => {
    const d = outer - inner;
    const b = inner * Math.sin(rad(half)) * width;
    const [cx, cy] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
    const at = (u: number, v: number) => pt(u * cx + v * cy, u * cy - v * cx);
    const sideTo = (s: number) =>
      `C ${at(inner + 0.22 * d, s * 1.08 * b)} ${at(inner + 0.45 * d, s * 0.98 * b)} ${at(inner + 0.6 * d, s * 0.66 * b)} ` +
      `C ${at(inner + 0.72 * d, s * 0.38 * b)} ${at(outer - 0.16 * d, s * 0.06 * b)} ${at(outer, 0)}`;
    const back = (s: number) =>
      `C ${at(outer - 0.16 * d, s * 0.06 * b)} ${at(inner + 0.72 * d, s * 0.38 * b)} ${at(inner + 0.6 * d, s * 0.66 * b)} ` +
      `C ${at(inner + 0.45 * d, s * 0.98 * b)} ${at(inner + 0.22 * d, s * 1.08 * b)} ${polar(inner, deg + half)}`;
    return [`M ${polar(inner, deg - half)}`, sideTo(1), back(-1), `A ${inner * R} ${inner * R} 0 0 1 ${polar(inner, deg - half)}`, "Z"].join(" ");
  };
  /** A ring of `count` pointed petals, the first tip at `firstDeg`. */
  const pointedLotus = (count: number, inner: number, outer: number, firstDeg = 90, width = 1) =>
    Array.from({ length: count }, (_, k) => pointedPetal(inner, outer, firstDeg - (k * 360) / count, 180 / count, width)).join(" ");

  /** One bhupura line: a square with a T-shaped gate on each side, offset outward by i gaps. */
  const bhupuraLine = (b: BhupuraDims, i: number) => {
    // Each line moves its gate's underside in by one gap and its square out by one, so line i's neck is
    // 2·i gaps shorter; it must stay positive or the lines cross.
    if (b.neckLength <= 2 * i * b.gap) throw new Error(`bhupura neck ${b.neckLength} too short for gap ${b.gap} on line ${i}`);
    const s = b.side + i * b.gap;
    const n = b.neck + i * b.gap;
    const w = b.head + i * b.gap;
    const under = b.side + b.neckLength - i * b.gap;
    const top = b.side + b.neckLength + b.headDepth + i * b.gap;
    const side: [number, number][] = [[-s, s], [-n, s], [-n, under], [-w, under], [-w, top], [w, top], [w, under], [n, under], [n, s]];
    const turns: ((u: number, v: number) => [number, number])[] = [(u, v) => [u, v], (u, v) => [v, -u], (u, v) => [-u, -v], (u, v) => [-v, u]];
    return polygon(turns.flatMap((turn) => side.map(([u, v]) => turn(u, v))));
  };

  /** A label centred at (x, y) in R units. */
  const label = (key: string, step: number, x: number, y: number, text: string, size: number, tone: "bija" | "text" = "text", rotate = 0): YantraShape => ({
    key, step, kind: "text", tone, x: px(x), y: py(y), text, size, rotate,
  });
  /** A label on radius r at `deg`, its top pointing outward (how text runs round a yantra). */
  const radial = (key: string, step: number, r: number, deg: number, text: string, size: number, tone: "bija" | "text" = "text") =>
    label(key, step, r * Math.cos(rad(deg)), r * Math.sin(rad(deg)), text, size, tone, 90 - deg);
  /** A mantra written clockwise round radius r from the top, one akshara at a time, a small gap between words. */
  const ring = (key: string, step: number, r: number, text: string, size: number) => {
    const parts = splitAksharas(text);
    const slots = parts.reduce((n, p) => n + (p === null ? 0.6 : 1), 0) + 0.6;
    const per = 360 / slots;
    let at = 0;
    const out: YantraShape[] = [];
    parts.forEach((p, i) => {
      if (p === null) {
        at += 0.6;
        return;
      }
      out.push(radial(`${key}-${i}`, step, r, 90 - (at + 0.5) * per, p, size, "bija"));
      at += 1;
    });
    return out;
  };

  return { px, py, pt, polar, circle, dot, polygon, regular, petal, lotus, pointedPetal, pointedLotus, bhupuraLine, label, radial, ring };
}

/** A square view of the drawing reaching `reach` R from the centre. */
export const yantraViewBox = (R: number, reach: number) => {
  const half = Math.min(reach * R, C);
  return `${C - half} ${C - half} ${2 * half} ${2 * half}`;
};

/**
 * What to draw at a stage — a step number, or "final" for the finished yantra — and how: earlier steps
 * muted, the current one in red; guides and marma dots only up to `guidesUntil`.
 */
export function yantraFrame(shapes: YantraShape[], stage: number | "final", opts: { steps: number; guidesUntil: number; viewBox: string }): YantraFrame {
  const final = stage === "final";
  const upTo = final ? opts.steps : stage;
  const shown = shapes.filter((s) => s.step <= upTo && (s.kind === "line" || s.kind === "fill" || s.kind === "text" || (!final && upTo <= opts.guidesUntil)));
  const frame: YantraFrame = { viewBox: opts.viewBox, paper: YANTRA_INK.paper, paths: [], labels: [] };
  for (const s of shown) {
    const current = !final && s.step === stage;
    if (s.kind === "text") {
      const fill = final ? (s.tone === "bija" ? YANTRA_INK.bija : YANTRA_INK.text) : current ? YANTRA_INK.highlight : YANTRA_INK.guide;
      frame.labels.push({ key: s.key, x: s.x, y: s.y, text: s.text, size: s.size, rotate: s.rotate, fill, bold: s.tone === "bija" });
    } else {
      frame.paths.push({ key: s.key, d: s.d, ...(final ? finalStyle(s.tone) : stepStyle(s.kind, s.tone, current)) });
    }
  }
  if (final) colourFinal(frame, shown);
  return frame;
}

/**
 * The finished yantra in the logo's colours: a teal bhupura on a pale teal ground, lotus rings in turn gold,
 * mint and saffron, a warm white main circle, vermilion triangles washed with saffron, a red bindu, teal and
 * red letters. The ground and the petals go underneath so nothing inside is covered.
 */
const FINAL = {
  paper: "#FBF4E2",
  ground: "#E3EFEC",
  glow: "#FFFBF0",
  bhupura: "#0B565A",
  circle: "#B07D1A",
  triangle: "#B3261E",
  triangleWash: "rgba(217, 119, 6, 0.12)",
  bindu: "#B3261E",
  bija: "#9A1B16",
  text: "#073F43",
  lotus: [
    { fill: "#F6DA8A", stroke: "#B07D1A" },
    { fill: "#D3EBE3", stroke: "#0E6A6F" },
    { fill: "#FBD3A8", stroke: "#C2620A" },
  ],
} as const;

function colourFinal(frame: YantraFrame, shown: YantraShape[]) {
  const tone = new Map(shown.map((s) => [s.key, s.kind === "text" ? undefined : s.tone]));
  frame.paper = FINAL.paper;
  let ring = 0;
  const layer = (key: string) => (key.endsWith("bhupura-0") ? 0 : tone.get(key) === "lotus" ? 1 : key === "circle" ? 2 : 3);
  frame.paths = frame.paths
    .map((p, i) => ({ p, i }))
    .sort((a, b) => layer(a.p.key) - layer(b.p.key) || a.i - b.i)
    .map(({ p }) => {
      const t = tone.get(p.key);
      if (t === "bhupura") return { ...p, stroke: FINAL.bhupura, fill: p.key.endsWith("bhupura-0") ? FINAL.ground : "none", strokeWidth: 3 };
      if (t === "lotus") {
        const c = FINAL.lotus[ring++ % FINAL.lotus.length]!;
        return { ...p, stroke: c.stroke, fill: c.fill, strokeWidth: 2 };
      }
      if (t === "triangle") return { ...p, stroke: FINAL.triangle, fill: FINAL.triangleWash, strokeWidth: 2.6 };
      if (t === "bindu") return { ...p, stroke: FINAL.bindu, fill: FINAL.bindu };
      // the main circle glows warm white, so the figure inside it stands out from the ground
      if (p.key === "circle") return { ...p, stroke: FINAL.circle, fill: FINAL.glow, strokeWidth: 2.6 };
      if (t === "circle" || t === undefined) return { ...p, stroke: p.stroke === "none" ? "none" : FINAL.circle };
      return p;
    });
  frame.labels = frame.labels.map((l) => ({ ...l, fill: l.bold ? FINAL.bija : FINAL.text }));
}

function finalStyle(tone?: Tone) {
  switch (tone) {
    case "triangle": return { stroke: YANTRA_INK.triangle, fill: "none", strokeWidth: 2.4 };
    case "lotus": return { stroke: YANTRA_INK.lotus, fill: YANTRA_INK.lotusFill, strokeWidth: 2 };
    case "bhupura": return { stroke: YANTRA_INK.bhupura, fill: "none", strokeWidth: 3 };
    case "bindu": return { stroke: YANTRA_INK.triangle, fill: YANTRA_INK.triangle, strokeWidth: 1 };
    case "trikona": return { stroke: "none", fill: YANTRA_INK.trikonaFill, strokeWidth: 0 };
    default: return { stroke: YANTRA_INK.circle, fill: "none", strokeWidth: 2.4 };
  }
}

function stepStyle(kind: "guide" | "marma" | "line" | "fill", tone: Tone | undefined, current: boolean) {
  const color = current ? YANTRA_INK.highlight : YANTRA_INK.ink;
  if (kind === "guide") return { stroke: current ? YANTRA_INK.highlight : YANTRA_INK.guide, fill: "none", strokeWidth: 1.4, dash: "8 6" };
  if (kind === "marma") return { stroke: "none", fill: YANTRA_INK.marma, strokeWidth: 0 };
  if (tone === "bindu") return { stroke: color, fill: color, strokeWidth: 1 };
  if (tone === "trikona") return { stroke: "none", fill: current ? YANTRA_INK.trikonaFill : "none", strokeWidth: 0 };
  if (tone === "lotus") return { stroke: current ? color : YANTRA_INK.muted, fill: "none", strokeWidth: current ? 2.6 : 1.6 };
  return { stroke: current ? color : YANTRA_INK.muted, fill: "none", strokeWidth: current ? 3.4 : 1.8 };
}
