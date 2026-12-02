/**
 * The Shri Lakshmi yantra as paths and labels tagged by construction step.
 * Words come from @vedic-patro/domain/yantra/lakshmi-yantras; sizes are in units of R.
 */
import {
  SHRI_LAKSHMI_CENTRE,
  SHRI_LAKSHMI_PETALS,
  SHRI_LAKSHMI_POINTS,
  SHRI_LAKSHMI_STEPS,
} from "@vedic-patro/domain/yantra/lakshmi-yantras";
import { yantraFrame, yantraPen, yantraViewBox, type BhupuraDims, type YantraFrame, type YantraShape } from "./yantra-frame";

const axes = (pen: ReturnType<typeof yantraPen>, reach: number): YantraShape[] => [
  { key: "axis-v", step: 1, kind: "guide", d: `M ${pen.pt(0, reach)} L ${pen.pt(0, -reach)}` },
  { key: "axis-h", step: 1, kind: "guide", d: `M ${pen.pt(-reach, 0)} L ${pen.pt(reach, 0)}` },
  { key: "centre", step: 1, kind: "guide", d: pen.dot(0, 0, 4) },
];

// ── Shri Lakshmi (as the printed yantra the owner gave) ──────────────────────────

const LR = 240;
const L = {
  petals: 1.42,
  bhupura: { side: 1.4, gap: 0.05, neck: 0.16, head: 0.44, neckLength: 0.37, headDepth: 0.12 } satisfies BhupuraDims,
};

function shriLakshmiShapes(): YantraShape[] {
  const pen = yantraPen(LR);
  const s: YantraShape[] = [...axes(pen, 1.5)];
  s.push({ key: "circle", step: 2, kind: "line", tone: "circle", d: pen.circle(1) });
  s.push({ key: "shatkona", step: 3, kind: "line", tone: "triangle", d: `${pen.regular(3, 1, 90)} ${pen.regular(3, 1, -90)}` });
  SHRI_LAKSHMI_CENTRE.forEach((line, i) => s.push(pen.label(`centre-${i}`, 4, 0, 0.19 - i * 0.19, line, 32, "bija")));
  for (const p of SHRI_LAKSHMI_POINTS) s.push(pen.radial(`point-${p.deg}`, 5, 0.66, p.deg, p.text, 30, "bija"));
  s.push({ key: "petals", step: 6, kind: "fill", tone: "lotus", d: pen.lotus(8, 1, L.petals) });
  SHRI_LAKSHMI_PETALS.forEach((n, i) => s.push(pen.radial(`petal-${i}`, 6, 1.2, 90 - i * 45, n, 30, "bija")));
  [0, 1, 2].forEach((i) => s.push({ key: `bhupura-${i}`, step: 7, kind: "line", tone: "bhupura", d: pen.bhupuraLine(L.bhupura, i) }));
  [135, 45, -45, -135].forEach((deg) => s.push(pen.radial(`corner-${deg}`, 8, 1.62, deg, "श्री", 30, "bija")));
  return s;
}

// ── Frames ────────────────────────────────────────────────────────────────────

const cache = new Map<string, YantraShape[]>();
const shapesOf = (id: string, make: () => YantraShape[]) => cache.get(id) ?? cache.set(id, make()).get(id)!;

export function shriLakshmiFrame(stage: number | "final"): YantraFrame {
  const reach = stage === "final" || stage >= 7 ? 99 : stage >= 6 ? L.petals + 0.08 : 1.08;
  return yantraFrame(shapesOf("shri-lakshmi", shriLakshmiShapes), stage, { steps: SHRI_LAKSHMI_STEPS.length, guidesUntil: 6, viewBox: yantraViewBox(LR, reach) });
}
