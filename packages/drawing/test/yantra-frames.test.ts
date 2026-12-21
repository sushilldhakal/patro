import assert from "node:assert/strict";
import { test } from "node:test";
import { shriLakshmiFrame } from "../src/yantra/lakshmi-yantras-drawing.ts";
import { shriYantraFrame } from "../src/yantra/shri-yantra-drawing.ts";

const count = (labels: { key: string }[], prefix: string) => labels.filter((l) => l.key.startsWith(prefix)).length;

test("Mahalakshmi matches the printed yantra: 4-line centre mantra, limbs 1–5, petals 6–29, bhupura 30–49, mantra below", async () => {
  const { drikYantraFrame } = await import("../src/yantra/drik-yantras-drawing.ts");
  const { labels } = drikYantraFrame("mahalakshmi", "final")!;
  assert.equal(count(labels, "centre-"), 4);
  assert.equal(count(labels, "anga-"), 5);
  const nums = labels.filter((l) => l.key.startsWith("petal-")).map((l) => l.text);
  assert.equal(nums.length, 24);
  assert.equal(count(labels, "dik-"), 20);
  assert.equal(count(labels, "below"), 1);
});

test("Shri Lakshmi matches the printed yantra: 3-line centre mantra, 5 point bijas, 8 numbered petals, 4 corner Shri", () => {
  const { labels } = shriLakshmiFrame("final");
  assert.equal(count(labels, "centre-"), 3);
  assert.equal(count(labels, "point-"), 5);
  assert.deepEqual(labels.filter((l) => l.key.startsWith("petal-")).map((l) => l.text), ["६", "७", "८", "९", "१०", "११", "१२", "१३"]);
  assert.equal(count(labels, "corner-"), 4);
});

test("each step shows only what is drawn by then; guides go once the figure is done", () => {
  assert.ok(shriYantraFrame(1).paths.some((p) => p.dash));
  assert.ok(!shriYantraFrame("final").paths.some((p) => p.dash));
});

test("every Drik yantra draws each step and its final picture; Kubera, Shiva, Kamala and Vakratunda carry all 20 dikpala numbers", async () => {
  const { DRIK_YANTRAS } = await import("@vedic-patro/domain/yantra/drik-yantras");
  const { drikYantraFrame, DRIK_YANTRA_IDS } = await import("../src/yantra/drik-yantras-drawing.ts");
  assert.deepEqual([...DRIK_YANTRA_IDS].sort(), DRIK_YANTRAS.map((y) => y.id).sort());
  for (const y of DRIK_YANTRAS) {
    y.steps.forEach((_, i) => assert.ok(drikYantraFrame(y.id, i + 1)!.paths.length > 0, `${y.id} step ${i + 1}`));
    assert.ok(drikYantraFrame(y.id, "final")!.labels.every((l) => !Number.isNaN(l.x) && !Number.isNaN(l.y)), y.id);
  }
  // Kamala prints most pairs side by side in one label, so count the numbers, not the labels
  for (const id of ["kubera", "shiva", "kamala", "vakratunda"]) {
    const numbers = drikYantraFrame(id, "final")!.labels.filter((l) => l.key.startsWith("dik-")).flatMap((l) => l.text.split(" "));
    assert.equal(new Set(numbers).size, 20, id);
  }
});

test("a graha's ank square is drawn as a yantra: nine Devanagari numerals on the paper", async () => {
  const { numberSquareFrame } = await import("../src/yantra/bunce-yantras-drawing.ts");
  const frame = numberSquareFrame([[6, 1, 8], [7, 5, 3], [2, 9, 4]]);
  assert.deepEqual(frame.labels.map((l) => l.text), ["६", "१", "८", "७", "५", "३", "२", "९", "४"]);
  assert.ok(frame.paths.length > 0);
  assert.equal(numberSquareFrame([[6, 1, 8], [7, 5, 3], [2, 9, 4]]), frame);
});

test("the number squares are magic: Chauntisa 34, Vyapara Vriddhi 162 and 15", async () => {
  const { CHAUNTISA_GRID, VYAPARA_SHUBHA_GRID, VYAPARA_LABHA_GRID } = await import("@vedic-patro/domain/yantra/drik-yantras");
  for (const [g, sum] of [[CHAUNTISA_GRID, 34], [VYAPARA_SHUBHA_GRID, 162], [VYAPARA_LABHA_GRID, 15]] as const) {
    const n = g.length;
    const lines = [...g, ...g.map((_, c) => g.map((r) => r[c]!)), g.map((r, i) => r[i]!), g.map((r, i) => r[n - 1 - i]!)];
    for (const l of lines) assert.equal(l.reduce((a, b) => a + b, 0), sum);
  }
});

test("every yantra with a drawing also explains its words and how to worship it, and its last step draws the bhupura", async () => {
  const { YANTRA_GUIDE_IDS, yantraGuide } = await import("@vedic-patro/features/yantra");
  for (const id of YANTRA_GUIDE_IDS) {
    const g = yantraGuide(id)!;
    assert.ok(g.puja, `${id} has no puja`);
    const last = g.frame(g.steps.length);
    if (!["chauntisa", "vyapara-vriddhi", "lakshmi-ganesha", "mangala", "janana", "amba", "devi", "bala-tripura", "navagraha"].includes(id)) assert.ok(last.paths.some((p) => p.key.startsWith("bhupura")), `${id} last step lacks bhupura`);
  }
});

test("Bunce's yantras: every step draws something new, the graha squares are magic 15…39, Amba holds 1–9 once", async () => {
  const { BUNCE_YANTRAS, AMBA_NUMBERS, grahaSquare } = await import("@vedic-patro/domain/yantra/bunce-yantras");
  const { bunceYantraFrame } = await import("../src/yantra/bunce-yantras-drawing.ts");
  const { YANTRA_INK } = await import("../src/yantra/yantra-frame.ts");
  for (const y of BUNCE_YANTRAS) {
    const steps = y.steps.length + (y.axes === false ? 0 : 1);
    for (let s = 1; s <= steps; s++) {
      const f = bunceYantraFrame(y.id, s)!;
      assert.ok([...f.paths.map((p) => p.stroke), ...f.labels.map((l) => l.fill)].includes(YANTRA_INK.highlight), `${y.id} step ${s} draws nothing`);
      assert.ok([...f.paths.map((p) => p.d), ...f.labels.map((l) => `${l.x} ${l.y}`)].every((d) => !d.includes("NaN")), `${y.id} step ${s} has NaN`);
    }
  }
  for (let k = 0; k < 9; k++) {
    const g = grahaSquare(k);
    const lines = [...g, ...g.map((_, c) => g.map((r) => r[c]!)), g.map((r, i) => r[i]!), g.map((r, i) => r[2 - i]!)];
    for (const l of lines) assert.equal(l.reduce((a, b) => a + b, 0), 15 + 3 * k);
  }
  assert.deepEqual([...AMBA_NUMBERS.tips, ...AMBA_NUMBERS.crossings, ...AMBA_NUMBERS.sides].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});
