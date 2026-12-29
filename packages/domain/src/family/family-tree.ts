/**
 * Banshabali: the family tree as both apps read it. The server keeps the rules for changing it
 * (apps/rust/crates/accounts/src/family/tree.rs); this only reads: who is whose parent, which
 * generation, where each line begins, and how a change still waiting for approval would look.
 */

import { toAsciiDigits } from "../identity/birth-date";

export type Sex = "m" | "f" | "u";
export type DatePrecision = "exact" | "about" | "before" | "after";

/** A historical date: a year, then a month and day when known. */
export type PastDate = { era: "bs" | "ad"; year: number; month?: number | null; day?: number | null; precision?: DatePrecision };

/** How sure the family is of a fact. */
export type FactMark = "reported" | "verified" | "estimated" | "disputed";
/** The facts that can be marked; a source supports these, or `person` as a whole. */
export const MARKED = ["name", "birth", "death", "father", "mother", "thar"] as const;
export type MarkedFact = (typeof MARKED)[number];

export type FamilyFacts = {
  name: string;
  other_names: string;
  sex: Sex;
  birth: PastDate | null;
  died: boolean;
  death: PastDate | null;
  /** Family name at birth: a married woman keeps hers. */
  thar: string;
  gotra: string;
  birthplace: string;
  occupation: string;
  education: string;
  notes: string;
  /** A place kept for someone whose name is not known. */
  unknown: boolean;
  marks?: Partial<Record<MarkedFact, FactMark>>;
};

export const EMPTY_FACTS: FamilyFacts = {
  name: "",
  other_names: "",
  sex: "u",
  birth: null,
  died: false,
  death: null,
  thar: "",
  gotra: "",
  birthplace: "",
  occupation: "",
  education: "",
  notes: "",
  unknown: false,
};

export type FamilyPerson = {
  id: string;
  father: string | null;
  mother: string | null;
  /** Place among brothers and sisters, eldest first. */
  order: number;
  version: number;
  living: boolean;
  /** A living person whose details an outsider does not see. */
  hidden?: boolean;
  facts: FamilyFacts;
  /** Read from a connected family's tree, which keeps it. */
  from?: { tree: string; name: string };
};

/** `guest`: a visitor to a public tree. `linked`: a member of a connected family. */
export type FamilyRole = "owner" | "reviewer" | "contributor" | "viewer" | "guest" | "linked";
export type FamilyRelation = "root" | "father" | "mother" | "spouse" | "child" | "sibling";

export type FamilyOp =
  | {
      kind: "add";
      id?: string;
      relation: FamilyRelation;
      anchor?: string | null;
      other_parent?: string | null;
      shares?: "father" | "mother" | null;
      existing?: string | null;
      /** A new husband or wife's children with the anchor. */
      parent_of?: string[];
      facts?: FamilyFacts;
      order?: number | null;
    }
  | { kind: "edit"; person: string; facts: FamilyFacts; order?: number | null }
  | { kind: "unlink"; person: string; parent: "father" | "mother" }
  | { kind: "unspouse"; person: string; spouse: string }
  | { kind: "remove"; person: string };

export type FamilyChange = {
  id: string;
  by: string;
  mine: boolean;
  op: FamilyOp;
  title: string;
  note: string;
  status: "pending" | "approved" | "rejected" | "undone";
  reviewer: string | null;
  reason: string | null;
  created_at: string;
  decided_at: string | null;
};

export type FamilyMember = { id: string; name: string; role: FamilyRole; person: string | null; me: boolean; notices?: boolean };
export type FamilyClaim = { id: string; person: string; note: string; by: string; mine: boolean };
/** A connected family: the people both trees hold. */
export type FamilyLink = { id: string; tree: string; name: string; pairs: { mine: string; theirs: string }[] };
export type FamilyDetails = { name: string; thar: string; gotra: string; kuldevata: string; multhalo: string };

export type FamilyTreeData = FamilyDetails & {
  id: string;
  role: FamilyRole;
  my_person: string | null;
  people: FamilyPerson[];
  unions: { a: string; b: string; position: number }[];
  pending: FamilyChange[];
  members: FamilyMember[];
  visibility: "private" | "requested" | "public" | "suspended";
  discoverable: boolean;
  /** Portrait paths by person. */
  portraits: Record<string, string>;
  /** Files and sources waiting. */
  waiting_evidence: number;
  claims: FamilyClaim[];
  links: FamilyLink[];
};

/** A tree ready to read: lookups by id, and which people only exist in waiting changes. */
export type FamilyIndex = {
  people: ReadonlyMap<string, FamilyPerson>;
  /** Ids a waiting change adds, edits or removes. */
  waiting: ReadonlySet<string>;
  spouses(id: string): string[];
  children(id: string): FamilyPerson[];
  /** Whether the reader's own family keeps this person (not a connected one's, nor a hidden one). */
  own(id: string): boolean;
  /** What connected families record differently about someone both hold. */
  disagreements(id: string): { family: string; side: "father" | "mother"; name: string }[];
  portrait(id: string): string | null;
  /** The recorded father and mother, when they are in the tree. */
  parents(id: string): { father: FamilyPerson | null; mother: FamilyPerson | null };
};

/**
 * Reads a tree; the changes the reader may see waiting are drawn in, marked. Connected families'
 * trees continue it: someone both hold is one person, whose own family's record stands, and their
 * people are added under `tree:id`.
 */
export function indexFamily(data: FamilyTreeData, linked: readonly FamilyTreeData[] = []): FamilyIndex {
  const people = new Map(data.people.map((p) => [p.id, p]));
  const unions = data.unions.map((u) => ({ ...u }));
  const portraits = new Map(Object.entries(data.portraits ?? {}));
  const differs = new Map<string, { family: string; side: "father" | "mother"; name: string }[]>();
  for (const link of data.links ?? []) {
    const other = linked.find((t) => t.id === link.tree);
    if (!other) continue;
    const ours = new Map(link.pairs.filter((p) => people.has(p.mine)).map((p) => [p.theirs, p.mine]));
    const at = (id: string) => ours.get(id) ?? `${other.id}:${id}`;
    const theirs = new Map(other.people.map((p) => [p.id, p]));
    for (const p of other.people) {
      const id = at(p.id);
      const [father, mother] = [p.father && at(p.father), p.mother && at(p.mother)];
      const mine = people.get(id);
      if (!mine || !ours.has(p.id)) {
        people.set(id, { ...p, id, father, mother, version: -1, from: { tree: other.id, name: other.name } });
        const picture = other.portraits?.[p.id];
        if (picture) portraits.set(id, picture);
        continue;
      }
      for (const [side, up] of [["father", p.father], ["mother", p.mother]] as const) {
        const there = up ? theirs.get(up) : undefined;
        if (!up || !mine[side] || at(up) === mine[side] || !there || there.hidden || there.facts.unknown) continue;
        differs.set(id, [...(differs.get(id) ?? []), { family: other.name, side, name: there.facts.name }]);
      }
      people.set(id, { ...mine, father: mine.father ?? father, mother: mine.mother ?? mother });
    }
    for (const u of other.unions) {
      const [a, b] = [at(u.a), at(u.b)];
      if (!unions.some((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a))) unions.push({ a, b, position: u.position + 500 });
    }
  }
  const waiting = new Set<string>();
  const marry = (a: string, b: string) => {
    if (!unions.some((u) => (u.a === a && u.b === b) || (u.a === b && u.b === a))) unions.push({ a, b, position: unions.length + 1000 });
  };
  const link = (childId: string, father: string | null | undefined, mother: string | null | undefined) => {
    const child = people.get(childId);
    if (!child) return;
    const next = { ...child, father: child.father ?? father ?? null, mother: child.mother ?? mother ?? null };
    people.set(childId, next);
    if (next.father && next.mother) marry(next.father, next.mother);
  };
  for (const { op } of data.pending) {
    if (op.kind !== "add") {
      if (people.has(op.person)) waiting.add(op.person);
      continue;
    }
    const id = op.existing ?? op.id;
    const anchor = op.anchor ? people.get(op.anchor) : undefined;
    if (!id || (op.relation !== "root" && !anchor)) continue;
    if (!people.has(id)) {
      const facts = { ...EMPTY_FACTS, ...op.facts };
      if (op.relation === "father") facts.sex = "m";
      if (op.relation === "mother") facts.sex = "f";
      people.set(id, { id, father: null, mother: null, order: op.order ?? 99, version: 0, living: !facts.died, facts });
    }
    waiting.add(id);
    if (!anchor) continue;
    if (op.relation === "father") link(anchor.id, id, null);
    else if (op.relation === "mother") link(anchor.id, null, id);
    else if (op.relation === "spouse") {
      marry(anchor.id, id);
      for (const child of op.parent_of ?? []) link(child, anchor.facts.sex === "f" ? id : null, anchor.facts.sex === "f" ? null : id);
    }
    else if (op.relation === "child") {
      if (anchor.facts.sex === "f") link(id, op.other_parent, anchor.id);
      else link(id, anchor.id, op.other_parent);
    } else if (op.relation === "sibling") {
      link(id, op.shares === "mother" ? null : anchor.father, op.shares === "father" ? null : anchor.mother);
    }
  }
  const childrenOf = new Map<string, FamilyPerson[]>();
  for (const p of people.values()) {
    for (const up of new Set([p.father, p.mother])) if (up) childrenOf.set(up, [...(childrenOf.get(up) ?? []), p]);
  }
  for (const list of childrenOf.values()) list.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  const spousesOf = new Map<string, { id: string; position: number }[]>();
  for (const { a, b, position } of unions) {
    if (!people.has(a) || !people.has(b)) continue;
    spousesOf.set(a, [...(spousesOf.get(a) ?? []), { id: b, position }]);
    spousesOf.set(b, [...(spousesOf.get(b) ?? []), { id: a, position }]);
  }
  for (const list of spousesOf.values()) list.sort((a, b) => a.position - b.position);
  return {
    people,
    waiting,
    own: (id) => {
      const p = people.get(id);
      return p !== undefined && !p.from && !p.hidden;
    },
    disagreements: (id) => differs.get(id) ?? [],
    portrait: (id) => portraits.get(id) ?? null,
    spouses: (id) => (spousesOf.get(id) ?? []).map((s) => s.id),
    children: (id) => childrenOf.get(id) ?? [],
    parents: (id) => {
      const p = people.get(id);
      return { father: (p?.father && people.get(p.father)) || null, mother: (p?.mother && people.get(p.mother)) || null };
    },
  };
}

/** The parent a person's line goes up through: the father, else the mother. */
export function lineParent(index: FamilyIndex, id: string): FamilyPerson | null {
  const { father, mother } = index.parents(id);
  return father ?? mother;
}

/**
 * Whose place in the tree a person is drawn at: their own, or their spouse's when only the
 * spouse's line is recorded (a married-in wife stands beside her husband).
 */
export function standsWith(index: FamilyIndex, id: string): string {
  if (lineParent(index, id)) return id;
  const spouses = index.spouses(id);
  const joined = spouses.find((s) => lineParent(index, s));
  if (joined) return joined;
  return index.people.get(id)?.facts.sex === "f" ? (spouses[0] ?? id) : id;
}

/** A person's line, the earliest known ancestor first. */
export function lineOf(index: FamilyIndex, id: string): FamilyPerson[] {
  const out: FamilyPerson[] = [];
  const seen = new Set<string>();
  let at: FamilyPerson | null | undefined = index.people.get(standsWith(index, id));
  while (at && !seen.has(at.id)) {
    seen.add(at.id);
    out.unshift(at);
    at = lineParent(index, at.id);
  }
  return out;
}

/** The generation, counted from the earliest ancestor known on that line today. */
export const generationOf = (index: FamilyIndex, id: string): number => Math.max(1, lineOf(index, id).length);

/** Where a person's line begins; two people share a line when this is the same. */
export const lineRoot = (index: FamilyIndex, id: string): string => lineOf(index, id)[0]?.id ?? id;

/** The deepest generation drawn under the line `id` belongs to. */
export function deepestGeneration(index: FamilyIndex, id: string): number {
  const seen = new Set<string>();
  let depth = 0;
  let row = [lineRoot(index, id)];
  while (row.length) {
    depth += 1;
    const next: string[] = [];
    for (const p of row) {
      if (seen.has(p)) continue;
      seen.add(p);
      next.push(...index.children(p).map((c) => c.id));
    }
    row = next;
  }
  return depth;
}

/** How someone belongs to the line they are drawn in, for the card's colour and symbol. */
export type PersonKind = "male" | "daughter" | "married-in" | "deceased";
export function personKind(index: FamilyIndex, id: string, asSpouse: boolean): PersonKind {
  const p = index.people.get(id);
  if (!p || (!p.living && !p.facts.unknown) || p.facts.unknown) return "deceased";
  if (asSpouse) return "married-in";
  if (p.facts.sex === "f") return lineParent(index, id) ? "daughter" : "married-in";
  return "male";
}

/**
 * Birth order among brothers (or among sisters): 0 eldest, 1, 2, 3 …, and -1 the youngest. Null
 * when there is nobody to rank against.
 */
export function birthRank(index: FamilyIndex, id: string): number | null {
  const p = index.people.get(id);
  const up = p && lineParent(index, id);
  if (!p || !up || p.facts.unknown || p.facts.sex === "u") return null;
  const same = index.children(up.id).filter((c) => c.facts.sex === p.facts.sex);
  if (same.length < 2) return null;
  const i = same.findIndex((c) => c.id === id);
  return i === same.length - 1 ? -1 : i;
}

/** One family line that reaches a person: who it enters through, and where it begins. */
export type FamilyLine = {
  /** The person whose father-to-father line this is (the reader, their mother, …). */
  from: FamilyPerson;
  /** The earliest known person on it. */
  earliest: FamilyPerson;
  generations: number;
  /** The steps from the reader to `from`. */
  path: ("father" | "mother")[];
};

/** How far up a line through a mother is followed. */
const MAX_PATH = 8;

/** Every family line that reaches `id`, the nearest first. */
export function familyLines(index: FamilyIndex, id: string): FamilyLine[] {
  const out: FamilyLine[] = [];
  const queue: { from: string; path: ("father" | "mother")[] }[] = [{ from: id, path: [] }];
  const seen = new Set<string>();
  for (let next = queue.shift(); next; next = queue.shift()) {
    const from = index.people.get(next.from);
    if (!from || seen.has(from.id)) continue;
    seen.add(from.id);
    let earliest = from;
    let generations = 1;
    const walked = new Set([from.id]);
    const path = [...next.path];
    for (let at: FamilyPerson | null = from; at; ) {
      const { father, mother }: { father: FamilyPerson | null; mother: FamilyPerson | null } = index.parents(at.id);
      if (mother && !mother.facts.unknown && path.length < MAX_PATH) queue.push({ from: mother.id, path: [...path, "mother"] });
      if (!father || walked.has(father.id)) break;
      walked.add(father.id);
      path.push("father");
      earliest = father;
      generations += 1;
      at = father;
    }
    out.push({ from, earliest, generations, path: next.path });
  }
  return out.sort((a, b) => a.path.length - b.path.length);
}

/** People whose name (or other names) holds `query`, in the tree's order. */
export function searchFamily(index: FamilyIndex, query: string): FamilyPerson[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return [...index.people.values()].filter((p) => `${p.facts.name} ${p.facts.other_names}`.toLowerCase().includes(q));
}

/** Reads what someone typed for a year, a year and month, or a full date ("२०४२", "1985-4-9"); "bad" when it is not one. */
export function parsePastDate(text: string, era: PastDate["era"], precision: DatePrecision, thisYear = new Date().getFullYear()): PastDate | null | "bad" {
  const ascii = toAsciiDigits(text).trim();
  if (!ascii) return null;
  const m = /^(\d{1,4})(?:[-/. ](\d{1,2})(?:[-/. ](\d{1,2}))?)?$/.exec(ascii);
  if (!m) return "bad";
  const [year, month, day] = [Number(m[1]), m[2] ? Number(m[2]) : null, m[3] ? Number(m[3]) : null];
  // Bikram Sambat runs 56 or 57 years ahead; nobody is recorded from the future.
  if (year < 1 || year > thisYear + (era === "bs" ? 57 : 0) || (month !== null && (month < 1 || month > 12)) || (day !== null && (day < 1 || day > 32))) return "bad";
  return { era, year, month, day, precision };
}

/** A date as typed back: `1985-4-9`. */
export const pastDateText = (d: PastDate | null): string => (d ? [d.year, d.month, d.day].filter((x) => x != null).join("-") : "");

/** A wife is drawn once, beside her husband; her own family reaches her by a line. */
export const isCarried = (index: FamilyIndex, p: FamilyPerson): boolean => p.facts.sex === "f" && index.spouses(p.id).some((s) => index.people.get(s)?.facts.sex === "m");

/**
 * The row of every person in one merged tree of several families. A couple shares a row, a child sits
 * below both parents' rows, and each couple sits as low as its children allow, so every line runs down.
 */
const ranksCache = new WeakMap<FamilyIndex, Map<string, number>>();
/** Units moved in total while shortening lines, at most. */
const SHORTEN_BUDGET = 400_000;

export function familyRanks(index: FamilyIndex): Map<string, number> {
  // The page and the layout both ask for the same index: work it out once.
  let cached = ranksCache.get(index);
  if (!cached) ranksCache.set(index, (cached = computeRanks(index)));
  return cached;
}

function computeRanks(index: FamilyIndex): Map<string, number> {
  const unit = new Map<string, string>();
  for (const id of index.people.keys()) unit.set(id, id);
  const find = (id: string): string => {
    let at = id;
    while (unit.get(at) !== at) at = unit.get(at)!;
    // Path compression: later finds on this chain are one step.
    for (let next = id; next !== at; ) {
      const up = unit.get(next)!;
      unit.set(next, at);
      next = up;
    }
    return at;
  };
  for (const id of index.people.keys()) for (const s of index.spouses(id)) if (index.people.has(s)) unit.set(find(s), find(id));
  const rank = new Map<string, number>();
  for (const id of index.people.keys()) rank.set(find(id), 1);
  const parentsOf = (id: string) => {
    const { father, mother } = index.parents(id);
    return [father, mother].flatMap((p) => (p ? [find(p.id)] : []));
  };
  const cap = index.people.size + 2;
  // Highest first: every child below its parents.
  for (let pass = 0, changed = true; changed && pass < cap; pass += 1) {
    changed = false;
    for (const id of index.people.keys()) {
      const mine = find(id);
      for (const up of parentsOf(id)) {
        if (up !== mine && rank.get(up)! >= rank.get(mine)!) {
          rank.set(mine, rank.get(up)! + 1);
          changed = true;
        }
      }
    }
  }
  // Then shorten the lines: move a family, with every family tied tightly to it, one row at a time while
  // that makes the parent-to-child lines shorter in total. Families married into each other end up level
  // instead of one hanging high above the other.
  const edges: [string, string][] = [];
  for (const id of index.people.keys()) for (const up of parentsOf(id)) if (up !== find(id)) edges.push([up, find(id)]);
  const units = [...rank.keys()];
  // Each unit's lines, both ways (a line twice when father and mother are one unit, as in `edges`).
  const childrenOf = new Map<string, string[]>();
  const parentsOfUnit = new Map<string, string[]>();
  for (const [up, down] of edges) {
    childrenOf.set(up, [...(childrenOf.get(up) ?? []), down]);
    parentsOfUnit.set(down, [...(parentsOfUnit.get(down) ?? []), up]);
  }
  // Every step keeps each child below its parents, so stopping early only leaves some lines longer.
  // shortcut: a fixed work budget (a few hundred people finish well inside it; thousands stop
  // polishing after ~1 s instead of freezing the page), upgrade to a proper layered layout if huge trees matter.
  let work = 0;
  for (let pass = 0, improved = true; improved && pass < cap * 4 && work < SHORTEN_BUDGET; pass += 1) {
    improved = false;
    for (const start of units) {
      if (work >= SHORTEN_BUDGET) break;
      for (const dir of [1, -1]) {
        // Everything that must move too: a child exactly one row below (going down), a parent exactly one row above (going up).
        const moving = new Set([start]);
        for (const u of moving) {
          work += 1;
          for (const to of (dir === 1 ? childrenOf : parentsOfUnit).get(u) ?? []) {
            if (!moving.has(to) && Math.abs(rank.get(to)! - rank.get(u)!) === 1) moving.add(to);
          }
        }
        // Only lines with one end moving change length. Down: lines into the moving set lengthen,
        // lines out of it shorten; going up it is the other way round.
        let change = 0;
        for (const u of moving) {
          for (const down of childrenOf.get(u) ?? []) if (!moving.has(down)) change -= dir;
          for (const up of parentsOfUnit.get(u) ?? []) if (!moving.has(up)) change += dir;
        }
        // A line's first ancestor sliding down at no cost brings it next to the family it marries into.
        if (change < 0 || (change === 0 && dir === 1 && !parentsOfUnit.has(start))) {
          for (const u of moving) rank.set(u, rank.get(u)! + dir);
          improved = true;
        }
      }
    }
  }
  const lowest = Math.min(...rank.values());
  for (const [u, r] of rank) rank.set(u, r - lowest + 1);
  return new Map([...index.people.keys()].map((id) => [id, rank.get(find(id))!]));
}
