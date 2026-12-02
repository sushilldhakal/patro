/**
 * The yantras drawn after Drik Panchang's collection, as paths and labels tagged by construction step.
 * Words and numbers come from @vedic-patro/domain/yantra/drik-yantras; sizes are in units of R, the
 * radius of each yantra's main circle (or of its shatkona where it has no circle).
 */
import {
  CHAUNTISA_GRID,
  DIKPALA_PLACES,
  DRIK_YANTRAS,
  HANUMAN_CENTRE,
  HANUMAN_PETALS,
  KRISHNA_CENTRE,
  KUBERA_CENTRE,
  KUBERA_DIKPALA_FIRST,
  KUBERA_POINTS,
  KUBERA_RING,
  MAHALAKSHMI_ANGAS,
  MAHALAKSHMI_CENTRE,
  MAHALAKSHMI_DIKPALAS,
  MAHALAKSHMI_MANTRA,
  MAHALAKSHMI_PETAL_FIRST,
  PETALS_7_TO_22,
  POINTS_1_TO_6,
  POINTS_RAMA,
  POINTS_VISHNU,
  RAMA_CENTRE,
  SARASWATI_ANGAS,
  SARASWATI_CENTRE,
  SARASWATI_DIKPALAS,
  SARASWATI_PETALS,
  SHIVA_CENTRE,
  SHIVA_DIKPALA_FIRST,
  SHIVA_GAPS,
  SHIVA_PETALS,
  SHIVA_POINTS,
  VAKRATUNDA_CENTRE,
  VISHNU_CENTRE,
  VYAPARA_LABHA_GRID,
  VYAPARA_SHUBHA_GRID,
  devNum,
  type PetalPairs,
  type PointNumbers,
} from "@vedic-patro/domain/yantra/drik-yantras";
import { yantraFrame, yantraPen, yantraViewBox, type BhupuraDims, type YantraFrame, type YantraShape } from "./yantra-frame";

type Pen = ReturnType<typeof yantraPen>;
const rad = (deg: number) => (deg * Math.PI) / 180;

const axes = (pen: Pen, reach: number): YantraShape[] => [
  { key: "axis-v", step: 1, kind: "guide", d: `M ${pen.pt(0, reach)} L ${pen.pt(0, -reach)}` },
  { key: "axis-h", step: 1, kind: "guide", d: `M ${pen.pt(-reach, 0)} L ${pen.pt(reach, 0)}` },
  { key: "centre", step: 1, kind: "guide", d: pen.dot(0, 0, 4) },
];
const line = (key: string, step: number, d: string): YantraShape => ({ key, step, kind: "line", tone: "circle", d });
const tri = (key: string, step: number, d: string): YantraShape => ({ key, step, kind: "line", tone: "triangle", d });
const petals = (key: string, step: number, d: string): YantraShape => ({ key, step, kind: "fill", tone: "lotus", d });
const shatkona = (pen: Pen, r = 1) => `${pen.regular(3, r, 90)} ${pen.regular(3, r, -90)}`;

/** Lines of text stacked round (x, y), `gap` R apart. */
const lines = (pen: Pen, key: string, step: number, texts: string[], size: number, gap: number, y = 0, tone: "bija" | "text" = "bija") =>
  texts.map((t, i) => pen.label(`${key}-${i}`, step, 0, y + ((texts.length - 1) / 2 - i) * gap, t, size, tone));
const pointNumbers = (pen: Pen, step: number, p: PointNumbers, r: number, size: number) =>
  p.map(({ deg, n }) => pen.label(`point-${deg}`, step, r * Math.cos(rad(deg)), r * Math.sin(rad(deg)), devNum(n), size, "text"));
/** Two numbers in each of eight petals from the top clockwise, inner one nearer the centre. */
const petalPairs = (pen: Pen, step: number, pairs: PetalPairs, rIn: number, rOut: number, size: number) =>
  pairs.flatMap(([a, b], i) => {
    const deg = 90 - i * 45;
    return [
      pen.label(`petal-${i}-in`, step, rIn * Math.cos(rad(deg)), rIn * Math.sin(rad(deg)), devNum(a), size, "text"),
      pen.label(`petal-${i}-out`, step, rOut * Math.cos(rad(deg)), rOut * Math.sin(rad(deg)), devNum(b), size, "text"),
    ];
  });
const bhupura = (pen: Pen, step: number, b: BhupuraDims, count: number): YantraShape[] =>
  Array.from({ length: count }, (_, i) => ({ key: `bhupura-${i}`, step, kind: "line", tone: "bhupura", d: pen.bhupuraLine(b, i) }));
/** Where the bhupura's outermost gate ends, in R. */
const gateTop = (b: BhupuraDims, count: number) => b.side + b.neckLength + b.headDepth + (count - 1) * b.gap;
type Spec = { R: number; guidesUntil: number; reach: number[]; shapes: () => YantraShape[] };

// ── Kubera ───────────────────────────────────────────────────────────────────

/** A pair of numbers placed by hand: [x, y] of the lower number, [x, y] of the one 10 higher, and their turn. */
type NumberPair = { base: [number, number]; high: [number, number]; rotate: number };
const placedPairs = (pen: Pen, step: number, first: number, places: NumberPair[], size: number) =>
  places.flatMap(({ base, high, rotate }, i) => [
    pen.label(`dik-${i}-0`, step, base[0], base[1], devNum(first + i), size, "text", rotate),
    pen.label(`dik-${i}-1`, step, high[0], high[1], devNum(first + i + 10), size, "text", rotate),
  ]);

/** A square with a short tab on each side, 1.2× the shatkona, as printed. */
const KB: BhupuraDims = { side: 1.2, gap: 0.05, neck: 0.36, head: 0.36, neckLength: 0.22, headDepth: 0 };
/** Kubera's 7–26 round the tabbed square, in DIKPALA_PLACES order, where the printed yantra puts them. */
const KUBERA_PAIRS: NumberPair[] = [
  { base: [0, 1.52], high: [0, 1.71], rotate: 0 },
  { base: [1.31, 1.29], high: [1.42, 1.45], rotate: 45 },
  { base: [1.56, 0], high: [1.72, 0], rotate: 90 },
  { base: [1.43, -1.5], high: [1.31, -1.32], rotate: -45 },
  { base: [0, -1.68], high: [0, -1.48], rotate: 0 },
  { base: [-1.45, -1.45], high: [-1.3, -1.29], rotate: 45 },
  { base: [-1.58, 0], high: [-1.75, 0], rotate: -90 },
  { base: [-1.33, 1.29], high: [-1.45, 1.45], rotate: -45 },
  { base: [-0.6, 1.36], high: [-0.6, 1.55], rotate: 0 },
  { base: [0.67, -1.5], high: [0.67, -1.3], rotate: 0 },
];
const kubera: Spec = {
  R: 268,
  guidesUntil: 5,
  reach: [1.1, 1.1, 1.1, 1.1, 1.2, gateTop(KB, 1) + 0.05, 99],
  shapes: () => {
    const pen = yantraPen(268);
    return [
      ...axes(pen, 1.3),
      tri("shatkona", 2, shatkona(pen)),
      ...lines(pen, "centre", 3, KUBERA_CENTRE, 30, 0.15),
      // «सौं» in each point with its number toward the tip on top and bottom, toward the middle on the sides
      ...KUBERA_POINTS.flatMap(({ deg, n }) => {
        const [x, y] = [0.7 * Math.cos(rad(deg)), 0.7 * Math.sin(rad(deg))];
        const numberAbove = deg === 90 || y < 0 && deg !== -90;
        return [
          pen.label(`point-${deg}-bija`, 4, x, y + (numberAbove ? -0.06 : 0.06), "सौं", 26, "bija"),
          pen.label(`point-${deg}`, 4, x, y + (numberAbove ? 0.08 : -0.08), devNum(n), 22, "text"),
        ];
      }),
      ...pen.ring("ring", 5, 1.04, KUBERA_RING, 40),
      ...bhupura(pen, 6, KB, 1),
      ...placedPairs(pen, 7, KUBERA_DIKPALA_FIRST, KUBERA_PAIRS, 26),
    ];
  },
};

// ── Shiva ────────────────────────────────────────────────────────────────────

/** The ten dikpalas' number pairs written outward round the bhupura, the higher one outside, as on Shiva's yantra. */
const radialNumbers = (pen: Pen, step: number, first: number, h: number, size: number) =>
  DIKPALA_PLACES.flatMap(({ deg, corner }, i) => {
    const [c, s] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
    const m = corner ? 1.15 : Math.max(Math.abs(c), Math.abs(s));
    // the two extra places beside the top and bottom gates stay upright (top) or upside down (bottom)
    const rotate = i >= 8 ? (s > 0 ? 0 : 180) : ((90 - deg + 540) % 360) - 180;
    return [0, 1].map((k) => pen.label(`dik-${i}-${k}`, step, ((h + k * 0.15) * c) / m, ((h + k * 0.15) * s) / m, devNum(first + i + k * 10), size, "text", rotate));
  });

const SB: BhupuraDims = { side: 1.54, gap: 0.05, neck: 0.3, head: 0.75, neckLength: 0.14, headDepth: 0.19 };
const shiva: Spec = {
  R: 218,
  guidesUntil: 7,
  reach: [1.1, 1.1, 1.1, 1.1, 1.1, 1.55, gateTop(SB, 1) + 0.05, 99],
  shapes: () => {
    const pen = yantraPen(218);
    return [
      ...axes(pen, 1.6),
      line("circle", 2, pen.circle(1)),
      tri("shatkona", 3, shatkona(pen)),
      ...lines(pen, "centre", 4, SHIVA_CENTRE, 36, 0.22),
      ...pointNumbers(pen, 5, SHIVA_POINTS, 0.72, 28),
      ...SHIVA_GAPS.map(({ deg, n }) => pen.label(`gap-${deg}`, 5, 0.8 * Math.cos(rad(deg)), 0.8 * Math.sin(rad(deg)), devNum(n), 28, "text")),
      petals("petals", 6, pen.pointedLotus(8, 1, 1.51, 90, 1.15)),
      ...petalPairs(pen, 6, SHIVA_PETALS, 1.15, 1.32, 24),
      ...bhupura(pen, 7, SB, 1),
      ...radialNumbers(pen, 8, SHIVA_DIKPALA_FIRST, 1.93, 26),
    ];
  },
};

// ── Kamala, Vakratunda: shatkona 1–6, petals 7–22, two-line bhupura 23–42 ────

/**
 * 23–42 as Kamala's and Vakratunda's yantras print them: a pair side by side above, below and at the
 * corners (the higher first on the top-left), one above the other on the left and right.
 */
const pairedNumbers = (pen: Pen, step: number, first: number, size: number): YantraShape[] => {
  const across: [number, number][] = [[0, 1.93], [1.8, 1.67], [0, 0], [1.8, -1.64], [0, -1.9], [-1.8, -1.64], [0, 0], [-1.8, 1.67], [-1.1, 1.67], [1.02, -1.64]];
  return DIKPALA_PLACES.flatMap(({ deg }, i) => {
    const [lo, hi] = [devNum(first + i), devNum(first + i + 10)];
    if (deg === 0 || deg === 180) {
      const x = deg === 0 ? 1.97 : -1.97;
      return [pen.label(`dik-${i}-0`, step, x, 0.12, lo, size, "text"), pen.label(`dik-${i}-1`, step, x, -0.12, hi, size, "text")];
    }
    const [x, y] = across[i]!;
    return [pen.label(`dik-${i}`, step, x, y, i === 7 || i === 8 ? `${hi} ${lo}` : `${lo} ${hi}`, size, "text")];
  });
};

const shatkonaPetalsBhupura = (centre: string[], centreSize: number, gate: BhupuraDims, petalTip: number, outerCircle: number | null): Spec => {
  const top = gateTop(gate, 2);
  return {
    R: 228,
    guidesUntil: 7,
    reach: [1.1, 1.1, 1.1, 1.1, 1.1, (outerCircle ?? petalTip) + 0.05, top + 0.05, 99],
    shapes: () => {
      const pen = yantraPen(228);
      return [
        ...axes(pen, 1.55),
        line("circle", 2, pen.circle(1)),
        tri("shatkona", 3, shatkona(pen)),
        ...lines(pen, "centre", 4, centre, centreSize, 0.2),
        ...pointNumbers(pen, 5, POINTS_1_TO_6, 0.72, 28),
        petals("petals", 6, pen.pointedLotus(8, 1, petalTip, 90, 1.1)),
        ...(outerCircle ? [line("petal-circle", 6, pen.circle(outerCircle))] : []),
        ...petalPairs(pen, 6, PETALS_7_TO_22, 1.12, 1.25, 22),
        ...bhupura(pen, 7, gate, 2),
        ...pairedNumbers(pen, 8, 23, 26),
      ];
    },
  };
};
/** Kamala's two-line bhupura (head a thin bar) and Vakratunda's wider-spaced one, measured off the printed yantras. */
const KAMALA_GATE: BhupuraDims = { side: 1.4, gap: 0.04, neck: 0.5, head: 0.65, neckLength: 0.25, headDepth: 0.05 };
const VAKRATUNDA_GATE: BhupuraDims = { side: 1.43, gap: 0.09, neck: 0.55, head: 0.7, neckLength: 0.24, headDepth: 0.07 };

// ── Rama, Krishna, Vishnu ────────────────────────────────────────────────────

/** Rama's one-line bhupura: gate heads narrower than the square, short necks (measured off the printed yantra). */
const GATE: BhupuraDims = { side: 1.46, gap: 0.05, neck: 0.55, head: 1.27, neckLength: 0.14, headDepth: 0.18 };
const shatkonaPetals = (centre: string[], centreSize: number, gap: number, points: PointNumbers, R: number, petalTip: number, gate: BhupuraDims): Spec => ({
  R,
  guidesUntil: 6,
  reach: [1.1, 1.1, 1.1, 1.1, 1.1, petalTip + 0.05, 99],
  shapes: () => {
    const pen = yantraPen(R);
    return [
      ...axes(pen, gate.side + 0.1),
      line("circle", 2, pen.circle(1)),
      tri("shatkona", 3, shatkona(pen)),
      ...lines(pen, "centre", 4, centre, centreSize, gap),
      ...pointNumbers(pen, 5, points, 0.72, 26),
      petals("petals", 6, pen.pointedLotus(8, 1, petalTip, 90, 1.12)),
      ...bhupura(pen, 7, gate, 1),
    ];
  },
});

const VB: BhupuraDims = { side: 1.84, gap: 0.05, neck: 0.69, head: 1.25, neckLength: 0.16, headDepth: 0.23 };
const vishnu: Spec = {
  R: 210,
  guidesUntil: 7,
  reach: [1.1, 1.1, 1.1, 1.1, 1.1, 1.45, 1.9, 99],
  shapes: () => {
    const pen = yantraPen(210);
    return [
      ...axes(pen, 2),
      line("circle", 2, pen.circle(1)),
      tri("shatkona", 3, shatkona(pen)),
      ...lines(pen, "centre", 4, VISHNU_CENTRE, 30, 0.2),
      ...pointNumbers(pen, 5, POINTS_VISHNU, 0.72, 28),
      petals("petals-8", 6, pen.pointedLotus(8, 1, 1.39, 90, 1.1)),
      line("circle-2", 7, pen.circle(1.42)),
      petals("petals-12", 7, pen.pointedLotus(12, 1.42, 1.86, 90, 1.1)),
      ...bhupura(pen, 8, VB, 1),
    ];
  },
};

// ── Hanuman ──────────────────────────────────────────────────────────────────

const HB: BhupuraDims = { side: 1.6, gap: 0.06, neck: 0.55, head: 1.3, neckLength: 0.3, headDepth: 0.2 };
/**
 * Each arc meets the circle 34° above and below the horizontal and bows in to 0.6R from the centre,
 * cutting a lens off each side of the circle (1 on the right, 2 on the left), as on the owner's printed yantra.
 */
const HANUMAN_ARC = { deg: 34, inner: 0.6 };
const hanuman: Spec = {
  R: 200,
  guidesUntil: 5,
  reach: [1.1, 1.1, 1.1, 1.1, 1.45, 99],
  shapes: () => {
    const pen = yantraPen(200);
    const ex = Math.cos(rad(HANUMAN_ARC.deg));
    const ey = Math.sin(rad(HANUMAN_ARC.deg));
    // arc centre on the x-axis outside the bulge: (ex - c)² + ey² = (c - inner)²
    const c = (ex * ex + ey * ey - HANUMAN_ARC.inner ** 2) / (2 * (ex - HANUMAN_ARC.inner));
    const A = (c - HANUMAN_ARC.inner) * 200;
    return [
      ...axes(pen, 1.5),
      line("circle", 2, pen.circle(1)),
      line("arcs", 3, `M ${pen.pt(ex, ey)} A ${A} ${A} 0 0 0 ${pen.pt(ex, -ey)} M ${pen.pt(-ex, -ey)} A ${A} ${A} 0 0 0 ${pen.pt(-ex, ey)}`),
      pen.label("arc-1", 3, 0.8, 0, devNum(1), 30, "text"),
      pen.label("arc-2", 3, -0.8, 0, devNum(2), 30, "text"),
      ...lines(pen, "centre", 4, HANUMAN_CENTRE, 30, 0.22),
      petals("petals", 5, pen.pointedLotus(8, 1, 1.32, 90, 1.12)),
      ...HANUMAN_PETALS.map((n, i) => pen.radial(`petal-${i}`, 5, 1.16, 90 - i * 45, devNum(n), 26, "text")).map((s) => ({ ...s, rotate: 0 })),
      ...bhupura(pen, 6, HB, 3),
    ];
  },
};

// ── Durga ────────────────────────────────────────────────────────────────────

const DURGA_GATE: BhupuraDims = { side: 1.45, gap: 0.05, neck: 0.52, head: 1.31, neckLength: 0.16, headDepth: 0.26 };
const durga: Spec = {
  R: 260,
  guidesUntil: 6,
  reach: [1.1, 1.1, 1.1, 1.1, 1.35, 1.45, 99],
  shapes: () => {
    const pen = yantraPen(260);
    const hex = 1 / Math.sqrt(3);
    return [
      ...axes(pen, 1.5),
      line("circle", 2, pen.circle(1)),
      tri("shatkona", 3, shatkona(pen)),
      tri("trikona", 4, pen.regular(3, hex, -90)),
      { key: "bindu", step: 4, kind: "line", tone: "bindu", d: pen.dot(0, 0, 6) },
      // the petals stand between the star's points, so their tips sit 22.5° off the axes
      petals("petals", 5, pen.pointedLotus(8, 1, 1.33, 67.5, 1.1)),
      line("rings", 6, [1.34, 1.38, 1.42].map((r) => pen.circle(r)).join(" ")),
      ...bhupura(pen, 7, DURGA_GATE, 1),
    ];
  },
};

// ── Shri Sukta ───────────────────────────────────────────────────────────────

const SSB: BhupuraDims = { side: 3.04, gap: 0.05, neck: 0.85, head: 2.07, neckLength: 0.27, headDepth: 0.29 };
const shriSukta: Spec = {
  R: 136,
  guidesUntil: 7,
  reach: [1.1, 1.1, 1.1, 1.45, 2.0, 2.5, 3.0, 99],
  shapes: () => {
    const pen = yantraPen(136);
    return [
      ...axes(pen, 3.1),
      line("circle", 2, pen.circle(1)),
      tri("shatkona", 3, shatkona(pen)),
      petals("petals-8", 4, pen.pointedLotus(8, 1, 1.42, 90, 1.05)),
      line("circle-12", 5, pen.circle(1.46)),
      petals("petals-12", 5, pen.pointedLotus(12, 1.46, 1.98, 90, 1.05)),
      line("circle-16", 6, pen.circle(2.0)),
      petals("petals-16", 6, pen.pointedLotus(16, 2.0, 2.47, 90, 1.05)),
      line("vithikas", 7, [2.53, 2.6, 2.77, 2.94].map((r) => pen.circle(r)).join(" ")),
      ...bhupura(pen, 8, SSB, 1),
    ];
  },
};

// ── Number squares ───────────────────────────────────────────────────────────

/** A grid of numbers centred at (cx, cy) with half-size h, in R. */
function grid(R: number, key: string, step: number, numbersStep: number, rows: number[][], cx: number, cy: number, h: number, size: number): YantraShape[] {
  const pen = yantraPen(R, cx, cy);
  const n = rows.length;
  const cell = (2 * h) / n;
  const d = [
    `M ${pen.pt(-h, h)} L ${pen.pt(h, h)} L ${pen.pt(h, -h)} L ${pen.pt(-h, -h)} Z`,
    ...Array.from({ length: n - 1 }, (_, k) => `M ${pen.pt(-h + (k + 1) * cell, h)} L ${pen.pt(-h + (k + 1) * cell, -h)} M ${pen.pt(-h, h - (k + 1) * cell)} L ${pen.pt(h, h - (k + 1) * cell)}`),
  ].join(" ");
  return [
    { key, step, kind: "line", tone: "bhupura", d },
    ...rows.flatMap((row, r) => row.map((v, c) => pen.label(`${key}-${r}-${c}`, numbersStep, -h + (c + 0.5) * cell, h - (r + 0.5) * cell, devNum(v), size, "bija"))),
  ];
}

const chauntisa: Spec = {
  R: 440,
  guidesUntil: 0,
  reach: [1.1, 99],
  shapes: () => grid(440, "grid", 1, 2, CHAUNTISA_GRID, 0, 0, 1, 100),
};

const vyaparaVriddhi: Spec = {
  R: 230,
  guidesUntil: 0,
  reach: [99, 99, 99, 99],
  shapes: () => {
    const shubha = yantraPen(230, -1, 0.95);
    const labha = yantraPen(230, 1, 0.95);
    // eight wide blocks standing on the circle like a gear, each spanning 30° with 15° gaps
    const bars = Array.from({ length: 8 }, (_, k) => {
      const mid = 90 - k * 45;
      const arc = (r: number, from: number, to: number) => Array.from({ length: 7 }, (_, j) => from + ((to - from) * j) / 6).map((deg) => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))] as [number, number]);
      return labha.polygon([...arc(0.5, mid - 15, mid + 15), ...arc(0.74, mid + 15, mid - 15)]);
    }).join(" ");
    return [
      shubha.label("shubha-title", 1, 0, 0.88, "शुभ", 34, "bija"),
      // three layers of twelve petals, outermost first so each inner layer lies on top
      petals("shubha-petals-outer", 1, shubha.pointedLotus(12, 0.48, 0.8)),
      petals("shubha-petals-middle", 1, shubha.pointedLotus(12, 0.48, 0.69, 75)),
      petals("shubha-petals-inner", 1, shubha.pointedLotus(12, 0.48, 0.59)),
      line("shubha-circle", 1, shubha.circle(0.48)),
      tri("shubha-triangles", 1, `${shubha.regular(3, 0.48, -90)} ${shubha.regular(3, 0.24, 90)} ${shubha.regular(3, 0.12, -90)}`),
      labha.label("labha-title", 2, 0, 0.88, "लाभ", 34, "bija"),
      petals("labha-bars", 2, bars),
      line("labha-circle", 2, labha.circle(0.5)),
      tri("labha-shatkona", 2, shatkona(labha, 0.5)),
      ...grid(230, "shubha-grid", 3, 3, VYAPARA_SHUBHA_GRID, -1, -1.02, 0.72, 30),
      ...grid(230, "labha-grid", 4, 4, VYAPARA_LABHA_GRID, 1, -1.02, 0.72, 40),
    ];
  },
};

// ── Lakshmi Ganesha ──────────────────────────────────────────────────────────

/** The two small yantras' bhupuras, in units of each one's circle, measured off the printed picture. */
const LG_LAKSHMI_GATE: BhupuraDims = { side: 2.2, gap: 0.08, neck: 1.0, head: 1.4, neckLength: 0.2, headDepth: 0.13 };
const LG_GANESHA_GATE: BhupuraDims = { side: 1.7, gap: 0.08, neck: 0.4, head: 0.9, neckLength: 0.2, headDepth: 0.13 };
/** A swastika (arms turning clockwise) `a` R long, and its four dots. */
const swastika = (pen: Pen, a: number) => ({
  arms: `M ${pen.pt(0, a)} L ${pen.pt(0, -a)} M ${pen.pt(-a, 0)} L ${pen.pt(a, 0)} M ${pen.pt(0, a)} L ${pen.pt(a, a)} M ${pen.pt(a, 0)} L ${pen.pt(a, -a)} M ${pen.pt(0, -a)} L ${pen.pt(-a, -a)} M ${pen.pt(-a, 0)} L ${pen.pt(-a, a)}`,
  dots: [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, y]) => pen.dot(0.5 * a * x!, 0.5 * a * y!, 7)).join(" "),
});
const lakshmiGanesha: Spec = {
  R: 100,
  guidesUntil: 0,
  reach: [99, 99, 99, 99],
  shapes: () => {
    // view-unit centres: Lakshmi bottom left, Ganesha bottom right, square top middle, swastika between
    const L = yantraPen(64, -250 / 64, -200 / 64);
    const G = yantraPen(88, 250 / 88, -200 / 88);
    const mid = yantraPen(100, 0, -1.9);
    return [
      line("lakshmi-circle", 1, L.circle(1)),
      tri("lakshmi-triangles", 1, `${L.regular(3, 0.95, 90)} ${L.regular(3, 0.475, -90)} ${L.regular(3, 0.2, 90)}`),
      { key: "lakshmi-bindu", step: 1, kind: "line", tone: "bindu", d: L.dot(0, 0, 4) },
      petals("lakshmi-petals-8", 1, L.pointedLotus(8, 1, 1.45, 90, 1.1)),
      line("lakshmi-circle-16", 1, L.circle(1.5)),
      petals("lakshmi-petals-16", 1, L.pointedLotus(16, 1.5, 2.0, 90, 1.1)),
      line("lakshmi-rings", 1, `${L.circle(2.05)} ${L.circle(2.13)}`),
      ...bhupura(L, 1, LG_LAKSHMI_GATE, 2).map((sh) => ({ ...sh, key: `lakshmi-${sh.key}` })),
      line("ganesha-circle", 2, G.circle(1)),
      tri("ganesha-shatkona", 2, shatkona(G)),
      petals("ganesha-petals", 2, G.pointedLotus(8, 1, 1.45, 90, 1.12)),
      ...bhupura(G, 2, LG_GANESHA_GATE, 2).map((sh) => ({ ...sh, key: `ganesha-${sh.key}` })),
      ...grid(100, "grid", 3, 3, VYAPARA_LABHA_GRID, 0, 2.5, 1.2, 64),
      tri("swastika", 4, swastika(mid, 0.55).arms),
      { key: "swastika-dots", step: 4, kind: "line", tone: "bindu", d: swastika(mid, 0.55).dots },
      line("shubha-ring", 4, yantraPen(100, -3.15, 3.5).circle(0.55)),
      line("labha-ring", 4, yantraPen(100, 3.15, 3.5).circle(0.55)),
      mid.label("shubha", 4, -3.15, 5.4, "शुभ", 40, "bija"),
      mid.label("labha", 4, 3.15, 5.4, "लाभ", 40, "bija"),
    ];
  },
};

// ── Dasha Mahavidya: one gold-band bhupura round a lotus ─────────────────────

/**
 * The printed Mahavidya yantras share one frame: a two-line band with short necks and gate heads about half the
 * square, measured in units of 100 px on the 400 px pictures. Each yantra scales it by its own circle `c`.
 */
const MV_FRAME: BhupuraDims = { side: 1.42, gap: 0.07, neck: 0.36, head: 0.76, neckLength: 0.19, headDepth: 0.05 };
const nested = (pen: Pen, key: string, step: number, count: number, big: number, small = big / count) =>
  tri(key, step, Array.from({ length: count }, (_, k) => pen.regular(3, big - ((big - small) * k) / (count - 1), -90)).join(" "));
const bindu = (pen: Pen, step: number): YantraShape => ({ key: "bindu", step, kind: "line", tone: "bindu", d: pen.dot(0, 0, 6) });
const HEX_IN = 1 / Math.sqrt(3);
const lotusMV = (pen: Pen, key: string, step: number, count: number, inner: number, outer: number) => petals(key, step, pen.pointedLotus(count, inner, outer, 90, 1.08));

/** Builds a Mahavidya spec whose main circle is `c` frame units; `parts` draws the figure in units of that circle. */
function mahavidya(c: number, reach: number[], parts: (pen: Pen) => YantraShape[]): Spec {
  const b: BhupuraDims = { side: MV_FRAME.side / c, gap: MV_FRAME.gap / c, neck: MV_FRAME.neck / c, head: MV_FRAME.head / c, neckLength: MV_FRAME.neckLength / c, headDepth: MV_FRAME.headDepth / c };
  const steps = reach.length + 1;
  const R = 278 * c;
  return {
    R,
    guidesUntil: steps - 1,
    reach: [...reach, 99],
    shapes: () => {
      const pen = yantraPen(R);
      return [...axes(pen, b.side), ...parts(pen), ...bhupura(pen, steps, b, 2)];
    },
  };
}

const kali = mahavidya(1, [1.1, 0.8, 1.0, 1.42], (pen) => [
  nested(pen, "triangles", 2, 5, 0.73, 0.25),
  bindu(pen, 2),
  line("rings", 3, [0.81, 0.92, 0.98].map((r) => pen.circle(r)).join(" ")),
  lotusMV(pen, "petals", 4, 8, 1, 1.36),
  line("outer", 4, pen.circle(1.4)),
]);
const tara = mahavidya(1, [1.1, 1.08, 1.08, 1.42], (pen) => [
  line("circle", 2, pen.circle(1)),
  tri("triangle", 3, pen.regular(3, 1, -90)),
  lotusMV(pen, "petals", 4, 8, 1, 1.36),
]);
const bhuvaneshvari = mahavidya(0.76, [1.1, 1.08, 1.08, 1.08, 1.45, 1.87], (pen) => [
  // the outer petals come first so the inner ring is drawn over them
  lotusMV(pen, "petals-outer", 6, 8, 1.2, 1.82),
  line("disc", 6, pen.circle(1.41)),
  line("circle", 2, pen.circle(1)),
  tri("shatkona", 3, shatkona(pen)),
  tri("triangle", 4, pen.regular(3, 0.38, -90)),
  lotusMV(pen, "petals", 5, 8, 1, 1.25),
]);
const tripurabhairavi = mahavidya(1, [1.1, 1.08, 1.08, 1.42], (pen) => [
  line("circle", 2, pen.circle(1)),
  nested(pen, "triangles", 3, 9, 1.02, 0.21),
  bindu(pen, 3),
  lotusMV(pen, "petals", 4, 8, 1, 1.38),
  line("outer", 4, pen.circle(1.4)),
]);
const chhinnamasta = mahavidya(1, [1.1, 1.08, 1.08, 1.08, 1.42], (pen) => [
  line("circle", 2, pen.circle(1)),
  tri("triangle", 3, pen.regular(3, 1, -90)),
  line("inner-circle", 4, `${pen.circle(0.51)} ${pen.circle(0.46)}`),
  tri("inner-triangle", 4, pen.regular(3, 0.45, -90)),
  lotusMV(pen, "petals", 5, 8, 1, 1.36),
]);
const dhumavati = mahavidya(1, [1.1, 1.08, 1.08, 1.08, 1.42], (pen) => [
  line("circle", 2, pen.circle(1)),
  tri("shatkona", 3, shatkona(pen)),
  tri("triangle", 4, pen.regular(3, 0.47, -90)),
  lotusMV(pen, "petals", 5, 8, 1, 1.36),
]);
const bagalamukhi = mahavidya(0.72, [1.1, 1.08, 1.08, 1.08, 1.45, 1.97], (pen) => [
  line("circle", 2, pen.circle(1)),
  tri("shatkona", 3, shatkona(pen)),
  tri("triangle", 4, pen.regular(3, HEX_IN, -90)),
  bindu(pen, 4),
  lotusMV(pen, "petals-8", 5, 8, 1, 1.44),
  line("band", 6, `${pen.circle(1.44)} ${pen.circle(1.6)}`),
  lotusMV(pen, "petals-16", 6, 16, 1.6, 1.875),
]);
const matangi = mahavidya(0.81, [1.1, 1.08, 1.08, 1.08, 1.34, 1.75], (pen) => [
  line("circle", 2, pen.circle(1)),
  tri("shatkona", 3, shatkona(pen)),
  tri("triangle", 4, pen.regular(3, 0.43, -90)),
  lotusMV(pen, "petals-8", 5, 8, 1, 1.3),
  line("circle-16", 6, pen.circle(1.41)),
  lotusMV(pen, "petals-16", 6, 16, 1.41, 1.67),
]);

// ── Saraswati ────────────────────────────────────────────────────────────────

const SAR: BhupuraDims = { side: 1.7, gap: 0.07, neck: 0.62, head: 0.85, neckLength: 0.18, headDepth: 0.17 };
const sarasvati: Spec = {
  R: 210,
  guidesUntil: 7,
  reach: [1.1, 1.1, 1.1, 1.1, 1.1, 1.48, gateTop(SAR, 2) + 0.05, 99],
  shapes: () => {
    const pen = yantraPen(210);
    return [
      ...axes(pen, 1.5),
      line("circle", 2, pen.circle(1)),
      tri("shatkona", 3, shatkona(pen)),
      tri("trikona", 4, pen.regular(3, HEX_IN, -90)),
      ...lines(pen, "centre", 4, SARASWATI_CENTRE, 22, 0.12, 0.06),
      ...SARASWATI_ANGAS.flatMap(({ deg, n, lines: l }) => {
        const [c, s2] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
        return [...l, devNum(n)].map((t, i) => pen.label(`anga-${deg}-${i}`, 5, 0.74 * c, 0.74 * s2 + 0.08 - i * 0.08, t, 14, i === l.length ? "text" : "bija"));
      }),
      petals("petals", 6, pen.pointedLotus(8, 1, 1.43, 90, 1.1)),
      ...SARASWATI_PETALS.flatMap(({ name, n }, i) => {
        const deg = 90 - i * 45;
        const [c, s2] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
        return [
          pen.label(`petal-${i}`, 6, 1.2 * c, 1.2 * s2 + 0.045, name, 16, "bija"),
          pen.label(`petal-${i}-n`, 6, 1.2 * c, 1.2 * s2 - 0.06, `नमः ${devNum(n)}`, 15, "text"),
        ];
      }),
      ...bhupura(pen, 7, SAR, 2),
      // eight dikpalas inside the bhupura (in the gates on the sides, in the corners otherwise), weapon outside;
      // Brahma and Ananta outside the top-left and bottom-right corners; the root mantra below
      ...DIKPALA_PLACES.flatMap(({ deg, corner }, i) => {
        const pair = SARASWATI_DIKPALAS[i]!;
        if (i >= 8) {
          const [x, y] = i === 8 ? [-(SAR.side + 0.3), SAR.side + 0.14] : [SAR.side - 0.08, -(SAR.side + 0.15)];
          // Brahma: weapon above; Ananta: dikpala above (as printed)
          return pair.map((t, k) => pen.label(`dik-${i}-${k}`, 8, x, y + (i === 8 ? k : -k) * 0.2, `${t} ${devNum(15 + i + k * 10)}`, 19, "text"));
        }
        const [c, s2] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
        const turn = Math.round((90 - deg) / 45) * 45;
        const rot = ((turn + 540) % 360) - 180;
        return pair.map((t, k) => {
          const r = (corner ? 1.62 : 1.56) + k * 0.2;
          return pen.label(`dik-${i}-${k}`, 8, r * c, r * s2, `${t} ${devNum(15 + i + k * 10)}`, 19, "text", rot);
        });
      }),
      pen.label("below", 8, 0, -(gateTop(SAR, 2) + 0.17), "ॐ ऐं सरस्वत्यै नमः॥", 30, "bija"),
    ];
  },
};

// ── Mahalakshmi ──────────────────────────────────────────────────────────────

const MLB: BhupuraDims = { side: 1.62, gap: 0.06, neck: 0.3, head: 0.82, neckLength: 0.29, headDepth: 0.06 };
const mahalakshmi: Spec = {
  R: 232,
  guidesUntil: 8,
  reach: [1.1, 1.1, 1.1, 1.1, 1.1, 1.5, 99, 99, 99],
  shapes: () => {
    const pen = yantraPen(232);
    const top = gateTop(MLB, 3);
    return [
      ...axes(pen, 1.6),
      line("circle", 2, pen.circle(1)),
      tri("shatkona", 3, shatkona(pen)),
      ...lines(pen, "centre", 4, MAHALAKSHMI_CENTRE, 19, 0.12),
      ...MAHALAKSHMI_ANGAS.flatMap(({ deg, n, lines: l }) => {
        const [x, y] = [0.73 * Math.cos(rad(deg)), 0.73 * Math.sin(rad(deg))];
        return [
          ...l.map((t, i) => pen.label(`angatext-${n}-${i}`, 5, x, y + 0.07 - i * 0.075, t, 15, "bija")),
          pen.label(`anga-${n}`, 5, x, y + 0.07 - l.length * 0.075, devNum(n), 15, "text"),
        ];
      }),
      petals("petals", 6, pen.pointedLotus(8, 1, 1.4, 90, 1.1)),
      line("petal-circle", 6, pen.circle(1.42)),
      ...Array.from({ length: 8 }, (_, i) => {
        const deg = 90 - i * 45;
        return MAHALAKSHMI_PETAL_FIRST.map((first, k) => pen.label(`petal-${i}-${k}`, 6, (1.1 + k * 0.1) * Math.cos(rad(deg)), (1.1 + k * 0.1) * Math.sin(rad(deg)), devNum(first + i), 17, "text"));
      }).flat(),
      ...bhupura(pen, 7, MLB, 3),
      // eight dikpalas inside the bhupura — in the gates on the sides, in the corners otherwise — weapon outside;
      // Brahma and Ananta stand outside the top-left and bottom-right corners
      ...DIKPALA_PLACES.flatMap(({ deg, corner }, i) => {
        const pair = MAHALAKSHMI_DIKPALAS[i]!;
        if (i >= 8) {
          const [x, y] = i === 8 ? [-(MLB.side + 0.22), MLB.side + 0.18] : [MLB.side + 0.26, -(MLB.side + 0.14)];
          // Brahma: weapon above; Ananta: dikpala above (as printed)
          return pair.map((t, k) => pen.label(`dik-${i}-${k}`, 8, x, y + (i === 8 ? k : -k) * 0.16, `${t} ${devNum(30 + i + k * 10)}`, 19, "text"));
        }
        const [c, s2] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
        const turn = Math.round((90 - deg) / 45) * 45;
        const rot = ((turn + 540) % 360) - 180;
        return pair.map((t, k) => {
          const r = (corner ? 1.95 : 1.77) + k * 0.15;
          return pen.label(`dik-${i}-${k}`, 8, r * c, r * s2, `${t} ${devNum(30 + i + k * 10)}`, 19, "text", rot);
        });
      }),
      pen.label("below", 9, 0, -(top + 0.2), `${MAHALAKSHMI_MANTRA}॥`, 23, "bija"),
    ];
  },
};

const SPECS: Record<string, Spec> = {
  mahalakshmi,
  sarasvati,
  kali,
  tara,
  bhuvaneshvari,
  tripurabhairavi,
  chhinnamasta,
  dhumavati,
  bagalamukhi,
  matangi,
  kubera,
  shiva,
  kamala: shatkonaPetalsBhupura(["श्रीं"], 64, KAMALA_GATE, 1.38, null),
  vakratunda: shatkonaPetalsBhupura(VAKRATUNDA_CENTRE, 34, VAKRATUNDA_GATE, 1.33, 1.35),
  rama: shatkonaPetals(RAMA_CENTRE, 40, 0.24, POINTS_RAMA, 250, 1.45, GATE),
  krishna: shatkonaPetals(KRISHNA_CENTRE, 30, 0.19, POINTS_RAMA, 285, 1.32, { side: 1.27, gap: 0.05, neck: 0.45, head: 1.13, neckLength: 0.14, headDepth: 0.24 }),
  vishnu,
  hanuman,
  durga,
  "shri-sukta": shriSukta,
  chauntisa,
  "vyapara-vriddhi": vyaparaVriddhi,
  "lakshmi-ganesha": lakshmiGanesha,
};

const cache = new Map<string, YantraShape[]>();

/** The frame of one of these yantras at a step, or "final"; null for an id that is not one of them. */
export function drikYantraFrame(id: string, stage: number | "final"): YantraFrame | null {
  const spec = SPECS[id];
  const steps = DRIK_YANTRAS.find((y) => y.id === id)?.steps.length;
  if (!spec || !steps) return null;
  const shapes = cache.get(id) ?? cache.set(id, spec.shapes()).get(id)!;
  const reach = stage === "final" ? 99 : spec.reach[Math.min(stage, spec.reach.length) - 1]!;
  return yantraFrame(shapes, stage, { steps, guidesUntil: spec.guidesUntil, viewBox: yantraViewBox(spec.R, reach) });
}

export const DRIK_YANTRA_IDS = Object.keys(SPECS);
