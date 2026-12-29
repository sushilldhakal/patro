/**
 * The reading column of the sphere pages: intro, chapter nav, and each lesson
 * (lead, what is in the scene with its controls, a note, "why" panels, a
 * checkpoint, the part's full article and a next button).
 */
import { memo, type ReactNode, type RefObject } from "react";
import { ArrowDown } from "lucide-react";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import { tmChapterNav, tmChapterNavLabel, tmChapterTitle } from "@vedic-patro/design-tokens/classes/learn-classes";
import type { Bi } from "@vedic-patro/domain/learn/article-schema";
import type { MergedPage } from "@vedic-patro/domain/learn/merged-pages";
import { DATA_ARTICLES } from "@vedic-patro/domain/learn/articles/index";
import { SPHERE_UI, type SphereCheck } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { ArticleBody } from "@/lib/learn/article-render";
import { Checkpoint, type Digits, type Pick } from "./CelestialSphereBody";

/** `more`: other articles of the page read in full under this lesson (their own anchors). */
export type Lesson = { slug: string; part: string; more?: readonly string[]; stage: number; title: Bi; lead: Bi[]; look: Bi[]; note: Bi; check: SphereCheck };

const Prose = memo(function Prose({ slug }: { slug: string }) {
  const data = DATA_ARTICLES[slug];
  return data ? <ArticleBody article={data} hideSeeAlso /> : null;
});

export function LessonColumn({
  page,
  intro,
  lessons,
  parts,
  partLabel,
  stage,
  controls,
  why,
  whyOf,
  textCol,
  onGo,
  pick,
  digits,
}: {
  page: MergedPage;
  intro: Bi;
  lessons: readonly Lesson[];
  parts: readonly { part: string; title: Bi }[];
  partLabel: Bi;
  stage: number;
  controls: Record<number, ReactNode>;
  why: readonly { title: Bi; body: Bi }[];
  whyOf: Record<number, number[]>;
  textCol: RefObject<HTMLDivElement | null>;
  onGo: (i: number) => void;
  pick: Pick;
  digits: Digits;
}) {
  return (
    <div ref={textCol} className={S.textCol}>
      <p className={S.intro}>{pick(intro)}</p>
      <nav className={tmChapterNav} aria-label={pick(SPHERE_UI.progress)}>
        <span className={tmChapterNavLabel}>{pick(SPHERE_UI.progress)}</span>
        <ol>
          {lessons.map((sec, i) => (
            <li key={sec.slug}>
              <a href={`#${sec.slug}`} aria-current={stage === sec.stage ? "step" : undefined}>
                <span>{digits(i + 1)}</span>
                {pick(sec.title)}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {lessons.map((sec, i) => {
        const firstOfPart = lessons.findIndex((x) => x.part === sec.part) === i;
        const partIdx = parts.findIndex((p) => p.part === sec.part);
        const partTitle = page.parts.find((p) => p.slug === sec.part)?.title ?? parts[partIdx]!.title;
        const whys = whyOf[sec.stage] ?? [];
        return (
          <section key={sec.slug} id={sec.slug} className={S.section}>
            {firstOfPart ? (
              <p className={S.partLabel}>
                {pick(partLabel)} {digits(partIdx + 1)} · {pick(partTitle)}
              </p>
            ) : null}
            <h2 className={tmChapterTitle}>
              <span className={S.number}>{digits(String(i + 1).padStart(2, "0"))}</span>
              {pick(sec.title)}
            </h2>
            <div className={S.lead}>
              {sec.lead.map((p, k) => (
                <p key={k}>{pick(p)}</p>
              ))}
            </div>
            <div className={S.card}>
              <div className={S.cardTitle}>{pick(SPHERE_UI.inScene)}</div>
              <ul className={S.lookList}>
                {sec.look.map((l, k) => (
                  <li key={k}>• {pick(l)}</li>
                ))}
              </ul>
              <div className="mt-4 space-y-4">{controls[sec.stage]}</div>
            </div>
            <p className={S.note}>{pick(sec.note)}</p>
            {whys.length ? (
              <div className={S.whyGrid}>
                {whys.map((k) => (
                  <div key={k} className={S.whyCard}>
                    <h4>{pick(why[k]!.title)}</h4>
                    <p>{pick(why[k]!.body)}</p>
                  </div>
                ))}
              </div>
            ) : null}
            <Checkpoint check={sec.check} pick={pick} />
            {firstOfPart || sec.more ? (
              <details className={S.details}>
                <summary>{pick(SPHERE_UI.readMore)}</summary>
                <div className="mt-3">
                  {(sec.more ?? []).map((slug) => (
                    <div key={slug} id={slug} className="scroll-mt-24">
                      <Prose slug={slug} />
                    </div>
                  ))}
                  {firstOfPart ? <Prose slug={sec.part} /> : null}
                </div>
              </details>
            ) : null}
            {i < lessons.length - 1 ? (
              <button type="button" className={S.nextBtn} onClick={() => onGo(i + 1)}>
                <ArrowDown className="size-4" /> {pick(SPHERE_UI.next)}: {pick(lessons[i + 1]!.title)}
              </button>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
