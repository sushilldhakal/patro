/**
 * श्रीचक्र — the nine interlocking triangles solved exactly.
 *
 * Unit circle, centre (0, 0), y up. Every triangle is symmetric about the vertical diameter, so it is
 * fixed by its base height, its apex height and its base half-width. The traditional method divides
 * the vertical diameter into 48 parts and draws the nine bases at marks 6, 12, 17, 20, 23, 27, 30,
 * 36 and 42 (from the top). Drawn that way the twelve "marma" points — where three lines must meet in
 * one point — come out slightly apart. Twelve conditions on nine lines leave four free parameters
 * (Huet, Kulaichev); here all nine lines are moved by the least amount (minimum-norm Newton steps) that
 * makes every triple point meet exactly. Each ends within a third of a part of its traditional mark.
 *
 * Construction (each side is the line through its apex and one point already drawn):
 *   D1 base on the circle at mark 17, apex at the bottom of the circle.
 *   U1 base on the circle at mark 30, apex at the top.
 *   D2 apex at mark 42, through D1-base ∩ U1-side.      U2 apex at mark 6,  through D1-side ∩ U1-base.
 *   U3 apex at mark 17, through D2-side ∩ U1-base.      D3 apex at mark 27, through D2-base ∩ U1-side.
 *   U4 apex at mark 12, base (mark 27) ends on D2-side. D4 apex at mark 36, base (mark 20) ends on U2-side.
 *   D5 apex at mark 30, base (mark 23) ends on U4-side.
 * Those seven choices use seven of the twelve marmas; the other five are the checks the solver closes:
 *   D1-side ∩ U3-side on U2-base, D3-side ∩ U2-side on D1-base, D3-side ∩ U4-side on D4-base,
 *   D3-side ∩ U3-side on D5-base,  D4-side ∩ U3-side on U4-base.
 */

export type ShriTriangleId = "D1" | "D2" | "D3" | "D4" | "D5" | "U1" | "U2" | "U3" | "U4";
type LevelId = `${ShriTriangleId}b`;

export type Point = { x: number; y: number };
/** A slanted side as x = m·y + c (right half; the left side is its mirror). */
type Side = { m: number; c: number };

export type ShriTriangle = {
  id: ShriTriangleId;
  /** Shiva (apex up) or Shakti (apex down). */
  up: boolean;
  baseY: number;
  apexY: number;
  halfWidth: number;
  /** Traditional 48-part mark of the base, counted from the top of the diameter. */
  mark: number;
  /** The base after solving, in the same 48 parts. */
  exactMark: number;
};

export type Marma = { lines: [string, string, string]; at: Point; /** largest gap between the three pairwise crossings */ error: number };

export type ShriYantraGeometry = {
  triangles: Record<ShriTriangleId, ShriTriangle>;
  marmas: Marma[];
  /** The innermost (downward) triangle: its two top corners and its apex. */
  trikona: [Point, Point, Point];
  /** Centroid of the trikona. */
  bindu: Point;
};

/** Traditional marks out of 48 from the top. */
export const SHRI_MARKS: Record<LevelId, number> = { D3b: 6, D2b: 12, D1b: 17, D4b: 20, D5b: 23, U4b: 27, U1b: 30, U2b: 36, U3b: 42 };
const LEVELS = Object.keys(SHRI_MARKS) as LevelId[];

const markToY = (mark: number) => 1 - mark / 24;
const yToMark = (y: number) => (1 - y) * 24;

const through = (p: Point, q: Point): Side => {
  const m = (q.x - p.x) / (q.y - p.y);
  return { m, c: p.x - m * p.y };
};
const xAt = (s: Side, y: number) => s.m * y + s.c;
const crossY = (a: Side, b: Side) => (b.c - a.c) / (a.m - b.m);

function sides(L: Record<LevelId, number>) {
  const onCircle = (y: number) => Math.sqrt(1 - y * y);
  const D1 = through({ x: onCircle(L.D1b), y: L.D1b }, { x: 0, y: -1 });
  const U1 = through({ x: onCircle(L.U1b), y: L.U1b }, { x: 0, y: 1 });
  const D2 = through({ x: xAt(U1, L.D1b), y: L.D1b }, { x: 0, y: L.U3b });
  const U2 = through({ x: xAt(D1, L.U1b), y: L.U1b }, { x: 0, y: L.D3b });
  const U3 = through({ x: xAt(D2, L.U1b), y: L.U1b }, { x: 0, y: L.D1b });
  const D3 = through({ x: xAt(U1, L.D2b), y: L.D2b }, { x: 0, y: L.U4b });
  const U4 = through({ x: xAt(D2, L.U4b), y: L.U4b }, { x: 0, y: L.D2b });
  const D4 = through({ x: xAt(U2, L.D4b), y: L.D4b }, { x: 0, y: L.U2b });
  const D5 = through({ x: xAt(U4, L.D5b), y: L.D5b }, { x: 0, y: L.U1b });
  return { D1, D2, D3, D4, D5, U1, U2, U3, U4 };
}

/** The five checks: horizontal gaps that must be zero. */
function residuals(L: Record<LevelId, number>): number[] {
  const s = sides(L);
  return [
    xAt(s.D1, L.U2b) - xAt(s.U3, L.U2b),
    xAt(s.D3, L.D1b) - xAt(s.U2, L.D1b),
    xAt(s.D3, L.D4b) - xAt(s.U4, L.D4b),
    xAt(s.D3, L.D5b) - xAt(s.U3, L.D5b),
    xAt(s.D4, L.U4b) - xAt(s.U3, L.U4b),
  ];
}

/** Gaussian elimination with partial pivoting (the 5×5 system of each Newton step). */
function solveLinear(a: number[][], b: number[]): number[] {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]!]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r]![c]!) > Math.abs(m[p]![c]!)) p = r;
    [m[c], m[p]] = [m[p]!, m[c]!];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r]![c]! / m[c]![c]!;
      for (let k = c; k <= n; k++) m[r]![k]! -= f * m[c]![k]!;
    }
  }
  return m.map((row, i) => row[n]! / row[i]!);
}

function solveLevels(): Record<LevelId, number> {
  const L = Object.fromEntries(Object.entries(SHRI_MARKS).map(([k, mark]) => [k, markToY(mark)])) as Record<LevelId, number>;
  for (let iter = 0; iter < 50; iter++) {
    const r = residuals(L);
    if (Math.max(...r.map(Math.abs)) < 1e-15) break;
    // Minimum-norm step: ΔL = −Jᵀ(JJᵀ)⁻¹r moves the nine lines as little as possible.
    const h = 1e-8;
    const jac = r.map(() => [] as number[]);
    for (const [j, id] of LEVELS.entries()) {
      const r2 = residuals({ ...L, [id]: L[id] + h });
      r2.forEach((v, i) => (jac[i]![j] = (v - r[i]!) / h));
    }
    const jjt = jac.map((a) => jac.map((b) => a.reduce((sum, v, k) => sum + v * b[k]!, 0)));
    const lambda = solveLinear(jjt, r);
    LEVELS.forEach((id, j) => (L[id] -= jac.reduce((sum, row, i) => sum + row[j]! * lambda[i]!, 0)));
  }
  return L;
}

const APEX: Record<ShriTriangleId, LevelId | "top" | "bottom"> = {
  D1: "bottom", U1: "top", D2: "U3b", U2: "D3b", U3: "D1b", D3: "U4b", U4: "D2b", D4: "U2b", D5: "U1b",
};

/** Pairwise crossings of three lines given as x = m·y + c (a horizontal base is { y }). */
type AnyLine = { side: Side } | { y: number };
function meet(name: [string, string, string], lines: [AnyLine, AnyLine, AnyLine]): Marma {
  const pts: Point[] = [];
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]] as const) {
    const a = lines[i]!;
    const b = lines[j]!;
    if ("y" in a && "y" in b) continue;
    if ("y" in a) pts.push({ x: xAt((b as { side: Side }).side, a.y), y: a.y });
    else if ("y" in b) pts.push({ x: xAt(a.side, b.y), y: b.y });
    else {
      const y = crossY(a.side, b.side);
      pts.push({ x: xAt(a.side, y), y });
    }
  }
  const at = pts[0]!;
  const error = Math.max(...pts.map((p) => Math.hypot(p.x - at.x, p.y - at.y)));
  return { lines: name, at, error };
}

let cached: ShriYantraGeometry | null = null;

export function shriYantraGeometry(): ShriYantraGeometry {
  if (cached) return cached;
  const L = solveLevels();
  const s = sides(L);
  const ids: ShriTriangleId[] = ["D1", "U1", "D2", "U2", "U3", "D3", "U4", "D4", "D5"];
  const triangles = Object.fromEntries(
    ids.map((id) => {
      const level = `${id}b` as LevelId;
      const apex = APEX[id];
      const apexY = apex === "top" ? 1 : apex === "bottom" ? -1 : L[apex];
      return [
        id,
        {
          id,
          up: id.startsWith("U"),
          baseY: L[level],
          apexY,
          halfWidth: xAt(s[id], L[level]),
          mark: SHRI_MARKS[level],
          exactMark: yToMark(L[level]),
        },
      ];
    }),
  ) as Record<ShriTriangleId, ShriTriangle>;

  const sd = (id: ShriTriangleId): AnyLine => ({ side: s[id] });
  const bs = (id: ShriTriangleId): AnyLine => ({ y: L[`${id}b`] });
  const marmas = [
    meet(["D1-base", "U1-side", "D2-side"], [bs("D1"), sd("U1"), sd("D2")]),
    meet(["D1-side", "U1-base", "U2-side"], [sd("D1"), bs("U1"), sd("U2")]),
    meet(["D2-side", "U1-base", "U3-side"], [sd("D2"), bs("U1"), sd("U3")]),
    meet(["D2-base", "U1-side", "D3-side"], [bs("D2"), sd("U1"), sd("D3")]),
    meet(["U4-base", "U4-side", "D2-side"], [bs("U4"), sd("U4"), sd("D2")]),
    meet(["D4-base", "D4-side", "U2-side"], [bs("D4"), sd("D4"), sd("U2")]),
    meet(["D5-base", "D5-side", "U4-side"], [bs("D5"), sd("D5"), sd("U4")]),
    meet(["D1-side", "U2-base", "U3-side"], [sd("D1"), bs("U2"), sd("U3")]),
    meet(["D1-base", "D3-side", "U2-side"], [bs("D1"), sd("D3"), sd("U2")]),
    meet(["D4-base", "D3-side", "U4-side"], [bs("D4"), sd("D3"), sd("U4")]),
    meet(["D5-base", "D3-side", "U3-side"], [bs("D5"), sd("D3"), sd("U3")]),
    meet(["U4-base", "D4-side", "U3-side"], [bs("U4"), sd("D4"), sd("U3")]),
  ];

  // Innermost triangle: D5's base between the two D3 sides, apex where D3 meets the axis (on U4's base).
  const topX = xAt(s.D3, L.D5b);
  const trikona: [Point, Point, Point] = [
    { x: -topX, y: L.D5b },
    { x: topX, y: L.D5b },
    { x: 0, y: L.U4b },
  ];
  const bindu = { x: 0, y: (2 * L.D5b + L.U4b) / 3 };
  cached = { triangles, marmas, trikona, bindu };
  return cached;
}
