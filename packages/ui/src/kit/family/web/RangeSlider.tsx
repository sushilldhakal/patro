import { useState } from "react";
import type { RangeSliderProps } from "../contract";

/** Two native sliders on one line: each thumb takes the mouse, the finger and the arrow keys. */
export function RangeSlider({ min, max, from, to, fromLabel, toLabel, onPreview, onChange }: RangeSliderProps) {
  const [v, setV] = useState({ from, to });
  const share = (n: number) => ((n - min) / (max - min)) * 100;
  const set = (next: { from: number; to: number }) => {
    setV(next);
    onPreview(next.from, next.to);
  };
  const done = () => onChange(v.from, v.to);
  const thumb =
    "pointer-events-none absolute inset-x-0 top-0 h-11 w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-secondary [&::-moz-range-thumb]:bg-card [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-secondary [&::-webkit-slider-thumb]:bg-card";
  return (
    <div className="relative h-11">
      <div className="absolute inset-x-0 top-5 h-1.5 rounded-full bg-muted" />
      <div className="absolute top-5 h-1.5 rounded-full bg-secondary" style={{ left: `${share(v.from)}%`, width: `${share(v.to) - share(v.from)}%` }} />
      <input type="range" aria-label={fromLabel} min={min} max={max} value={v.from} className={thumb} style={{ zIndex: v.from === max ? 2 : 1 }} onChange={(e) => set({ from: Math.min(Number(e.target.value), v.to), to: v.to })} onPointerUp={done} onKeyUp={done} />
      <input type="range" aria-label={toLabel} min={min} max={max} value={v.to} className={thumb} onChange={(e) => set({ from: v.from, to: Math.max(Number(e.target.value), v.from) })} onPointerUp={done} onKeyUp={done} />
    </div>
  );
}
