/** Text forms the sidereal-vs-tropical lessons share. */
import { RASHIS } from "@vedic-patro/domain/learn/rashi-zodiac";
import { divisionOf } from "@vedic-patro/domain/learn/ayanamsha-lab";
import { AYAN_UI as U } from "@vedic-patro/domain/learn/ayanamsha-lab-copy";
import { formatDms } from "@vedic-patro/domain/learn/celestial-sphere";
import { NAKSHATRA_NAMES, NAKSHATRA_NAMES_NE } from "@vedic-patro/domain/panchanga/engine/tables.generated";
import type { Digits, Pick } from "./text";
import type { ArticleData } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import type { AyanStage } from "@vedic-patro/domain/learn/ayanamsha-lab-copy";

/** One article section, read as its own lesson. */
export type Section = { slug: string; part: number; stage: AyanStage; article: ArticleData; offset: number };

export const rashiName = (k: number, pick: Pick) => `${RASHIS[k]!.glyph} ${pick({ ne: RASHIS[k]!.ne, en: RASHIS[k]!.en })}`;
export const nakName = (k: number, pick: Pick) => pick({ ne: NAKSHATRA_NAMES_NE[k]!, en: NAKSHATRA_NAMES[k]! });
/** "15° 12′ 30″ ♓ Meena" style: degrees inside the rashi, then the rashi. */
export const inRashi = (lon: number, pick: Pick, digits: Digits) => {
  const d = divisionOf(lon);
  return `${digits(formatDms(d.degInRashi, false))} ${rashiName(d.rashi, pick)}`;
};
/** An astronomical year as CE/BCE. */
export const yearText = (y: number, pick: Pick, digits: Digits) => (y <= 0 ? `${digits(1 - y)} ${pick(U.bce)}` : `${digits(y)} ${pick(U.ce)}`);

export function sectionsOf(page: MergedPage): Section[] {
  const out: Section[] = [];
  page.parts.forEach((p, part) => {
    const a = DATA_ARTICLES[p.slug];
    if (!a) return;
    a.sections.forEach((sec, i) => {
      out.push({
        slug: `${p.slug}-${i + 1}`,
        part,
        stage: (out.length + 1) as AyanStage,
        offset: i,
        article: { ...a, sections: [{ ...sec, blocks: sec.blocks.filter((bl) => !(bl.kind === "diagram" && REPLACED.has(bl.id))) }] } as ArticleData,
      });
    });
  });
  return out;
}

/** Static diagrams the 3D view and its cards replace. */
export const REPLACED = new Set(["precession-cone", "ayanamsha-wheel"]);
