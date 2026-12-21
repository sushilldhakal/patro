/**
 * Draws the yantras taken from Bunce's plates (@vedic-patro/domain/yantra/bunce-yantras): each part of
 * a recipe becomes paths and labels tagged with its construction step. Sizes are in R.
 */
import { AMBA_NUMBERS, BUNCE_YANTRAS, type BuncePart } from "@vedic-patro/domain/yantra/bunce-yantras";
import { devNum } from "@vedic-patro/domain/yantra/drik-yantras";
import { shriYantraGeometry } from "@vedic-patro/domain/yantra/shri-yantra";
import { yantraFrame, yantraPen, yantraViewBox, type BhupuraDims, type YantraFrame, type YantraShape } from "./yantra-frame";

type Pen = ReturnType<typeof yantraPen>;
type Pt = [number, number];
const rad = (deg: number) => (deg * Math.PI) / 180;
const polar = (r: number, deg: number): Pt => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))];
const add = (a: Pt, b: Pt, k = 1): Pt => [a[0] + k * b[0], a[1] + k * b[1]];

const GRID_HALF = 1.05;

/**
 * A gated bhupura of `lines` lines whose inner square has half-side `side`, in the proportions of Bunce's
 * plates: wide, deep gate heads on a short neck.
 */
const dims = (side: number, lines = 1): BhupuraDims => ({ side, gap: Math.min(0.045, (0.17 * side) / (2 * lines)), neck: 0.2 * side, head: 0.66 * side, neckLength: 0.17 * side, headDepth: 0.14 * side });
/** A triangle of corners on radius r, its apex at `deg`, stretched upright by `tall`, moved up by `dy`. */
const triangle = (r: number, deg: number, tall = 1, dx = 0, dy = 0): Pt[] => [0, 120, 240].map((k) => { const [x, y] = polar(r, deg + k); return [x + dx, y * tall + dy]; });

/** A square whose sides step outward in the middle: half-side s, the step a wide and d deep. */
function steppedPath(pen: Pen, s: number, a: number, d: number) {
  const side: Pt[] = [[-s, s], [-a, s], [-a, s + d], [a, s + d], [a, s]];
  const turns = [(p: Pt): Pt => p, (p: Pt): Pt => [p[1], -p[0]], (p: Pt): Pt => [-p[0], -p[1]], (p: Pt): Pt => [-p[1], p[0]]];
  return pen.polygon(turns.flatMap((t) => side.map(t)));
}

/** Amba's three bands: each lies inside one side of the triangle and runs past one corner. */
function bands(r: number) {
  const v = [90, 210, 330].map((deg) => polar(r, deg));
  const w = r * 0.42;
  const ext = r * 0.5;
  return [0, 1, 2].map((i) => {
    // band i lies along side v[(i+2)%3] → v[i] and runs out past v[i]
    const from = v[(i + 2) % 3]!;
    const to = v[i]!;
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const dir: Pt = [(to[0] - from[0]) / len, (to[1] - from[1]) / len];
    const inward: Pt = [-dir[1], dir[0]];
    const end = add(to, dir, ext);
    return { from, to, end, dir, inward, w, poly: [from, end, add(end, inward, w), add(from, inward, w)] as Pt[] };
  });
}

/**
 * Bunce's faceted petals: straight sides that widen to a shoulder at 55% and close to a point, each with a
 * thin vein down its middle.
 */
function angularPetals(pen: Pen, key: string, step: number, n: number, r0: number, r1: number, first: number): YantraShape[] {
  const half = 180 / n;
  const d = r1 - r0;
  const outline: string[] = [];
  const veins: string[] = [];
  for (let k = 0; k < n; k++) {
    const deg = first - k * (360 / n);
    const [cx, cy] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
    const at = (u: number, v: number): Pt => [u * cx + v * cy, u * cy - v * cx];
    // petals that start near the centre still get a full width, as on the plates
    const b = (r0 < 0.4 ? Math.max(r0, 0.75 * r1) : r0) * Math.sin(rad(half));
    // petals rising from the centre are broad kites with the shoulder further out, as on the plates
    const [sh, wide, v0] = r0 < 0.4 ? [0.64, 1.2, 0.4] : [0.55, 1.12, 0.12];
    outline.push(pen.polygon([polar(r0, deg - half), at(r0 + sh * d, wide * b), at(r1, 0), at(r0 + sh * d, -wide * b), polar(r0, deg + half)]));
    veins.push(pen.polygon([at(r0 + v0 * d, 0), at(r0 + ((v0 + 0.85) / 2) * d, 0.1 * b), at(r0 + 0.85 * d, 0), at(r0 + ((v0 + 0.85) / 2) * d, -0.1 * b)]));
  }
  return [
    { key, step, kind: "fill", tone: "lotus", d: outline.join(" ") },
    { key: `${key}-veins`, step, kind: "line", tone: "circle", d: veins.join(" ") },
  ];
}

function partShapes(pen: Pen, R: number, p: BuncePart, step: number, key: string): YantraShape[] {
  const line = (d: string, tone: "circle" | "triangle" | "bhupura" = "circle"): YantraShape => ({ key, step, kind: "line", tone, d });
  switch (p.k) {
    case "circle":
      return [line(pen.circle(p.r))];
    case "tri":
      return [line(pen.polygon(triangle(p.r, p.deg ?? (p.up ? 90 : -90), p.tall, 0, p.dy)), "triangle")];
    case "nested":
      return [line(Array.from({ length: p.n }, (_, k) => pen.regular(3, p.r0 - ((p.r0 - p.r1) * k) / Math.max(1, p.n - 1), p.deg ?? (p.up ? 90 : -90))).join(" "), "triangle")];
    case "poly":
      return [line(pen.polygon(p.pts), "triangle")];
    case "trigrid": {
      const top = polar(p.r, p.up ? 90 : -90);
      const [l, rgt] = [polar(p.r, p.up ? 210 : 150), polar(p.r, p.up ? 330 : 30)];
      const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const d = [pen.polygon([top, l, rgt])];
      for (let k = 1; k < p.rows; k++) {
        const t = k / p.rows;
        d.push(`M ${pen.pt(...lerp(top, l, t))} L ${pen.pt(...lerp(top, rgt, t))}`, `M ${pen.pt(...lerp(l, rgt, t))} L ${pen.pt(...lerp(l, top, t))}`, `M ${pen.pt(...lerp(rgt, l, t))} L ${pen.pt(...lerp(rgt, top, t))}`);
      }
      return [line(d.join(" "), "triangle")];
    }
    case "star":
      return [line(pen.polygon(Array.from({ length: 2 * p.n }, (_, k) => polar(k % 2 ? p.inner : p.r, 90 + (p.turn ?? 0) + (k * 180) / p.n))), "triangle")];
    case "shri": {
      const g = shriYantraGeometry();
      const d = Object.values(g.triangles).map((t) => pen.polygon([[-t.halfWidth * p.r, t.baseY * p.r], [t.halfWidth * p.r, t.baseY * p.r], [0, t.apexY * p.r]])).join(" ");
      return [line(d, "triangle"), { key: "bindu", step, kind: "line", tone: "bindu", d: pen.dot(g.bindu.x * p.r, g.bindu.y * p.r, 5) }];
    }
    case "linga": {
      const w = p.r * 0.35;
      return [line(`M ${pen.pt(-w, -p.r)} L ${pen.pt(-w, p.r * 0.2)} A ${w * R} ${w * R} 0 0 1 ${pen.pt(w, p.r * 0.2)} L ${pen.pt(w, -p.r)} Z M ${pen.pt(-p.r, -p.r)} L ${pen.pt(p.r, -p.r)}`)];
    }
    case "chart": {
      const c = 2 / 9;
      const shades: Record<string, string[]> = { "#": [], "=": [], "+": [] };
      p.cells.forEach((row, r) =>
        row.forEach((q, k) => {
          const [x0, x1, y0, y1] = [-1 + k * c, -1 + (k + 1) * c, 1 - r * c, 1 - (r + 1) * c];
          const mid: Pt = [(x0 + x1) / 2, (y0 + y1) / 2];
          if (q[0] === q[1] && q[1] === q[2] && q[2] === q[3]) {
            shades[q[0]!]?.push(pen.polygon([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]));
            return;
          }
          const tris: Pt[][] = [[[x0, y0], [x1, y0], mid], [[x1, y0], [x1, y1], mid], [[x1, y1], [x0, y1], mid], [[x0, y1], [x0, y0], mid]];
          [...q].forEach((ch, i) => shades[ch]?.push(pen.polygon(tris[i]!)));
        }),
      );
      const grid = Array.from({ length: 10 }, (_, k) => `M ${pen.pt(-1 + k * c, 1)} L ${pen.pt(-1 + k * c, -1)} M ${pen.pt(-1, 1 - k * c)} L ${pen.pt(1, 1 - k * c)}`).join(" ");
      // half-round tabs outside the edge pada
      const tab = (cx: number, cy: number, deg: number) => {
        const r = c / 2;
        const a = polar(r, deg + 90), b = polar(r, deg - 90);
        return `M ${pen.pt(cx + a[0], cy + a[1])} A ${r * R} ${r * R} 0 0 ${deg === 90 || deg === 0 ? 1 : 1} ${pen.pt(cx + b[0], cy + b[1])} Z`;
      };
      const tabs: Record<string, string[]> = { "#": [], o: [] };
      const at = (k: number) => -1 + (k + 0.5) * c;
      [...p.tabs.top].forEach((t, k) => tabs[t]?.push(tab(at(k), 1, 90)));
      [...p.tabs.bottom].forEach((t, k) => tabs[t]?.push(tab(at(k), -1, -90)));
      [...p.tabs.left].forEach((t, r) => tabs[t]?.push(tab(-1, -at(r), 180)));
      [...p.tabs.right].forEach((t, r) => tabs[t]?.push(tab(1, -at(r), 0)));
      return [
        { key: `${key}-mid`, step, kind: "fill", tone: "lotus", d: shades["="]!.join(" ") },
        { key: `${key}-light`, step, kind: "fill", tone: "lotus", d: shades["+"]!.join(" ") },
        { key: `${key}-dark`, step, kind: "line", tone: "bindu", d: [...shades["#"]!, ...tabs["#"]!].join(" ") },
        { key: `${key}-tabs`, step, kind: "line", tone: "circle", d: tabs.o!.join(" ") },
        { key: `bhupura-${key}`, step, kind: "line", tone: "bhupura", d: grid },
        line(`${pen.circle(1.5 * c)} ${pen.circle(0.5 * c)}`),
      ];
    }
    case "pada": {
      const n = p.rows.length;
      const c = 2 / n;
      const cell = (r: number, k: number) => pen.polygon([[-1 + k * c, 1 - r * c], [-1 + (k + 1) * c, 1 - r * c], [-1 + (k + 1) * c, 1 - (r + 1) * c], [-1 + k * c, 1 - (r + 1) * c]]);
      const of = (ch: string) => p.rows.flatMap((row, r) => [...row].map((x, k) => (x === ch ? cell(r, k) : ""))).filter(Boolean).join(" ");
      const lines = Array.from({ length: n + 1 }, (_, k) => `M ${pen.pt(-1 + k * c, 1)} L ${pen.pt(-1 + k * c, -1)} M ${pen.pt(-1, 1 - k * c)} L ${pen.pt(1, 1 - k * c)}`).join(" ");
      return [
        { key: `${key}-light`, step, kind: "fill", tone: "lotus", d: of("+") },
        { key: `${key}-dark`, step, kind: "line", tone: "bindu", d: of("#") },
        { key: `bhupura-${key}`, step, kind: "line", tone: "bhupura", d: lines },
      ];
    }
    case "mangala": {
      // the big triangle: apex (0, 1), base corners at -30° and 210°; height 1.5, cut in half at y = 0.25
      const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const A: Pt = [0, 1], L: Pt = polar(1, 210), Rt: Pt = polar(1, 330);
      const d: string[] = [pen.polygon([A, L, Rt])];
      const cells: { pts: Pt[]; band: number }[] = [];
      let bandNo = 0;
      // a band between two levels (0 = apex, 1 = base) cut into `n` up-triangles and the down-triangles between
      const band = (t0: number, t1: number, n: number) => {
        const [l0, r0] = [lerp(A, L, t0), lerp(A, Rt, t0)];
        const [l1, r1] = [lerp(A, L, t1), lerp(A, Rt, t1)];
        d.push(`M ${pen.pt(...l1)} L ${pen.pt(...r1)}`);
        const top = (k: number): Pt => lerp(l0, r0, n === 1 ? 0.5 : k / (n - 1));
        const bot = (k: number): Pt => lerp(l1, r1, k / n);
        for (let k = 0; k < n; k++) {
          cells.push({ pts: [top(k), bot(k), bot(k + 1)], band: bandNo });
          if (k < n - 1) cells.push({ pts: [top(k), top(k + 1), bot(k + 1)], band: bandNo });
          if (k > 0) d.push(`M ${pen.pt(...top(k))} L ${pen.pt(...bot(k))}`);
          if (k < n - 1) d.push(`M ${pen.pt(...top(k))} L ${pen.pt(...bot(k + 1))}`);
        }
        bandNo++;
      };
      band(0, 1 / 6, 1); band(1 / 6, 2 / 6, 2); band(2 / 6, 3 / 6, 3); band(3 / 6, 4.5 / 6, 3); band(4.5 / 6, 1, 4);
      // read from the top band down, left to right within a band
      const ordered = cells
        .map(({ pts, band: bn }) => ({ bn, x: (pts[0]![0] + pts[1]![0] + pts[2]![0]) / 3, y: (pts[0]![1] + pts[1]![1] + pts[2]![1]) / 3 }))
        .sort((a, b) => a.bn - b.bn || a.x - b.x);
      return [
        line(d.join(" "), "triangle"),
        ...ordered.map((o, i) => {
          const name = p.names[i] ?? "";
          const big = o.y < 0.25;
          const parts = name.split("|");
          const size = Math.round(R * (big ? 0.06 : 0.042));
          return parts.map((t, j) => pen.label(`${key}-${i}-${j}`, step, o.x, o.y - 0.02 + ((parts.length - 1) / 2 - j) * size / R * 1.2, t, size, "bija"));
        }).flat(),
      ];
    }
    case "panchakshara": {
      const rows = [["न", "शि", "य", "मः", "वा"], ["य", "मः", "वा", "न", "शि"], ["वा", "न", "शि", "य", "मः"], ["शि", "य", "मः", "वा", "न"], ["मः", "वा", "न", "शि", "य"]];
      const h = 0.95;
      const cell = (2 * h) / 5;
      const ext = 0.12;
      const lines: string[] = [];
      const forks: string[] = [];
      for (let k = 0; k <= 5; k++) {
        const c = -h + k * cell;
        lines.push(`M ${pen.pt(c, h + ext)} L ${pen.pt(c, -h - ext)} M ${pen.pt(-h - ext, c)} L ${pen.pt(h + ext, c)}`);
        // a trident on the top and right ends (as printed), a plain stop at the bottom and left
        const fork = (x: number, y: number, ux: number, uy: number) => {
          const [px, py] = [-uy, ux];
          const w = 0.07;
          const l = 0.11;
          return `M ${pen.pt(x - px * w + ux * l, y - py * w + uy * l)} Q ${pen.pt(x - px * w, y - py * w)} ${pen.pt(x, y)} Q ${pen.pt(x + px * w, y + py * w)} ${pen.pt(x + px * w + ux * l, y + py * w + uy * l)} M ${pen.pt(x, y)} L ${pen.pt(x + ux * (l + 0.03), y + uy * (l + 0.03))}`;
        };
        forks.push(fork(c, h + ext, 0, 1), fork(h + ext, c, 1, 0), fork(-h - ext, c, -1, 0), `M ${pen.pt(c - 0.04, -h - ext)} L ${pen.pt(c + 0.04, -h - ext)}`);
      }
      return [
        { key: "bhupura-grid", step, kind: "line", tone: "bhupura", d: lines.join(" ") },
        line(forks.join(" "), "triangle"),
        ...rows.flatMap((row, r) => row.map((t, c) => pen.label(`${key}-${r}-${c}`, step, -h + (c + 0.5) * cell, h - (r + 0.5) * cell - 0.04, t, Math.round(cell * R * 0.5), "bija"))),
      ];
    }
    case "shatkona":
      return [line(`${pen.polygon(triangle(p.r, 90 + (p.turn ?? 0), p.tall, p.dx, p.dy))} ${pen.polygon(triangle(p.r, -90 + (p.turn ?? 0), p.tall, p.dx, p.dy))}`, "triangle")];
    case "pentagram":
      return [line(pen.polygon([0, 2, 4, 1, 3].map((k) => polar(p.r, 90 + k * 72))), "triangle")];
    case "pentagon":
      return [line(pen.regular(5, p.r, -90), "triangle")];
    case "petals":
      // Bunce draws faceted petals with a vein down each
      return angularPetals(pen, key, step, p.n, p.r0, p.r1, 90 + (p.turn ?? 0)).filter((sh) => !(p.plain && sh.key.endsWith("-veins")));
    case "flower": {
      const dots = [[0, 0], ...Array.from({ length: 8 }, (_, k) => polar(p.r0 * 0.6, k * 45))].map(([x, y]) => pen.dot(x!, y!, 3.5)).join(" ");
      const rays = Array.from({ length: 32 }, (_, k) => `M ${pen.pt(...polar(p.r0 * 1.05, k * 11.25 + 5.6))} L ${pen.pt(...polar(p.r1 * (k % 2 ? 0.55 : 0.75), k * 11.25 + 5.6))}`).join(" ");
      return [
        { key: `${key}-petals`, step, kind: "fill", tone: "lotus", d: pen.lotus(8, p.r0, p.r1) },
        { key: `${key}-rays`, step, kind: "line", tone: "circle", d: rays },
        line(pen.circle(p.r0)),
        { key: `${key}-pollen`, step, kind: "line", tone: "bindu", d: dots },
      ];
    }
    case "rays":
      return [line(Array.from({ length: 48 }, (_, k) => `M ${pen.pt(...polar(p.r0, k * 7.5))} L ${pen.pt(...polar(k % 2 ? p.r0 + (p.r1 - p.r0) * 0.6 : p.r1, k * 7.5))}`).join(" "))];
    case "ring":
      return [line(`${pen.circle(p.r0)} ${pen.circle(p.r1)} ${Array.from({ length: p.n }, (_, k) => `M ${pen.pt(...polar(p.r0, 90 + (k + 0.5) * (360 / p.n)))} L ${pen.pt(...polar(p.r1, 90 + (k + 0.5) * (360 / p.n)))}`).join(" ")}`)];
    case "square":
      return [{ ...line(p.diamond ? pen.regular(4, p.r, 90) : pen.polygon([[-p.r, p.r], [p.r, p.r], [p.r, -p.r], [-p.r, -p.r]]), "bhupura"), key: `bhupura-${key}` }];
    case "bindu":
      return [{ key: "bindu", step, kind: "line", tone: "bindu", d: pen.dot(0, 0, 6) }];
    case "labels":
      return p.items.map((it, i) =>
        it.radial ? pen.radial(`${key}-${i}`, step, it.r, it.deg, it.t, it.size, "bija") : pen.label(`${key}-${i}`, step, it.r * Math.cos(rad(it.deg)), it.r * Math.sin(rad(it.deg)) - 0.03, it.t, it.size, "bija"),
      );
    case "cut-square": {
      const [s0, c] = [p.side, p.cut];
      return [line(pen.polygon([[-s0, s0], [s0, s0], [s0, -s0], [-s0, -s0]]), "bhupura"), line([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, y]) => `M ${pen.pt(x! * (s0 - c), y! * s0)} L ${pen.pt(x! * s0, y! * (s0 - c))}`).join(" "), "bhupura")].map((sh, i) => ({ ...sh, key: `bhupura-${i}` }));
    }
    case "text":
      return p.lines.map((t, i) => pen.label(`${key}-${i}`, step, 0, ((p.lines.length - 1) / 2 - i) * 0.2 - 0.04, t, p.size, "bija"));
    case "buds": {
      // a bud on each corner of the downward triangle (corners at -90°, 30°, 150°), or on n petal tips, opening outward
      const n = p.n ?? 0;
      const at = n ? Array.from({ length: n }, (_, k) => 90 + (p.turn ?? 0) - (k * 360) / n) : [-90, 30, 150];
      const size = p.n ? 0.1 : 0.16;
      return [{ key, step, kind: "fill", tone: "lotus", d: at.map((deg) => yantraPen(R, ...polar(p.r, deg)).lotus(3, 0.02, size, deg)).join(" ") }];
    }
    case "bands":
      return bands(p.r).map((band, i) => ({ key: `${key}-${i}`, step, kind: "line" as const, tone: "triangle" as const, d: pen.polygon(band.poly) }));
    case "band-numbers": {
      const bs = bands(p.r);
      const label = (k: string, at: Pt, n: number) => pen.label(`${key}-${k}`, step, at[0], at[1] - 0.04, devNum(n), 64, "bija");
      return bs.flatMap((band, i) => {
        const mid = (u: Pt, v: Pt): Pt => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
        const tipAt = add(mid(band.to, band.end), band.inward, band.w / 2);
        const corner = add(add(band.to, band.inward, band.w / 2), band.dir, -band.w * 0.55);
        const side = add(mid(band.from, band.to), band.inward, band.w / 2);
        // band i ends past corner i (top, lower left, lower right); side i is the side it lies on
        return [label(`tip-${i}`, tipAt, AMBA_NUMBERS.tips[i]!), label(`corner-${i}`, corner, AMBA_NUMBERS.crossings[i]!), label(`side-${i}`, side, AMBA_NUMBERS.sides[(i + 2) % 3]!)];
      });
    }
    case "bhupura": {
      const g = { ...dims(p.side, p.lines), ...(p.head ? { head: p.head } : {}), ...(p.neck ? { neck: p.neck } : {}) };
      return Array.from({ length: p.lines }, (_, i) => ({ key: `bhupura-${i}`, step, kind: "line" as const, tone: "bhupura" as const, d: pen.bhupuraLine(g, i) }));
    }
    case "stepped":
      return Array.from({ length: p.lines }, (_, i) => ({ key: `bhupura-${i}`, step, kind: "line" as const, tone: "bhupura" as const, d: steppedPath(pen, p.side + i * 0.06, p.side * 0.45 + i * 0.06, 0.14) }));
    case "grid": {
      const n = p.rows.length;
      const h = p.at ? 1 : GRID_HALF;
      const [cx, cy] = p.at ?? [0, 0];
      const cell = (2 * h) / n;
      const q = (x: number, y: number) => pen.pt(cx + x, cy + y);
      const d = [
        `M ${q(-h, h)} L ${q(h, h)} L ${q(h, -h)} L ${q(-h, -h)} Z`,
        ...Array.from({ length: n - 1 }, (_, k) => `M ${q(-h + (k + 1) * cell, h)} L ${q(-h + (k + 1) * cell, -h)} M ${q(-h, h - (k + 1) * cell)} L ${q(h, h - (k + 1) * cell)}`),
      ].join(" ");
      return [
        { key: `bhupura-${key}`, step, kind: "line", tone: "bhupura", d },
        ...(p.title ? [pen.label(`${key}-title`, step, cx, cy + h + 0.32, p.title.ne, Math.round(cell * R * 0.32), "text")] : []),
        ...p.rows.flatMap((row, r) => row.map((v, c) => pen.label(`${key}-${r}-${c}`, step, cx - h + (c + 0.5) * cell, cy + h - (r + 0.5) * cell - 0.05, typeof v === "number" ? devNum(v) : v, Math.round(cell * R * 0.42), "bija"))),
      ];
    }
  }
}

/** How far out a part reaches, in R (99 for the bhupura: the whole yantra shows). */
function partReach(p: BuncePart): number {
  switch (p.k) {
    case "petals": case "flower": case "rays": return p.r1;
    case "nested": return p.r0;
    case "poly": return Math.max(...p.pts.map(([x, y]) => Math.hypot(x, y)));
    case "trigrid": case "star": case "shri": case "linga": return p.r;
    case "panchakshara": return 99;
    case "mangala": return 1.02;
    case "pada": return 99;
    case "chart": return 99;
    case "ring": return p.r1;
    case "bands": case "band-numbers": return p.r * 1.25;
    case "bhupura": case "stepped": case "grid": return 99;
    case "bindu": case "text": return 0;
    case "labels": return Math.max(0, ...p.items.map((it) => it.r + 0.12));
    case "cut-square": return 99;
    case "buds": return p.r * 1.15;
    default: return p.r;
  }
}

/** How far the finished drawing reaches, in R. */
function extent(p: BuncePart): number {
  switch (p.k) {
    case "bhupura": return p.side * 1.31 + (p.lines - 1) * 0.045 + 0.02;
    case "stepped": return p.side + 0.14 + (p.lines - 1) * 0.06;
    case "buds": return p.r + (p.n ? 0.12 : 0.2);
    case "cut-square": return p.side;
    case "grid": return p.at ? Math.max(Math.abs(p.at[0]) + 1, Math.abs(p.at[1]) + 1.55) : GRID_HALF;
    case "panchakshara": return 1.25;
    case "pada": return 1.02;
    case "chart": return 1.13;
    case "poly": return partReach(p);
    default: return partReach(p);
  }
}
/** A yantra recipe: the parts, and whether the construction axes are drawn. */
type YantraRecipe = { axes?: boolean; steps: BuncePart[][] };

/** View units per R, so the whole yantra fills the 1000-unit view with a small margin. */
const unit = (y: YantraRecipe) => Math.floor(470 / Math.max(...y.steps.flat().map(extent)));

const AXIS_REACH = 1.2;
function shapes(y: YantraRecipe): YantraShape[] {
  const R = unit(y);
  const pen = yantraPen(R);
  const first = y.axes === false ? 1 : 2;
  const axes: YantraShape[] = y.axes === false ? [] : [
    { key: "axis-v", step: 1, kind: "guide", d: `M ${pen.pt(0, AXIS_REACH)} L ${pen.pt(0, -AXIS_REACH)}` },
    { key: "axis-h", step: 1, kind: "guide", d: `M ${pen.pt(-AXIS_REACH, 0)} L ${pen.pt(AXIS_REACH, 0)}` },
    { key: "centre", step: 1, kind: "guide", d: pen.dot(0, 0, 4) },
  ];
  const drawn = y.steps.flatMap((parts, i) => parts.flatMap((p, j) => partShapes(pen, R, p, first + i, `${p.k}-${i}-${j}`).map((sh) => ({ sh, reach: partReach(p) }))));
  // filled petals go underneath, the widest ring first, so an inner ring is never painted over by an outer one
  const fills = drawn.filter((d) => d.sh.kind === "fill").sort((a, b) => b.reach - a.reach);
  return [...axes, ...fills.map((d) => d.sh), ...drawn.filter((d) => d.sh.kind !== "fill").map((d) => d.sh)];
}

const cache = new Map<string, YantraShape[]>();

/** The frame of one of Bunce's yantras at a step, or "final"; null for an id that is not one of them. */
export function bunceYantraFrame(id: string, stage: number | "final"): YantraFrame | null {
  const y = BUNCE_YANTRAS.find((x) => x.id === id);
  if (!y) return null;
  const all = cache.get(id) ?? cache.set(id, shapes(y)).get(id)!;
  const reachAt = [...(y.axes === false ? [] : [AXIS_REACH]), ...y.steps.map((parts) => Math.max(0, ...parts.map(partReach)))];
  const reach = stage === "final" ? 99 : Math.max(0.6, ...reachAt.slice(0, stage)) * (reachAt[Math.min(stage, reachAt.length) - 1] === 99 ? 1 : 1.12);
  const steps = reachAt.length;
  return yantraFrame(all, stage, { steps, guidesUntil: y.axes === false ? 0 : steps - 1, viewBox: yantraViewBox(unit(y), reach >= 99 ? 99 : reach) });
}

export const BUNCE_YANTRA_IDS = BUNCE_YANTRAS.map((y) => y.id);

const squareCache = new Map<string, YantraFrame>();

/**
 * One 3×3 ank yantra, drawn with the same pen, paper and Devanagari numerals as the yantra pages.
 * `rows` is top to bottom. Cached: the nine graha squares are drawn again on every shanti view.
 */
export function numberSquareFrame(rows: (number | string)[][]): YantraFrame {
  const key = rows.map((row) => row.join(",")).join(";");
  const hit = squareCache.get(key);
  if (hit) return hit;
  const y: YantraRecipe = { axes: false, steps: [[{ k: "grid", rows }]] };
  const frame = yantraFrame(shapes(y), "final", { steps: 1, guidesUntil: 0, viewBox: yantraViewBox(unit(y), 99) });
  squareCache.set(key, frame);
  return frame;
}
