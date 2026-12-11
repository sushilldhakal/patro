import type { Bi } from "@vedic-patro/domain/learn/article-schema";

/** A bilingual string in the reader's language. */
export type Pick = (v: Bi) => string;
/** Digits in the reader's script. */
export type Digits = (v: string | number) => string;
