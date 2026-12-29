import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { RASHI_WHEEL_MAX_WIDTH, type RashiWheelProps } from "../contract";

const STEP = 30; // twelve signs

/** Shortest signed difference between two angles, in degrees (-180..180]. */
function angleDelta(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/** Index under the pointer for a wheel turned by `rot` degrees. */
function indexAt(rot: number, n: number): number {
  return ((Math.round(-rot / STEP) % n) + n) % n;
}

/**
 * The app's rashi wheel for the website: the bottom 120° of a wheel of the twelve signs; the one over
 * the pointer at its foot is chosen. Drag it round either way (it snaps to the nearest sign), or
 * tap a sign to bring it to the foot. Up/down drags still scroll the page.
 */
export function RashiWheel({ items, selectedIndex, onSelect, height = 214, ratio = 1.1 }: RashiWheelProps) {
  const n = items.length;
  const boxRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [rot, setRot] = useState(-selectedIndex * STEP);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; last: number; turning: boolean } | null>(null);
  const rotRef = useRef(rot);
  rotRef.current = rot;

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Outside changes (first load, another control): turn the short way to the chosen sign.
  useEffect(() => {
    if (drag.current?.turning || indexAt(rotRef.current, n) === selectedIndex) return;
    const base = -selectedIndex * STEP;
    setRot(base + 360 * Math.round((rotRef.current - base) / 360));
  }, [selectedIndex, n]);

  const D = Math.round(width * ratio);
  const R = D / 2;
  const H = width > 0 ? Math.ceil(R / 2 + 12) : height;
  const GLYPH = Math.round(Math.min(52, Math.max(40, R * 0.26)));
  const rGlyph = R - GLYPH / 2 - 4;
  const rInner = Math.round(R / 2);
  const rName = Math.round(rGlyph - GLYPH / 2 - 12);
  const nameW = Math.floor(2 * rName * Math.sin((STEP / 2) * (Math.PI / 180))) - 2;
  const pointerIndex = indexAt(rot, n);

  const fingerAngle = (e: ReactPointerEvent) => {
    const r = discRef.current!.getBoundingClientRect();
    return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
  };

  const settle = (target: number) => {
    setRot(target);
    onSelect(indexAt(target, n));
  };

  const turnTo = (i: number) => {
    const base = -i * STEP;
    settle(base + 360 * Math.round((rotRef.current - base) / 360));
  };

  const onPointerDown = (e: ReactPointerEvent) => {
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, last: fingerAngle(e), turning: false };
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.turning) {
      const dx = e.clientX - d.x;
      // Sideways drags turn the wheel; up/down drags are left to the page's scroll.
      if (Math.abs(dx) <= 6 || Math.abs(dx) <= Math.abs(e.clientY - d.y)) return;
      d.turning = true;
      setDragging(true);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    const a = fingerAngle(e);
    const delta = angleDelta(a, d.last);
    d.last = a;
    setRot((r) => r + delta);
  };
  const onPointerEnd = () => {
    const turning = drag.current?.turning;
    drag.current = null;
    if (!turning) return;
    setDragging(false);
    settle(Math.round(rotRef.current / STEP) * STEP);
  };

  return (
    <div
      ref={boxRef}
      className="relative mx-auto w-full overflow-hidden"
      style={{ height: H, maxWidth: RASHI_WHEEL_MAX_WIDTH }}
    >
      {width > 0 ? (
        <div
          ref={discRef}
          className="absolute touch-pan-y select-none"
          style={{ top: H - D - 12, left: (width - D) / 2, width: D, height: D }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          {/* The disc and its rim, still; only the signs turn. */}
          <div className="absolute inset-0 rounded-full border border-border bg-card shadow-xs" />
          <div
            className="absolute inset-0"
            style={{ transform: `rotate(${rot}deg)`, transition: dragging ? "none" : "transform 380ms cubic-bezier(0.2, 0.9, 0.3, 1.15)" }}
          >
            {items.map((item, i) => {
              const active = i === pointerIndex;
              const at = 180 + i * STEP; // degrees clockwise from the top, before the wheel turns
              const point = (r: number) => ({ x: R + r * Math.sin((at * Math.PI) / 180), y: R - r * Math.cos((at * Math.PI) / 180) });
              const g = point(rGlyph);
              const t = point(rName);
              const upright = `rotate(${i * STEP}deg)`; // upright when it reaches the foot
              return (
                <div key={item.id}>
                  {/* Divider between this sign and the next. */}
                  <div
                    className="absolute w-px bg-border"
                    style={{ left: R - 0.5, top: 0, height: R - rInner, transformOrigin: `50% ${R}px`, transform: `rotate(${at + STEP / 2}deg)` }}
                  />
                  <span
                    className={cn("absolute truncate text-center text-sm leading-5", active ? "font-bold text-secondary" : "font-medium text-muted-foreground")}
                    style={{ width: nameW, left: t.x - nameW / 2, top: t.y - 10, transform: upright }}
                  >
                    {item.name}
                  </span>
                  <button
                    type="button"
                    aria-label={item.name}
                    aria-pressed={active}
                    onClick={() => (active ? undefined : turnTo(i))}
                    className={cn(
                      "absolute flex items-center justify-center rounded-full",
                      active ? "border-2 border-secondary bg-muted" : "border border-border bg-background",
                    )}
                    style={{ width: GLYPH, height: GLYPH, left: g.x - GLYPH / 2, top: g.y - GLYPH / 2, transform: upright }}
                  >
                    {item.glyph}
                  </button>
                </div>
              );
            })}
          </div>
          {/* Pointer at the foot, pointing up into the chosen sign. */}
          <div
            aria-hidden
            className="pointer-events-none absolute size-0 border-x-[7px] border-b-[10px] border-x-transparent border-b-secondary"
            style={{ left: R - 7, top: D - 9 }}
          />
        </div>
      ) : null}
    </div>
  );
}
