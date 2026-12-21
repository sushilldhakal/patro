/** The words around a family tree: dates, birth order, and what went wrong. */
import type { InterpolationValues } from "@vedic-patro/i18n/runtime";
import { ApiError, isNetworkError } from "@vedic-patro/api-client";
import { birthRank, type FamilyIndex, type FamilyPerson, type PastDate, type PersonKind } from "@vedic-patro/domain/family/family-tree";

type T = (key: string, values?: InterpolationValues) => string;
type Digits = (value: string | number | null | undefined) => string;

/** "Around 1950 BS". */
export function pastDateLabel(date: PastDate, t: T, digits: Digits): string {
  const day = digits([date.year, date.month, date.day].filter((x) => x != null).join("-"));
  return t(`banshabali.date.${date.precision ?? "exact"}`, { date: t(`banshabali.date.${date.era}`, { date: day }) });
}

/** The line under a name: "1884 – 1951", "Born 1985", "Living". */
export function lifeLabel(p: FamilyPerson, t: T, digits: Digits): string {
  const { birth, death, died, unknown } = p.facts;
  if (p.hidden) return t("banshabali.living");
  if (unknown) return t("banshabali.name_not_known");
  const born = birth ? digits(birth.year) : null;
  if (died || !p.living) return born || death ? `${born ?? "?"} – ${death ? digits(death.year) : "?"}` : t("banshabali.unknown_year");
  if (born) return t("banshabali.born", { year: born });
  return t("banshabali.living");
}

export const personName = (p: FamilyPerson | null | undefined, t: T): string =>
  p?.hidden ? t("banshabali.living_person") : !p || p.facts.unknown ? t("banshabali.unknown_person") : p.facts.name;

const RANKS = ["first", "second", "third", "fourth"] as const;

/** Eldest, second … youngest, in the words for brothers or for sisters. */
export function rankLabel(index: FamilyIndex, p: FamilyPerson, t: T, digits: Digits): string | null {
  const rank = birthRank(index, p.id);
  if (rank === null) return null;
  const sex = p.facts.sex === "f" ? "f" : "m";
  if (rank === -1) return t(`banshabali.rank.${sex}.last`);
  return RANKS[rank] ? t(`banshabali.rank.${sex}.${RANKS[rank]}`) : t("banshabali.rank.nth", { n: digits(rank + 1) });
}

export const KIND_SYMBOL: Record<PersonKind, string> = { male: "♂", daughter: "♀", "married-in": "⚭", deceased: "✿" };

const KNOWN = new Set([
  "person_missing",
  "parent_exists",
  "own_ancestor",
  "wrong_sex",
  "already_related",
  "parent_needed",
  "not_empty",
  "tree_full",
  "name_required",
  "bad_date",
  "too_long",
  "too_many_trees",
  "too_many_invites",
  "changed_since",
  "last_owner",
  "not_allowed",
  "invite_invalid",
  "removed_from_tree",
  "source_needed",
  "file_too_big",
  "file_type",
  "too_many_files",
  "storage_off",
  "not_living",
  "too_young",
  "already_claimed",
  "already_linked",
  "same_tree",
]);

export function familyError(error: unknown, t: T): string {
  if (isNetworkError(error)) return t("banshabali.errors.offline");
  const code = error instanceof ApiError ? error.detail : undefined;
  return t(`banshabali.errors.${code && KNOWN.has(code) ? code : "other"}`);
}
