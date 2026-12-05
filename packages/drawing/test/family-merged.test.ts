import assert from "node:assert/strict";
import { test } from "node:test";
import { indexFamily } from "@vedic-patro/domain/family/family-tree";
import { SAMPLE_TREE } from "@vedic-patro/domain/family/sample-tree";
import { familyRanks } from "@vedic-patro/domain/family/family-tree";
import { CARD_H, CARD_W, layoutTree } from "../src/family/family-layout";

const index = indexFamily(SAMPLE_TREE);
const ranks = familyRanks(index);
const layout = layoutTree(index, { focus: SAMPLE_TREE.people[0]!.id, from: 1, to: 99, canAdd: false, merged: true });

test("every person is drawn exactly once", () => {
  const seen = new Map<string, number>();
  for (const c of layout.cards) seen.set(c.id, (seen.get(c.id) ?? 0) + 1);
  assert.equal(seen.size, SAMPLE_TREE.people.length);
  assert.deepEqual([...seen].filter(([, n]) => n !== 1), []);
});

test("couples share a row and children stand below their parents", () => {
  const card = new Map(layout.cards.map((c) => [c.id, c]));
  for (const u of SAMPLE_TREE.unions) assert.equal(card.get(u.a)!.y, card.get(u.b)!.y, `${u.a} / ${u.b}`);
  for (const p of SAMPLE_TREE.people) if (p.father) assert.ok(card.get(p.id)!.y > card.get(p.father)!.y, p.id);
  assert.ok(ranks.get("s-gyanendra-bir-bikram-shah")! > ranks.get("s-mahendra-bir-bikram-shah")!);
});

test("no two cards overlap", () => {
  for (const a of layout.cards) for (const b of layout.cards) {
    if (a === b || a.y !== b.y) continue;
    assert.ok(Math.abs(a.x - b.x) >= CARD_W || Math.abs(a.y - b.y) >= CARD_H, `${a.id} / ${b.id}`);
  }
});

test("lines stay short: no parent line skips more than a few rows", () => {
  let longest = 0;
  for (const p of SAMPLE_TREE.people) if (p.father) longest = Math.max(longest, ranks.get(p.id)! - ranks.get(p.father)!);
  console.log("longest line", longest, "rows", Math.max(...ranks.values()));
  assert.ok(longest <= 3);
});
