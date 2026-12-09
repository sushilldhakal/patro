import { useEffect, useRef, useState } from "react";
import type { SphereSim } from "./sphere-sim";

/** The parts of the simulation the controls show; everything else lives only in the sim ref. */
export type SphereUi = Pick<SphereSim, "stage" | "playing" | "speed" | "view" | "coord" | "zodiac" | "layers" | "lat" | "lon" | "tzMin">;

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
