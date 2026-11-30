import assert from "node:assert/strict";
import { test } from "node:test";
import {
  birthRank,
  EMPTY_FACTS,
  familyLines,
  generationOf,
  indexFamily,
  lineOf,
  parsePastDate,
  searchFamily,
  standsWith,
  type FamilyChange,
  type FamilyPerson,
  type FamilyTreeData,
  type Sex,
} from "@vedic-patro/domain/family/family-tree";
import { CARD_H, CARD_W, coupleShift, layoutBothSides, layoutTree, type FamilyLayout } from "../src/family/family-layout";

const person = (id: string, sex: Sex, father: string | null = null, mother: string | null = null, order = 1, died = false): FamilyPerson => ({
  id,
  father,
  mother,
  order,
  version: 1,
  living: !died,
  facts: { ...EMPTY_FACTS, name: id, sex, died },
});

const tree = (people: FamilyPerson[], couples: [string, string][], pending: FamilyChange[] = []): FamilyTreeData => ({
  id: "t",
  name: "t",
  thar: "",
  gotra: "",
  kuldevata: "",
  multhalo: "",
  role: "owner",
  my_person: "me",
  people,
  unions: couples.map(([a, b], i) => ({ a, b, position: i + 1 })),
  pending,
  members: [],
  visibility: "private",
  discoverable: false,
  portraits: {},
  waiting_evidence: 0,
  claims: [],
  links: [],
});

/** me; father and mother; father's two wives; mother's father and brother. */
const family = () =>
  tree(
    [
      person("ggf", "m"),
      person("gf", "m", "ggf"),
      person("gm1", "f"),
      person("gm2", "f"),
      person("fa", "m", "gf", "gm1", 1),
      person("aunt", "f", "gf", "gm1", 2),
      person("uncle", "m", "gf", "gm2", 3),
      person("nana", "m"),
      person("mo", "f", "nana"),
      person("mama", "m", "nana", null, 2),
      person("sis", "f", "fa", "mo", 1),
      person("me", "m", "fa", "mo", 2),
      person("bro", "m", "fa", "mo", 3),
      person("cousin", "m", null, "aunt"),
    ],
    [["gf", "gm1"], ["gf", "gm2"], ["fa", "mo"]],
  );

function noOverlap(l: FamilyLayout) {
  const boxes = [...l.cards, ...l.ghosts];
  boxes.forEach((a, i) =>
    boxes.slice(i + 1).forEach((b) => assert.ok(Math.abs(a.x - b.x) >= CARD_W || Math.abs(a.y - b.y) >= CARD_H, `cards overlap: ${JSON.stringify([a, b])}`)),
  );
  for (const b of boxes) assert.ok(b.x >= 0 && b.x + CARD_W <= l.width && b.y + CARD_H <= l.height, "inside the drawing");
}

test("couples share a row, husband left, two wives either side", () => {
  const index = indexFamily(family());
  const l = layoutTree(index, { focus: "me", from: 1, to: 9, canAdd: true });
  noOverlap(l);
  const at = (id: string) => l.cards.find((c) => c.id === id)!;
  assert.equal(at("fa").y, at("mo").y);
  assert.ok(at("fa").x < at("mo").x, "wife on the right");
  assert.ok(coupleShift(l, "fa") > 0 && coupleShift(l, "mo") < 0, "both aim at the knot");
  assert.equal(at("gm1").y, at("gm2").y);
  assert.ok(at("gm1").x < at("gf").x && at("gf").x < at("gm2").x, "one wife on each side");
  assert.equal(l.ghosts[0]!.anchor, "ggf", "a place above the earliest ancestor");
  assert.deepEqual(l.rows.map((r) => r.generation), [1, 2, 3, 4]);
  assert.ok(l.doors.find((d) => d.id === "mo")!.known, "the mother's family can be opened");
});

test("the whole tree is drawn, or only the chosen generations", () => {
  const index = indexFamily(family());
  const all = layoutTree(index, { focus: "me", from: 1, to: 9, canAdd: true });
  assert.ok(all.cards.some((c) => c.id === "cousin"), "no branch is folded");
  const some = layoutTree(index, { focus: "me", from: 3, to: 4, canAdd: true });
  assert.deepEqual(some.rows.map((r) => r.generation), [3, 4]);
  assert.equal(some.ghosts.length, 0, "no empty place while older generations exist");
  const own = all.cards.find((c) => c.id === "fa")!;
  assert.equal(all.rows[2]!.x, own.x + CARD_W / 2, "a generation is shown at the reader's own line");
});

test("a range below the reader shows everyone in it", () => {
  const index = indexFamily(family());
  const l = layoutTree(index, { focus: "gf", from: 3, to: 4, canAdd: true });
  assert.deepEqual(l.rows.map((r) => r.generation), [3, 4]);
  for (const id of ["fa", "aunt", "uncle", "me", "cousin"]) assert.ok(l.cards.some((c) => c.id === id), id);
  noOverlap(l);
});

test("branches tuck in beside each other", () => {
  // Every generation has two sons; only the first has children: the second's column must be reused.
  const people: FamilyPerson[] = [person("p0", "m")];
  for (let g = 1; g <= 30; g += 1) people.push(person(`p${g}`, "m", `p${g - 1}`, null, 1), person(`q${g}`, "m", `p${g - 1}`, null, 2));
  const l = layoutTree(indexFamily(tree(people, [])), { focus: "p30", from: 1, to: 99, canAdd: false });
  noOverlap(l);
  assert.ok(l.width < CARD_W * 20, `thirty generations are not thirty columns wide: ${l.width}`);
});

test("a large family lays out quickly and nothing overlaps", () => {
  const people: FamilyPerson[] = [person("r", "m")];
  let row = ["r"];
  for (let g = 0; people.length < 5000; g += 1) {
    const next: string[] = [];
    for (const up of row) for (let k = 0; k < 3 && people.length < 5000; k += 1) {
      const id = `${up}.${k}`;
      people.push(person(id, "m", up, null, k + 1));
      next.push(id);
    }
    row = next;
  }
  const index = indexFamily(tree(people, []));
  const before = performance.now();
  const l = layoutTree(index, { focus: "r", from: 1, to: 99, canAdd: true });
  assert.ok(performance.now() - before < 1500, "thousands of people in well under two seconds");
  assert.equal(l.cards.length, 5000);
  const rows = new Map<number, number[]>();
  for (const c of l.cards) rows.set(c.y, [...(rows.get(c.y) ?? []), c.x]);
  for (const xs of rows.values()) {
    xs.sort((a, b) => a - b);
    xs.forEach((x, i) => assert.ok(i === 0 || x - xs[i - 1]! >= CARD_W, "cards apart"));
  }
});

test("a mother's own line is drawn from her parents", () => {
  const index = indexFamily(family());
  const l = layoutTree(index, { focus: "mo", from: 1, to: 2, canAdd: true });
  assert.ok(l.cards.some((c) => c.id === "nana") && l.cards.some((c) => c.id === "mama"));
  assert.equal(standsWith(index, "gm1"), "gf", "a wife with no parents stands with her husband");
});

test("both sides shows every ancestor up to three generations, with places to fill", () => {
  const l = layoutBothSides(indexFamily(family()), "me", true);
  noOverlap(l);
  assert.equal(l.cards.length, 1 + 2 + 3 + 1, "me, parents, three grandparents known, one great-grandparent");
  const at = (id: string) => l.cards.find((c) => c.id === id)!;
  assert.equal(at("fa").y, at("mo").y);
  assert.equal(at("gf").y, at("nana").y);
  assert.equal(layoutBothSides(indexFamily(family()), "me", false).ghosts.length, 0, "a viewer sees no empty places");
});

test("cousins who marry are drawn twice but their children once", () => {
  const people = [person("r", "m"), person("a", "m", "r", null, 1), person("b", "m", "r", null, 2), person("w", "f", "b"), person("h", "m", "a"), person("k", "m", "h", "w")];
  const l = layoutTree(indexFamily(tree(people, [["h", "w"]])), { focus: "k", from: 1, to: 9, canAdd: false });
  assert.equal(l.cards.filter((c) => c.id === "k").length, 1);
  noOverlap(l);
});

test("a hundred generations is one list, and a drawing only draws its range", () => {
  const people = Array.from({ length: 100 }, (_, i) => person(`p${i}`, "m", i ? `p${i - 1}` : null));
  const index = indexFamily(tree(people, []));
  assert.equal(lineOf(index, "p99").length, 100);
  assert.equal(generationOf(index, "p99"), 100);
  assert.equal(layoutTree(index, { focus: "p99", from: 98, to: 100, canAdd: true }).cards.length, 3);
});

test("origins lists the father's and the mother's lines", () => {
  const lines = familyLines(indexFamily(family()), "me");
  assert.deepEqual(lines.slice(0, 2).map((l) => [l.from.id, l.earliest.id, l.generations]), [["me", "ggf", 4], ["mo", "nana", 2]]);
  assert.deepEqual(lines.find((l) => l.from.id === "gm1")!.path, ["father", "mother"]);
});

test("birth order is among brothers, or among sisters", () => {
  const index = indexFamily(family());
  assert.equal(birthRank(index, "me"), 0);
  assert.equal(birthRank(index, "bro"), -1);
  assert.equal(birthRank(index, "sis"), null, "no other sister");
});

test("a waiting change is drawn in, marked", () => {
  const change = { id: "c", by: "x", mine: true, title: "", note: "", status: "pending", reviewer: null, reason: null, created_at: "", decided_at: null } as const;
  const index = indexFamily(
    tree([person("mo", "f")], [], [
      { ...change, op: { kind: "add", id: "n1", relation: "father", anchor: "mo", facts: { ...EMPTY_FACTS, name: "n1" } } },
      { ...change, op: { kind: "add", id: "n2", relation: "mother", anchor: "mo", facts: { ...EMPTY_FACTS, name: "n2" } } },
      { ...change, op: { kind: "add", id: "n3", relation: "child", anchor: "gone", facts: { ...EMPTY_FACTS, name: "n3" } } },
    ]),
  );
  assert.deepEqual([...index.waiting], ["n1", "n2"], "one whose anchor is gone is left out");
  assert.equal(index.parents("mo").father!.facts.sex, "m");
  assert.deepEqual(index.spouses("n1"), ["n2"]);
  assert.equal(searchFamily(index, "N2").length, 1);
});

test("a connected family continues the tree, and keeps its own record", () => {
  const mine: FamilyTreeData = {
    ...tree([person("me", "m", "fa", "mo"), person("fa", "m"), person("mo", "f"), person("w", "f", "x"), person("x", "m")], [["fa", "mo"]]),
    links: [{ id: "l", tree: "adhikari", name: "Adhikari", pairs: [{ mine: "mo", theirs: "g" }, { mine: "w", theirs: "w2" }, { mine: "gone", theirs: "n" }] }],
  };
  const theirs: FamilyTreeData = { ...tree([person("g", "f", "n"), person("n", "m", "nn"), person("nn", "m"), person("w2", "f", "y"), person("y", "m")], []), id: "adhikari", name: "Adhikari" };
  const index = indexFamily(mine, [theirs]);
  assert.equal(index.parents("mo").father!.id, "adhikari:n", "her father comes from her own family");
  assert.deepEqual(familyLines(index, "me").map((l) => [l.from.id, l.earliest.id]), [["me", "fa"], ["mo", "adhikari:nn"]]);
  assert.equal(index.own("adhikari:n"), false);
  assert.equal(index.parents("w").father!.id, "x", "our record stands");
  assert.deepEqual(index.disagreements("w"), [{ family: "Adhikari", side: "father", name: "y" }]);
  assert.equal(layoutTree(index, { focus: "mo", from: 1, to: 9, canAdd: true }).ghosts.length, 0, "nothing to add above someone else's person");
  assert.equal(indexFamily(mine).parents("mo").father, null, "without the other tree, only ours");
});

test("dates as people type them", () => {
  assert.deepEqual(parsePastDate("२०४२", "bs", "about"), { era: "bs", year: 2042, month: null, day: null, precision: "about" });
  assert.deepEqual(parsePastDate("1985-4-9", "ad", "exact"), { era: "ad", year: 1985, month: 4, day: 9, precision: "exact" });
  assert.equal(parsePastDate("  ", "ad", "exact"), null);
  assert.equal(parsePastDate("2042", "ad", "exact", 2026), "bad", "a BS year typed as AD");
  for (const bad of ["abc", "1985-13", "1985-1-40", "0"]) assert.equal(parsePastDate(bad, "ad", "exact"), "bad");
});
