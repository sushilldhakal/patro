import { useEffect, useRef, useState } from "react";
import { BAISAKH_UI as B } from "@vedic-patro/domain/learn/baisakh-lab-copy";
import { adToBS, BS_MONTHS_NE, BS_OFFLINE_TABLE_START_YEAR, BS_SUPPORTED_END_YEAR } from "@vedic-patro/domain/calendar/bs-calendar";
import type { SphereSim } from "./sphere-sim";

/** The parts of the simulation the controls show; everything else lives only in the sim ref. */
export type SphereUi = Pick<SphereSim, "stage" | "playing" | "speed" | "view" | "coord" | "zodiac" | "layers" | "lat" | "lon" | "tzMin" | "space">;

export const uiOf = (s: SphereSim): SphereUi => ({
  stage: s.stage,
  playing: s.playing,
  speed: s.speed,
  view: s.view,
  coord: s.coord,
  zodiac: s.zodiac,
  layers: s.layers,
  lat: s.lat,
  lon: s.lon,
  tzMin: s.tzMin,
  space: s.space,
});

/**
 * Reads a value from the live simulation eight times a second and re-renders
 * only the component that asked, only when the value changed — so a playing
 * sky never re-renders the page around it.
 */
export function usePoll<T>(read: () => T, same: (a: T, b: T) => boolean = Object.is): T {
  const readRef = useRef(read);
  useEffect(() => {
    readRef.current = read;
  });
  const [value, setValue] = useState(read);
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = readRef.current();
      setValue((prev) => (same(prev, next) ? prev : next));
    }, 125);
    return () => window.clearInterval(id);
    // `same` is a pure comparison, fixed per call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return value;
}

/** Local date and time on the reader's chosen clock. */
export const localParts = (ms: number, tzMin: number) => {
  const iso = new Date(ms + tzMin * 60000).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
};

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

/** A local YYYY-MM-DD as the reader's calendar: Bikram Sambat with Nepali month names in Nepali, never an English month name. */
export const calDate = (iso: string, ne: boolean) => {
  if (!ne) return iso;
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  // Outside the BS table (AD ~−56…2943) no BS date is invented: AD year, month number, day.
  if (y + 57 > BS_SUPPORTED_END_YEAR || y + 56 < BS_OFFLINE_TABLE_START_YEAR) return `${B.ad.ne} ${y} ${m} ${B.monthNo.ne} ${d} ${B.dayNo.ne}`;
  const bs = adToBS(new Date(`${iso}T00:00:00Z`));
  return `${bs.year} ${BS_MONTHS_NE[bs.month - 1]} ${bs.day}`;
};
