/**
 * A Learn page's text beside its Sun–Earth–Moon lab, the way the pages with
 * their own scene are laid out: on desktop the lab stays in a sticky column and
 * plays the part the reader has scrolled to, and its live readout heads the
 * text column; on phones it sits above the text,
 * as before, so the scene and its controls keep their full height.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { sphereClasses as S } from "@vedic-patro/design-tokens/classes/sphere-classes";
import type { LabPage } from "@vedic-patro/domain/learn/lab-scenes";
import { useMediaQuery } from "@/hooks/use-media-query";
import { MoonLabDiagram } from "./MoonLabDiagram";

/** The step for a reading position: the page's headings shared out evenly over the lab's steps. */
const stepOf = (heading: number, headings: number, steps: number) => Math.min(steps - 1, Math.floor((heading * steps) / Math.max(1, headings)));

export function LabSideLayout({ page, children }: { page: LabPage; children: ReactNode }) {
  const wide = useMediaQuery("(min-width: 1024px)");
  const textCol = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [infoSlot, setInfoSlot] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = textCol.current;
    const steps = page.steps.length;
    if (!wide || !el || steps < 2) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const heads = [...el.querySelectorAll("h2, h3")];
        // The last heading above 40% of the window is the part being read.
        const line = window.innerHeight * 0.4;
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
  }, [wide, page]);

  if (!wide) {
    return (
      <>
        <MoonLabDiagram page={page} />
        {children}
      </>
    );
  }
  return (
    <div className={cn(S.layout, "mt-5")}>
      <div className={S.labStageCol}>
        <MoonLabDiagram page={page} side stepRequest={step} infoSlot={infoSlot} />
      </div>
      <div className={S.textCol}>
        {/* The lab's live readout (phase, Sun and Moon places), kept out of the sticky column. */}
        <div ref={setInfoSlot} className="[&>div]:mt-0" />
        <div ref={textCol} className="space-y-10">
          {children}
        </div>
      </div>
    </div>
  );
}
