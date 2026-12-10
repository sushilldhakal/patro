import { SuryaSiddhantaHistory } from "@/components/learn/SuryaSiddhantaHistory";
import { ArticleBody } from "./article-render";
import { CelestialSphereBody } from "@/components/learn/celestial-sphere/CelestialSphereBody";
import { SkyRotationBody } from "@/components/learn/sky-rotation/SkyRotationBody";
import { SeasonsBody } from "@/components/learn/seasons/SeasonsBody";
import { SolarYearBody } from "@/components/learn/solar-year/SolarYearBody";
import { RashiBody } from "@/components/learn/rashi/RashiBody";
import { AyanamshaBody } from "@/components/learn/ayanamsha/AyanamshaBody";
import { SankrantiBody } from "@/components/learn/sankranti/SankrantiBody";
import { BaisakhBody } from "@/components/learn/sankranti/BaisakhBody";
import { LunarMonthBody } from "@/components/learn/lunar/LunarMonthBody";
import { ScenePage } from "@/components/learn/lunar/ScenePage";
import { PanchangaBody } from "@/components/learn/lunar/PanchangaBody";
import { SCENE_PAGES } from "@/lib/learn/scene-pages";
import { MERGED_BY_SLUG, type MergedPage } from "./merged-pages";
import { useLocale } from "@/i18n/locale";
import { tmChapter, tmChapterNav, tmChapterNavLabel, tmChapterTitle } from "@/lib/learn-classes";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import {
  adjacentTopicMetas,
  LEARN_CATEGORIES,
  LEARN_TOPIC_METAS,
  type LearnCategory,
  type LearnTopicMeta,
} from "./learn-topics-meta";

import { tFor, lazyList } from "@vedic-patro/i18n/runtime";
export type { LearnCategory, LearnTopicMeta };
export { LEARN_CATEGORIES, LEARN_TOPIC_METAS };

export function topicsInCategory(categoryId: string): LearnTopic[] {
  return LEARN_TOPICS.filter((t) => t.category === categoryId);
}

export interface LearnTopic extends LearnTopicMeta {
  Content: () => React.ReactNode;
}

/**
 * Article bodies that are still React components rather than data.
 *
 * The history chapter keeps its own layout (sticky contents list on desktop, an
 * accordion on phones) over the shared history data; every other chapter is data.
 * A slug found here wins over a data article.
 */
const COMPONENT_CONTENT_BY_SLUG: Record<string, () => React.ReactNode> = {
  history: SuryaSiddhantaHistory,
};

/** One former article, however it happens to be written. */
function partBody(slug: string, offset: number): { node: React.ReactNode; sections: number } {
  const component = COMPONENT_CONTENT_BY_SLUG[slug];
  if (component) {
    const C = component;
    return { node: <C />, sections: 0 };
  }
  const data = DATA_ARTICLES[slug];
  if (data) {
    return {
      node: <ArticleBody article={data} sectionOffset={offset} hideSeeAlso />,
      sections: data.sections.length,
    };
  }
  return { node: null, sections: 0 };
}

/**
 * A merged page: several former articles on one scroll, each under a chapter
 * heading with an anchor, preceded by a jump list.
 *
 * Section numbers run continuously across the data-written chapters, which is
 * what stops a long page reading as a pile of separate articles that each
 * restart at ०१. The hand-written chapters carry their own kickers and are
 * left alone — they sit under their chapter heading, which scopes them.
 */
function MergedBody({ page }: { page: MergedPage }) {
  const { lang } = useLocale();
  // Section numbers run continuously across chapters, so each chapter's
  // offset depends on every one before it — threaded through `reduce`
  // rather than an outer counter mutated as the map runs.
  const { chapters } = page.parts.reduce<{
    chapters: { part: MergedPage["parts"][number]; node: React.ReactNode }[];
    offset: number;
  }>(
    (acc, part) => {
      const { node, sections } = partBody(part.slug, acc.offset);
      return {
        chapters: [...acc.chapters, { part, node }],
        offset: acc.offset + sections,
      };
    },
    { chapters: [], offset: 0 },
  );

  return (
    <>
      <nav className={tmChapterNav} aria-label={tFor(lang, "ui.learn.on_this_page")}>
        <span className={tmChapterNavLabel}>
          {tFor(lang, "ui.learn.on_this_page")}
        </span>
        <ol>
          {chapters.map(({ part }, i) => (
            <li key={part.slug}>
              <a href={`#${part.slug}`}>
                <span>{toNepaliIndex(lang, i + 1)}</span>
                {lang === "en" ? part.title.en : part.title.ne}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {chapters.map(({ part, node }) => (
        <section key={part.slug} id={part.slug} className={tmChapter}>
          <h2 className={tmChapterTitle}>{lang === "en" ? part.title.en : part.title.ne}</h2>
          {node}
        </section>
      ))}
    </>
  );
}

const NE_DIGITS = lazyList("ne", "ui.learn.x_d8148326");
const toNepaliIndex = (lang: string, n: number) =>
  lang === "en" ? String(n) : String(n).replace(/\d/g, (d) => NE_DIGITS[Number(d)]!);

function contentForSlug(slug: string): () => React.ReactNode {
  const merged = MERGED_BY_SLUG[slug];
  // The celestial-sphere chapters are taught beside one interactive 3D sphere.
  if (merged && slug === "celestial-sphere") return () => <CelestialSphereBody page={merged} />;
  // Earth's rotation and the turning sky share one 3D sphere (the day articles read under its lessons).
  if (merged && slug === "earth-rotation-day") return () => <SkyRotationBody page={merged} />;
  if (merged && slug === "why-seasons") return () => <SeasonsBody page={merged} />;
  if (merged && slug === "sayana-nirayana-year") return () => <SolarYearBody page={merged} />;
  if (slug === "rashi") return () => <RashiBody />;
  if (merged && slug === "sidereal-vs-tropical") return () => <AyanamshaBody page={merged} />;
  if (merged && slug === "sankranti") return () => <SankrantiBody page={merged} />;
  if (merged && slug === "year-begins-baisakh") return () => <BaisakhBody page={merged} />;
  if (merged && slug === "lunar-month") return () => <LunarMonthBody page={merged} />;
  if (merged && slug === "what-is-panchang") return () => <PanchangaBody page={merged} />;
  const kind = SCENE_PAGES[slug];
  if (kind) return () => <ScenePage slug={slug} merged={merged} kind={kind} />;
  if (merged) return () => <MergedBody page={merged} />;

  const component = COMPONENT_CONTENT_BY_SLUG[slug];
  if (component) return component;

  const data = DATA_ARTICLES[slug];
  if (data) return () => <ArticleBody article={data} />;

  return () => null;
}

export const LEARN_TOPICS: LearnTopic[] = LEARN_TOPIC_METAS.map((meta) => ({
  ...meta,
  Content: contentForSlug(meta.slug),
}));

export const LEARN_TOPICS_BY_SLUG: Record<string, LearnTopic> = Object.fromEntries(
  LEARN_TOPICS.map((t) => [t.slug, t]),
);

export function adjacentTopics(slug: string): {
  prev: LearnTopic | null;
  next: LearnTopic | null;
} {
  const { prev, next } = adjacentTopicMetas(slug);
  return {
    prev: prev ? LEARN_TOPICS_BY_SLUG[prev.slug] ?? null : null,
    next: next ? LEARN_TOPICS_BY_SLUG[next.slug] ?? null : null,
  };
}
