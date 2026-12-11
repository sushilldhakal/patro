/**
 * The sphere pages' shared state helpers (from the UI kit, shared with the
 * app) and the website's scroll tracking: the lesson being read picks the stage.
 */
import { useEffect, useRef } from "react";
export { calDate, localParts, uiOf, usePoll, type SphereUi } from "@vedic-patro/ui/sphere3d/sim/use-sphere";

/**
 * The lesson being read: the last section whose top has passed the reading
 * line. Calls `enter` with its stage on scroll and fills the progress bar.
 */
export function useScrollStage(sections: readonly { slug: string; stage: number }[], enter: (stage: number) => void) {
  const textCol = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const enterRef = useRef(enter);
  useEffect(() => {
    enterRef.current = enter;
  });
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const line = window.innerHeight * (window.innerWidth >= 1024 ? 0.4 : 0.68);
      let stage = sections[0]?.stage ?? 1;
      for (const sec of sections) {
        const el = document.getElementById(sec.slug);
        if (el && el.getBoundingClientRect().top < line) stage = sec.stage;
      }
      enterRef.current(stage);
      const box = textCol.current?.getBoundingClientRect();
      if (box && bar.current) {
        const done = Math.min(1, Math.max(0, (line - box.top) / Math.max(1, box.height)));
        bar.current.style.width = `${(done * 100).toFixed(1)}%`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [sections]);
  return { textCol, bar };
}

