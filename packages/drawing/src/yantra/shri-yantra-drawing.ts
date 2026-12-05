/**
 * The Shri Yantra as paths tagged by construction step. Triangle geometry comes solved from
 * @vedic-patro/domain/yantra/shri-yantra; the lotus rings, trivritta and bhupura use the fixed
 * proportions below (multiples of the triangle circle's radius R).
 */
import { shriYantraGeometry, type ShriTriangleId } from "@vedic-patro/domain/yantra/shri-yantra";
import { yantraFrame, yantraPen, yantraViewBox, type YantraFrame, type YantraShape } from "./yantra-frame";

/** Radius of the circle that holds the triangles, in view units. */
const R = 192;
const pen = yantraPen(R);

/** Ring radii and bhupura sizes, in units of R. */
export const SHRI_PROPORTIONS = {
  ashtadala: { inner: 1, outer: 1.32 },
  shodashadala: { inner: 1.32, outer: 1.62 },
  trivritta: [1.7, 1.76, 1.82],
  bhupura: { side: 1.92, gap: 0.07, neck: 0.14, head: 0.38, neckLength: 0.34, headDepth: 0.12 },
} as const;

export type ShriStepId = "circle" | "marks" | ShriTriangleId | "bindu" | "ashtadala" | "shodashadala" | "trivritta" | "bhupura";

/** Construction order: the page's steps, one per entry. */
export const SHRI_STEPS: ShriStepId[] = [
  "circle", "marks", "D1", "U1", "D2", "U2", "U3", "D3", "U4", "D4", "D5", "bindu", "ashtadala", "shodashadala", "trivritta", "bhupura",
];
const stepOf = (id: ShriStepId) => SHRI_STEPS.indexOf(id) + 1;

let cached: YantraShape[] | null = null;

export function shriYantraShapes(): YantraShape[] {
  if (cached) return cached;
  const g = shriYantraGeometry();
  const { pt, circle, dot, lotus, bhupuraLine } = pen;
  const shapes: YantraShape[] = [];

  // 1. Circle, vertical diameter, centre.
  shapes.push({ key: "circle", step: 1, d: circle(1), kind: "line", tone: "circle" });
  shapes.push({ key: "diameter", step: 1, d: `M ${pt(0, 1)} L ${pt(0, -1)}`, kind: "guide" });
  shapes.push({ key: "centre", step: 1, d: dot(0, 0, 4), kind: "guide" });

  // 2. 48 parts on the diameter; level lines at the nine bases.
  const ticks: string[] = [];
  for (let k = 1; k < 48; k++) {
    const y = 1 - k / 24;
    const half = k % 6 === 0 ? 0.035 : 0.018;
    ticks.push(`M ${pt(-half, y)} L ${pt(half, y)}`);
  }
  shapes.push({ key: "ticks", step: 2, d: ticks.join(" "), kind: "guide" });
  for (const t of Object.values(g.triangles)) {
    const x = Math.sqrt(1 - t.baseY * t.baseY);
    shapes.push({ key: `level-${t.id}`, step: 2, d: `M ${pt(-x, t.baseY)} L ${pt(x, t.baseY)}`, kind: "guide" });
  }

  // 3–11. The nine triangles, then the marma points each one closes.
  for (const t of Object.values(g.triangles)) {
    shapes.push({
      key: `tri-${t.id}`,
      step: stepOf(t.id),
      d: `M ${pt(-t.halfWidth, t.baseY)} L ${pt(t.halfWidth, t.baseY)} L ${pt(0, t.apexY)} Z`,
      kind: "line",
      tone: "triangle",
    });
  }
  const marmaStep = (lines: string[]) => Math.max(...lines.map((l) => stepOf(l.slice(0, 2) as ShriTriangleId)));
  g.marmas.forEach((m, i) => {
    shapes.push({ key: `marma-${i}`, step: marmaStep(m.lines), d: `${dot(m.at.x, m.at.y, 6)} ${dot(-m.at.x, m.at.y, 6)}`, kind: "marma" });
  });

  // 12. Innermost triangle and bindu.
  const [a, b, c] = g.trikona;
  shapes.push({ key: "trikona", step: stepOf("bindu"), d: `M ${pt(a.x, a.y)} L ${pt(b.x, b.y)} L ${pt(c.x, c.y)} Z`, kind: "fill", tone: "trikona" });
  shapes.push({ key: "bindu", step: stepOf("bindu"), d: dot(g.bindu.x, g.bindu.y, 5), kind: "fill", tone: "bindu" });

  // 13–14. Lotus rings, the top petal pointing up.
  const P = SHRI_PROPORTIONS;
  shapes.push({ key: "ashtadala", step: stepOf("ashtadala"), d: lotus(8, P.ashtadala.inner, P.ashtadala.outer), kind: "fill", tone: "lotus" });
  shapes.push({ key: "ashtadala-circle", step: stepOf("ashtadala"), d: circle(P.ashtadala.outer), kind: "line", tone: "circle" });
  shapes.push({ key: "shodashadala", step: stepOf("shodashadala"), d: lotus(16, P.shodashadala.inner, P.shodashadala.outer), kind: "fill", tone: "lotus" });
  shapes.push({ key: "shodashadala-circle", step: stepOf("shodashadala"), d: circle(P.shodashadala.outer), kind: "line", tone: "circle" });

  // 15. Trivritta. 16. Bhupura: three square lines with four gates.
  shapes.push({ key: "trivritta", step: stepOf("trivritta"), d: P.trivritta.map(circle).join(" "), kind: "line", tone: "circle" });
  [0, 1, 2].forEach((i) => shapes.push({ key: `bhupura-${i}`, step: stepOf("bhupura"), d: bhupuraLine(P.bhupura, i), kind: "line", tone: "bhupura" }));

  cached = shapes;
  return cached;
}

/** The square the stage is shown in: the triangle circle while it is built, then each ring as it is added. */
function viewBoxAt(stage: number | "final"): string {
  const P = SHRI_PROPORTIONS;
  const reach =
    stage === "final" || stage >= stepOf("bhupura") ? 99
    : stage >= stepOf("trivritta") ? P.trivritta[2]! + 0.08
    : stage >= stepOf("shodashadala") ? P.shodashadala.outer + 0.08
    : stage >= stepOf("ashtadala") ? P.ashtadala.outer + 0.08
    : 1.08;
  return yantraViewBox(R, reach);
}

export function shriYantraFrame(stage: number | "final"): YantraFrame {
  return yantraFrame(shriYantraShapes(), stage, { steps: SHRI_STEPS.length, guidesUntil: stepOf("bindu") - 1, viewBox: viewBoxAt(stage) });
}
