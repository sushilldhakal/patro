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

test("a big, tangled tree lays out in seconds with every child below its parents", () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const tpl = SAMPLE_TREE.people[0]!;
  const utpl = SAMPLE_TREE.unions[0]!;
  const people: (typeof tpl)[] = [];
  const unions: (typeof utpl)[] = [];
  for (let i = 0; i < 1200; i++) {
    // Twelve generations of 100; parents come from the generation above, so nobody is their own ancestor.
    const above = people.slice(Math.max(0, (Math.floor(i / 100) - 1) * 100), Math.floor(i / 100) * 100);
    const men = above.filter((p) => p.facts.sex === "m");
    const women = above.filter((p) => p.facts.sex === "f");
    const withParents = i >= 100 && rnd() < 0.8;
    const father = withParents && men.length ? men[Math.floor(rnd() * men.length)]!.id : null;
    const mother = withParents && women.length && rnd() < 0.7 ? women[Math.floor(rnd() * women.length)]!.id : null;
    people.push({ ...tpl, id: `p${i}`, father, mother, facts: { ...tpl.facts, sex: rnd() < 0.5 ? "m" : "f", name: `P${i}` } });
    if (father && mother && !unions.some((u) => u.a === father && u.b === mother)) unions.push({ ...utpl, a: father, b: mother });
  }
  const big = indexFamily({ ...SAMPLE_TREE, people, unions });
  const started = performance.now();
  const r = familyRanks(big);
  layoutTree(big, { focus: "p0", from: 1, to: 99, canAdd: true, merged: true });
  console.log("big tree ms", Math.round(performance.now() - started));
  assert.ok(performance.now() - started < 5_000, "no freeze (about 0.2 s on a laptop)");
  for (const p of people) for (const up of [p.father, p.mother]) if (up) assert.ok(r.get(p.id)! > r.get(up)!, p.id);
});
