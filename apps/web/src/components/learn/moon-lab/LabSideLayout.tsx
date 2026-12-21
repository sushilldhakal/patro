/**
 * A Learn page's text beside its Sun–Earth–Moon lab, laid out like the pages
 * with their own scene: the lab stays pinned (a sticky column on desktop, the
 * top half of the screen on phones, in a compact form) and plays the part the
 * reader has scrolled to; its live readout heads the text column.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import type { LabPage } from "@vedic-patro/domain/learn/lab-scenes";
import { MoonLabDiagram } from "./MoonLabDiagram";
import { LearnStage } from "@/components/learn/LearnStage";

/** The step for a reading position: the page's headings shared out evenly over the lab's steps. */
const stepOf = (heading: number, headings: number, steps: number) => Math.min(steps - 1, Math.floor((heading * steps) / Math.max(1, headings)));

export function LabSideLayout({ page, children }: { page: LabPage; children: ReactNode }) {
  const textCol = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [infoSlot, setInfoSlot] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = textCol.current;
    const steps = page.steps.length;
    if (!el || steps < 2) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const heads = [...el.querySelectorAll("h2, h3")];
        // The part being read: the last heading above the reading line — 40% down on desktop, just under the pinned scene on phones.
        const below = stage.current?.getBoundingClientRect().bottom ?? 0;
        const line = Math.max(window.innerHeight * 0.4, below + 48);
        let i = 0;
        heads.forEach((h, k) => {
          if (h.getBoundingClientRect().top < line) i = k;
        });
        setStep(stepOf(i, heads.length, steps));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [page]);

  return (
    <div className={cn(S.layout, "mt-5")}>
      <LearnStage ref={stage}>
        <MoonLabDiagram page={page} side stepRequest={step} infoSlot={infoSlot} />
      </LearnStage>
      <div className={S.textCol}>
        {/* The lab's live readout (phase, Sun and Moon places), kept out of the pinned scene. */}
        <div ref={setInfoSlot} className="[&>div]:mt-0" />
        <div ref={textCol} className="space-y-10">
          {children}
        </div>
      </div>
    </div>
  );
}
