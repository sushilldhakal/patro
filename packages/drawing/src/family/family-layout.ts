/**
 * Where a family tree's cards and lines go, for both apps. Couples always stand on one row,
 * husband left and wife right (a second wife on the husband's other side), their children under
 * the knot between them. The whole tree is laid out; the canvases draw only what is in sight, and
 * plain blocks when it is too small to read.
 */
import { familyRanks, isCarried, lineOf, lineParent, type FamilyIndex, type FamilyPerson } from "@vedic-patro/domain/family/family-tree";

export const CARD_W = 200;
export const CARD_H = 96;
/** Between a couple, where the marriage knot sits. */
const COUPLE_GAP = 24;
const SIBLING_GAP = 20;
/** Between two generations: room for the lines and a wife's "birth family" door. */
const ROW_GAP = 92;
const PAD = 20;
const TOP = 48;
export const KNOT = 22;
export const DOOR_H = 32;

/** The middle of a person's couple (or of their card), measured from the middle of their card. */
export function coupleShift(layout: FamilyLayout, id: string): number {
  const own = layout.cards.find((c) => c.id === id);
  if (!own) return 0;
  const beside = (by: number) => layout.cards.some((c) => c.y === own.y && Math.abs(c.x - own.x - by) < 1 && (c.asSpouse || own.asSpouse));
  const step = CARD_W + COUPLE_GAP;
  return beside(step) ? step / 2 : beside(-step) ? -step / 2 : 0;
}

export type FamilyCardBox = { id: string; x: number; y: number; asSpouse: boolean };
/** An empty place to fill: `relation` of `anchor`. */
export type FamilyGhostBox = { anchor: string; relation: "father" | "mother"; x: number; y: number };
/** A line as an SVG path, and the box it stays in. */
export type FamilyLineBox = { d: string; x1: number; y1: number; x2: number; y2: number };
/** The way to a married-in person's own family, above their card. */
export type FamilyDoorBox = { id: string; known: boolean; x: number; y: number };
export type FamilyLayout = {
  width: number;
  height: number;
  cards: FamilyCardBox[];
  ghosts: FamilyGhostBox[];
  doors: FamilyDoorBox[];
  knots: { x: number; y: number }[];
  lines: FamilyLineBox[];
  /** The rows, for the generation rail: `x` is where to look in each (the focus's own line). */
  rows: { generation: number; x: number; y: number }[];
};

/** A line from (x1, y1) down to (x2, y2), turning at `turn` with round corners. */
function elbow(x1: number, y1: number, x2: number, y2: number, turn: number): FamilyLineBox {
  const box = { x1: Math.min(x1, x2), y1, x2: Math.max(x1, x2), y2 };
  if (Math.abs(x1 - x2) < 1) return { d: `M${x1} ${y1}V${y2}`, ...box };
  const side = x2 > x1 ? 1 : -1;
  const r = Math.min(10, Math.abs(x2 - x1) / 2);
  return { d: `M${x1} ${y1}V${turn - r}Q${x1} ${turn} ${x1 + side * r} ${turn}H${x2 - side * r}Q${x2} ${turn} ${x2} ${turn + r}V${y2}`, ...box };
}

/** The short line between a couple. */
const tie = (x: number, y: number): FamilyLineBox => ({ d: `M${x} ${y}h${COUPLE_GAP}`, x1: x, y1: y, x2: x + COUPLE_GAP, y2: y });

type Family = { spouse: string | null; kids: Branch[] };
/**
 * A couple with everyone below them, measured from the middle of their own row: how far it reaches
 * left and right on each row, so branches tuck in beside each other instead of keeping whole columns.
 */
type Branch = { id: string; generation: number; row: string[]; families: Family[]; rowWidth: number; left: number[]; right: number[]; x: number };

/** Where a row's card `i` begins, from the row's middle. */
const cardStart = (b: Branch, i: number) => -b.rowWidth / 2 + i * (CARD_W + COUPLE_GAP);
/** The middle of a branch's own person's card, from the row's middle. */
const ownMiddle = (b: Branch) => cardStart(b, b.row.indexOf(b.id)) + CARD_W / 2;
/** Where a family's children hang from, from the row's middle: the knot, or the parent alone. */
function hangFrom(b: Branch, f: Family): number {
  if (!f.spouse) return ownMiddle(b);
  const i = b.row.indexOf(f.spouse);
  return i < b.row.indexOf(b.id) ? cardStart(b, i) + CARD_W + COUPLE_GAP / 2 : cardStart(b, i) - COUPLE_GAP / 2;
}

/** Sets the children's places under a branch, as close as no row overlaps, and the branch's reach. */
function pack(b: Branch): void {
  const left: number[] = [];
  const right: number[] = [];
  let gap = SIBLING_GAP;
  for (const f of b.families) {
    for (const kid of f.kids) {
      // A child more than one row down (a married-in family) lines up with the rows it reaches.
      const o = kid.generation - b.generation - 1;
      let x = 0;
      for (let d = 0; d < kid.left.length && d + o < right.length; d += 1) x = Math.max(x, right[d + o]! + gap - kid.left[d]!);
      if (!right.length) x = 0;
      kid.x = x;
      while (left.length < kid.left.length + o) {
        left.push(Infinity);
        right.push(-Infinity);
      }
      kid.left.forEach((l, d) => {
        left[d + o] = Math.min(left[d + o]!, x + l);
        right[d + o] = Math.max(right[d + o]!, x + kid.right[d]!);
      });
      gap = SIBLING_GAP;
    }
    if (f.kids.length) gap = SIBLING_GAP * 2;
  }
  // The couple stands over the middle of their children.
  const withKids = b.families.filter((f) => f.kids.length);
  let middle = 0;
  if (withKids.length) {
    const kids = withKids.flatMap((f) => f.kids);
    const first = kids[0]!;
    const last = kids[kids.length - 1]!;
    const hang = withKids.reduce((sum, f) => sum + hangFrom(b, f), 0) / withKids.length;
    middle = (first.x + ownMiddle(first) + last.x + ownMiddle(last)) / 2 - hang;
    for (const kid of kids) kid.x -= middle;
  }
  b.left = [-b.rowWidth / 2, ...left.map((l) => l - middle)];
  b.right = [b.rowWidth / 2, ...right.map((r) => r - middle)];
}

/**
 * The tree `focus` belongs to, from generation `from` to `to`: everyone who descends from that line.
 * `merged` draws every line of the tree side by side instead (families that married into each other).
 */
export function layoutTree(
  index: FamilyIndex,
  options: { focus: string; from: number; to: number; canAdd: boolean; merged?: boolean },
): FamilyLayout {
  const { to, canAdd } = options;
  const line = lineOf(index, options.focus);
  const ranks = options.merged ? familyRanks(index) : null;
  const rankOf = (id: string) => ranks?.get(id) ?? 1;
  // Everyone of the first chosen generation, so a range below the reader's own place shows too.
  const reached = new Set<string>();
  let tops = line.slice(0, 1);
  let from = Math.max(1, options.from);
  if (ranks) {
    // Every line starts here: whoever has no father drawn above them. Linked families sit next to each other.
    const starts = [...index.people.values()].filter((p) => !isCarried(index, p) && rankOf(p.id) >= from && !(p.father && rankOf(p.father) >= from));
    const roots = new Map<string, string>();
    const rootOf = (id: string): string => {
      const known = roots.get(id);
      if (known !== undefined) return known;
      const seen = new Set<string>();
      let at = id;
      for (let up = lineParent(index, at); up && !seen.has(at); up = lineParent(index, at)) {
        seen.add(at);
        at = up.id;
      }
      roots.set(id, at);
      return at;
    };
    // Marriages between lines, as each line's neighbours: a sparse graph, walked by edge, never every pair.
    const links = new Map<string, Map<string, number>>();
    const link = (a: string, b: string) => {
      if (a === b) return;
      const near = links.get(a) ?? new Map<string, number>();
      links.set(a, near.set(b, (near.get(b) ?? 0) + 1));
    };
    for (const p of index.people.values()) {
      const husband = index.spouses(p.id).find((s) => index.people.get(s)?.facts.sex === "m");
      if (isCarried(index, p) && p.father && husband) {
        link(rootOf(p.father), rootOf(husband));
        link(rootOf(husband), rootOf(p.father));
      }
    }
    const left = new Map(starts.map((p) => [p.id, p]));
    /** The starts still to place, by their line's root. */
    const byRoot = new Map<string, FamilyPerson[]>();
    for (const p of starts) byRoot.set(rootOf(p.id), [...(byRoot.get(rootOf(p.id)) ?? []), p]);
    const isStart = new Set(starts.map((p) => p.id));
    // First pick: the line most joined to all the starts; after that, the one most joined to those
    // already placed (kept as running sums instead of summed again for every candidate).
    const score = new Map(
      starts.map((q) => {
        let n = 0;
        for (const [r, count] of links.get(rootOf(q.id)) ?? []) if (isStart.has(r)) n += count;
        return [q.id, n];
      }),
    );
    const order: FamilyPerson[] = [];
    while (left.size) {
      let next: FamilyPerson | undefined;
      for (const p of left.values()) if (!next || score.get(p.id)! > score.get(next.id)!) next = p;
      if (!order.length) for (const q of starts) score.set(q.id, 0);
      order.push(next!);
      left.delete(next!.id);
      for (const [r, count] of links.get(rootOf(next!.id)) ?? []) {
        for (const q of byRoot.get(r) ?? []) if (left.has(q.id)) score.set(q.id, score.get(q.id)! + count);
      }
    }
    tops = order;
    from = tops.reduce((m, p) => Math.min(m, rankOf(p.id)), Infinity);
  } else {
    for (let g = 1; g < from; g += 1) {
      tops = tops.flatMap((p) => index.children(p.id)).filter((p) => !reached.has(p.id) && reached.add(p.id));
    }
  }
  /** Cousins who marry are reached twice: their children hang from the first place only. */
  const expanded = new Set<string>();

  const familiesOf = (p: FamilyPerson): { spouse: string | null; kids: FamilyPerson[] }[] => {
    const spouses = index.spouses(p.id);
    // A wife is drawn only beside her husband; the line from her own parents reaches her there.
    const kids = index.children(p.id).filter((k) => !ranks || !isCarried(index, k));
    const withSpouse = spouses.map((spouse) => ({ spouse: spouse as string | null, kids: kids.filter((k) => k.father === spouse || k.mother === spouse) }));
    const alone = kids.filter((k) => !spouses.some((s) => k.father === s || k.mother === s));
    return alone.length || !withSpouse.length ? [...withSpouse, { spouse: null, kids: alone }] : withSpouse;
  };

  const measure = (p: FamilyPerson, generation: number): Branch => {
    const all = familiesOf(p);
    const repeated = expanded.has(p.id) || all.some((f) => f.spouse && expanded.has(f.spouse));
    const show = !repeated && generation < to;
    if (show) expanded.add(p.id);
    const families = all.map((f): Family => {
      const kids = show ? f.kids.map((k) => measure(k, ranks ? rankOf(k.id) : generation + 1)) : [];
      return { spouse: f.spouse, kids };
    });
    const married = families.filter((f) => f.spouse);
    const alone = families.filter((f) => !f.spouse);
    // Husband left, wife right; a husband's second wife goes to his other side.
    const female = p.facts.sex === "f";
    const left = female ? married : married.length > 1 ? married.slice(0, 1) : [];
    const right = female ? [] : married.length > 1 ? married.slice(1) : married;
    const ordered = [...left, ...alone, ...right];
    const row = [...left.map((f) => f.spouse!), p.id, ...right.map((f) => f.spouse!)];
    const rowWidth = row.length * CARD_W + (row.length - 1) * COUPLE_GAP;
    const branch: Branch = { id: p.id, generation, row, families: ordered, rowWidth, left: [], right: [], x: 0 };
    pack(branch);
    return branch;
  };

  const out: FamilyLayout = { width: 0, height: 0, cards: [], ghosts: [], doors: [], knots: [], lines: [], rows: [] };
  // The tops stand side by side as if they were one unseen couple's children.
  const tree: Branch = { id: "", generation: from - 1, row: [""], families: [{ spouse: null, kids: tops.map((p) => measure(p, ranks ? rankOf(p.id) : from)) }], rowWidth: CARD_W, left: [], right: [], x: 0 };
  pack(tree);
  const root = tops[0];
  const ghost = root !== undefined && from === 1 && !lineParent(index, root.id) && canAdd && index.own(root.id);
  const firstRow = TOP + (ghost ? CARD_H + 48 : 0);
  const rowY = (generation: number) => firstRow + (generation - from) * (CARD_H + ROW_GAP);
  let deepest = from;

  /** Draws a branch whose row's middle is at `x`; returns the middle of its own person's card. */
  const place = (b: Branch, x: number): number => {
    deepest = Math.max(deepest, b.generation);
    const y = rowY(b.generation);
    const own = b.row.indexOf(b.id);
    b.row.forEach((id, i) => {
      const asSpouse = i !== own;
      const cardX = x + cardStart(b, i);
      out.cards.push({ id, x: cardX, y, asSpouse });
      // In a merged tree a wife whose parents are drawn is reached by their line; the door stays for the rest.
      if (asSpouse && (!ranks || lineParent(index, id) === null)) out.doors.push({ id, known: lineParent(index, id) !== null, x: cardX, y: y - DOOR_H - 6 });
      if (i > 0) {
        out.lines.push(tie(cardX - COUPLE_GAP, y + CARD_H / 2));
        out.knots.push({ x: cardX - COUPLE_GAP / 2, y: y + CARD_H / 2 });
      }
    });
    let turns = 0;
    for (const f of b.families) {
      if (!f.kids.length) continue;
      const fromX = x + hangFrom(b, f);
      const fromY = f.spouse ? y + CARD_H / 2 + KNOT / 2 : y + CARD_H;
      const turn = y + CARD_H + 18 + turns * 10;
      turns += 1;
      for (const kid of f.kids) out.lines.push(elbow(fromX, fromY, place(kid, x + kid.x), rowY(kid.generation), turn));
    }
    return x + ownMiddle(b);
  };

  const reachLeft = Math.min(...tree.left.slice(1));
  const reachRight = Math.max(...tree.right.slice(1));
  const middles = tree.families[0]!.kids.map((b) => place(b, PAD - reachLeft + b.x));
  if (ghost) {
    const middle = middles[0]!;
    out.ghosts.push({ anchor: root.id, relation: "father", x: middle - CARD_W / 2, y: TOP });
    out.lines.push(elbow(middle, TOP + CARD_H, middle, firstRow, firstRow));
  }
  if (ranks) {
    // A wife's own parents: a line down to her card, from their knot when both are a couple.
    const card = new Map(out.cards.map((c) => [c.id, c]));
    for (const w of out.cards) {
      if (!w.asSpouse) continue;
      const { father, mother } = index.parents(w.id);
      const f = father && card.get(father.id);
      if (!f) continue;
      const m = mother && card.get(mother.id);
      const couple = m && m.y === f.y && Math.abs(m.x - f.x) <= CARD_W + COUPLE_GAP + 1;
      const x1 = couple ? (f.x + m.x) / 2 + CARD_W / 2 : f.x + CARD_W / 2;
      const y1 = couple ? f.y + CARD_H / 2 + KNOT / 2 : f.y + CARD_H;
      out.lines.push(elbow(x1, y1, w.x + CARD_W / 2, w.y, w.y - 28));
    }
  }
  const at = new Map(out.cards.filter((c) => !c.asSpouse).map((c) => [c.id, c]));
  const firstAt = new Map<number, FamilyCardBox>();
  for (const c of out.cards) if (!firstAt.has(c.y)) firstAt.set(c.y, c);
  for (let g = from; g <= deepest; g += 1) {
    const own = line[g - 1];
    const card = (own && at.get(own.id)) || firstAt.get(rowY(g));
    out.rows.push({ generation: g, y: rowY(g), x: (card?.x ?? 0) + CARD_W / 2 });
  }
  out.width = reachRight - reachLeft + PAD * 2;
  out.height = rowY(deepest) + CARD_H + ROW_GAP;
  return out;
}

/** Generations above the person in {@link layoutBothSides}. */
export const BOTH_SIDES_UP = 3;

/** A person's ancestors on both sides: parents, grandparents and great-grandparents, each couple together. */
export function layoutBothSides(index: FamilyIndex, focus: string, canAdd: boolean): FamilyLayout {
  const couple = CARD_W * 2 + COUPLE_GAP;
  const topCouples = 2 ** (BOTH_SIDES_UP - 1);
  const full = topCouples * (couple + SIBLING_GAP * 2);
  const y = (up: number) => TOP + (BOTH_SIDES_UP - up) * (CARD_H + ROW_GAP - 24);
  const out: FamilyLayout = { width: full + PAD * 2, height: y(0) + CARD_H + ROW_GAP, cards: [], ghosts: [], doors: [], knots: [], lines: [], rows: [] };

  const parents = (childId: string, centre: number, up: number, childX: number) => {
    const { father, mother } = index.parents(childId);
    const span = full / 2 ** (up - 1);
    const at = { father: centre - (CARD_W + COUPLE_GAP) / 2, mother: centre + (CARD_W + COUPLE_GAP) / 2 };
    let drawn = false;
    for (const side of ["father", "mother"] as const) {
      const p = side === "father" ? father : mother;
      const x = at[side] - CARD_W / 2;
      if (p) {
        drawn = true;
        out.cards.push({ id: p.id, x, y: y(up), asSpouse: side === "mother" });
        if (up < BOTH_SIDES_UP) parents(p.id, centre + (side === "father" ? -1 : 1) * (span / 4), up + 1, at[side]);
        else if (lineParent(index, p.id)) out.doors.push({ id: p.id, known: true, x, y: y(up) - DOOR_H - 6 });
      } else if (canAdd && index.own(childId)) {
        drawn = true;
        out.ghosts.push({ anchor: childId, relation: side, x, y: y(up) });
      }
    }
    if (!drawn) return;
    const bothDrawn = (canAdd && index.own(childId)) || (father && mother);
    const fromX = bothDrawn ? centre : father ? at.father : at.mother;
    if (bothDrawn) {
      out.lines.push(tie(centre - COUPLE_GAP / 2, y(up) + CARD_H / 2));
      out.knots.push({ x: centre, y: y(up) + CARD_H / 2 });
    }
    out.lines.push(elbow(fromX, bothDrawn ? y(up) + CARD_H / 2 + KNOT / 2 : y(up) + CARD_H, childX, y(up - 1), y(up) + CARD_H + 32));
  };

  const middle = PAD + full / 2;
  out.cards.push({ id: focus, x: middle - CARD_W / 2, y: y(0), asSpouse: false });
  parents(focus, middle, 1, middle);
  for (let up = 0; up <= BOTH_SIDES_UP; up += 1) out.rows.push({ generation: up, y: y(up), x: middle });
  return out;
}
