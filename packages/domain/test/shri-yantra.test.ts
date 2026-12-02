import assert from "node:assert/strict";
import { test } from "node:test";
import { SHRI_MARKS, shriYantraGeometry } from "../src/yantra/shri-yantra.ts";

test("all twelve marma points meet exactly", () => {
  const g = shriYantraGeometry();
  assert.equal(g.marmas.length, 12);
  for (const m of g.marmas) assert.ok(m.error < 1e-12, `${m.lines.join(" / ")} off by ${m.error}`);
});

test("the great triangles touch the circle; every line stays near its traditional mark and inside the circle", () => {
  const { triangles: t } = shriYantraGeometry();
  for (const id of ["D1", "U1"] as const) assert.ok(Math.abs(Math.hypot(t[id].halfWidth, t[id].baseY) - 1) < 1e-12);
  for (const tri of Object.values(t)) {
    assert.equal(tri.mark, SHRI_MARKS[`${tri.id}b`]);
    assert.ok(Math.abs(tri.exactMark - tri.mark) < 0.35, `${tri.id} moved ${tri.exactMark - tri.mark}`);
    assert.ok(Math.hypot(tri.halfWidth, tri.baseY) <= 1 + 1e-12, `${tri.id} corner outside the circle`);
  }
});

test("bindu sits inside the innermost triangle, by the circle centre", () => {
  const { trikona, bindu } = shriYantraGeometry();
  assert.ok(bindu.y < trikona[0].y && bindu.y > trikona[2].y);
  assert.ok(Math.abs(bindu.y) < 0.01);
});
