import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "@vedic-patro/i18n/react";
import type { PersonKind } from "@vedic-patro/domain/family/family-tree";
import { blockLabels, blockPaths, CARD_ZOOM, fitZoom, inSight, linePath, MAP_H, MAP_W, mapScale, MAX_ZOOM, RAIL_H, RAIL_WIDTH, railStep, READ_ZOOM, START_ZOOM } from "../canvas-view";
import type { CanvasRow, FamilyCanvasProps } from "../contract";
import { RailLabel, RoundButton } from "../parts";

/** A mouse press that moves this far is a drag, not a click on a card. */
const DRAG = 5;
/** How far past the page is drawn, as a share of it. */
const MARGIN = 0.5;
const FILL: Record<PersonKind, string> = { male: "fill-secondary", daughter: "fill-danger", "married-in": "fill-slot-spiritual", deceased: "fill-muted-foreground" };

type Look = { left: number; top: number; w: number; h: number };
/** A point of the drawing to keep at a place in the box while the zoom changes. */
type Anchor = { px: number; py: number; atX: number; atY: number };

/** The tree's drawing on the website: scrolls natively, drags with a mouse, zooms with two fingers or ctrl + wheel. */
export function FamilyCanvas({ width, height, lines, items, rows, target, home, labels, corner }: FamilyCanvasProps) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(START_ZOOM);
  const [look, setLook] = useState<Look>({ left: 0, top: 0, w: 0, h: 0 });
  const [mapOpen, setMapOpen] = useState(true);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const anchor = useRef<Anchor | null>(null);

  const least = look.w ? fitZoom(width, height, look.w, look.h) : START_ZOOM;
  const z = Math.max(least, zoom);
  // Half a page of room on every side: any part of the drawing can come to the middle, however small.
  const slackX = look.w / 2;
  const slackY = look.h / 2;

  const measure = () => {
    const el = box.current;
    if (el) setLook((was) => (was.left === el.scrollLeft && was.top === el.scrollTop && was.w === el.clientWidth && was.h === el.clientHeight ? was : { left: el.scrollLeft, top: el.scrollTop, w: el.clientWidth, h: el.clientHeight }));
  };
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // After a zoom: the anchored point is where it was.
  useLayoutEffect(() => {
    const el = box.current;
    const a = anchor.current;
    anchor.current = null;
    if (!el || !a) return;
    el.scrollLeft = a.px * z + slackX - a.atX;
    el.scrollTop = a.py * z + slackY - a.atY;
    measure();
  }, [z, slackX, slackY]);

  /** Zooms about a place in the box (its middle when not given). */
  const zoomTo = (next: number, atX?: number, atY?: number) => {
    const el = box.current;
    if (!el) return;
    const ax = atX ?? el.clientWidth / 2;
    const ay = atY ?? el.clientHeight / 2;
    anchor.current = { px: (el.scrollLeft + ax - slackX) / z, py: (el.scrollTop + ay - slackY) / z, atX: ax, atY: ay };
    setZoom(Math.min(MAX_ZOOM, Math.max(least, next)));
  };
  const latest = useRef({ zoomTo, z });
  latest.current = { zoomTo, z };

  // Two fingers, and ctrl + wheel (a trackpad's pinch): the page itself must not zoom.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let pinch: { apart: number; z: number } | null = null;
    const apart = (e: TouchEvent) => Math.hypot(e.touches[0]!.clientX - e.touches[1]!.clientX, e.touches[0]!.clientY - e.touches[1]!.clientY);
    const onStart = (e: TouchEvent) => {
      pinch = e.touches.length === 2 ? { apart: apart(e), z: latest.current.z } : null;
    };
    const onMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      latest.current.zoomTo((pinch.z * apart(e)) / pinch.apart, (e.touches[0]!.clientX + e.touches[1]!.clientX) / 2 - r.left, (e.touches[0]!.clientY + e.touches[1]!.clientY) / 2 - r.top);
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      latest.current.zoomTo(latest.current.z * Math.exp(-e.deltaY / 200), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("wheel", onWheel);
    };
  }, []);

  /** Brings a point of the drawing to the middle; another zoom jumps there. */
  const goTo = (px: number, py: number, at: number = z, jump = false) => {
    const el = box.current;
    if (!el) return;
    if (at !== z) {
      anchor.current = { px, py, atX: el.clientWidth / 2, atY: el.clientHeight / 2 };
      setZoom(at);
      return;
    }
    const still = jump || matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: px * z + slackX - el.clientWidth / 2, top: py * z + slackY - el.clientHeight / 2, behavior: still ? "auto" : "smooth" });
  };

  /** The generation last tapped on the rail, lit until something else is gone to. */
  const [went, setWent] = useState<string | null>(null);
  const goToRow = (r: CanvasRow) => {
    setWent(r.key);
    goTo(r.x, r.y);
  };

  const places = useMemo(() => new Map(items.map((i) => [i.key, i])), [items]);
  const done = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs after every render on purpose; the done ref lets it act once per target
  useEffect(() => {
    const item = target ? places.get(target.key) : undefined;
    if (!look.w || !target || !item || done.current === target.n) return;
    const first = done.current === 0;
    done.current = target.n;
    setWent(null);
    goTo(item.x + item.width / 2 + target.shift, item.y + item.height / 2, z, first);
  });

  const region = {
    x1: (look.left - slackX - look.w * MARGIN) / z,
    y1: (look.top - slackY - look.h * MARGIN) / z,
    x2: (look.left - slackX + look.w * (1 + MARGIN)) / z,
    y2: (look.top - slackY + look.h * (1 + MARGIN)) / z,
  };
  const asBlocks = z < CARD_ZOOM;
  const near = inSight(items, region);
  const step = railStep(rows, z);
  const bigger = look.w > 0 && (width > look.w * 1.2 || height > look.h * 1.2);
  const scale = mapScale(width, height);
  const mapPaths = useMemo(() => blockPaths(items), [items]);
  const homeItem = home ? places.get(home.key) : undefined;

  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    const el = box.current;
    if (!d || !el) return;
    if (!e.buttons) {
      drag.current = null;
      return;
    }
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > DRAG) d.moved = true;
    if (d.moved) {
      el.scrollLeft = d.left - dx;
      el.scrollTop = d.top - dy;
    }
  };
  const onMap = (e: PointerEvent<SVGSVGElement>) => {
    const el = box.current;
    if (!el || !e.buttons) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left - (MAP_W - width * scale) / 2) / scale;
    const py = (e.clientY - r.top - (MAP_H - height * scale) / 2) / scale;
    el.scrollLeft = px * z + slackX - el.clientWidth / 2;
    el.scrollTop = py * z + slackY - el.clientHeight / 2;
  };

  return (
    <div className="relative min-h-0 flex-1">
      <div className="absolute inset-0 flex overflow-hidden rounded-xl border border-border">
        <div className="relative shrink-0 overflow-hidden" style={{ width: RAIL_WIDTH }}>
          {rows.map((r, i) =>
            i % step === 0 ? (
              <div key={r.key} className="absolute left-1.5" style={{ top: r.y * z + slackY - look.top - RAIL_H / 2, width: RAIL_WIDTH - 10, height: RAIL_H }}>
                <RailLabel title={r.title} label={r.label} word={step === 1 ? t("banshabali.generation") : null} current={went === null ? r.current : went === r.key} onPress={() => goToRow(r)} />
              </div>
            ) : null,
          )}
        </div>
        <div
          ref={box}
          tabIndex={0}
          role="region"
          aria-label={labels.drawing}
          className="min-w-0 flex-1 cursor-grab overflow-auto focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
          onScroll={measure}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button === 0 && box.current) drag.current = { x: e.clientX, y: e.clientY, left: box.current.scrollLeft, top: box.current.scrollTop, moved: false };
          }}
          onPointerMove={onPointerMove}
          onClickCapture={(e) => {
            if (drag.current?.moved) {
              e.stopPropagation();
              e.preventDefault();
            }
            drag.current = null;
          }}
          onClick={(e) => {
            const el = box.current;
            if (!asBlocks || !el) return;
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left + el.scrollLeft - slackX) / z;
            const py = (e.clientY - r.top + el.scrollTop - slackY) / z;
            const spare = 8 / z;
            const hit = items.find((i) => i.tone && px >= i.x - spare && px <= i.x + i.width + spare && py >= i.y - spare && py <= i.y + i.height + spare);
            if (hit) goTo(hit.x + hit.width / 2, hit.y + hit.height / 2, READ_ZOOM);
          }}
        >
          <div style={{ width: width * z + slackX * 2, height: height * z + slackY * 2, paddingLeft: slackX, paddingTop: slackY }}>
            <div className="overflow-hidden" style={{ width: width * z, height: height * z }}>
            <div className="relative origin-top-left" style={{ width, height, transform: `scale(${z})` }}>
              <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden>
                <path d={linePath(lines, region)} className="fill-none stroke-muted-foreground" strokeWidth={1.4 / z} />
                {asBlocks ? blockPaths(near).map((b) => <path key={b.key} d={b.d} className={FILL[b.tone]} fillOpacity={b.opacity} />) : null}
                {asBlocks
                  ? blockLabels(near, z).map((l) => (
                      <text key={l.key} x={l.x} y={l.y} fontSize={l.size} textAnchor="middle" dominantBaseline="central" className="fill-foreground font-semibold">
                        {l.text}
                      </text>
                    ))
                  : null}
              </svg>
              {asBlocks
                ? null
                : near.map((i) => (
                    <div key={i.key} className="absolute" style={{ left: i.x, top: i.y, width: i.width, height: i.height }}>
                      {i.render()}
                    </div>
                  ))}
            </div>
            </div>
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 flex flex-col items-end gap-2 *:pointer-events-auto">
        {corner}
        <div className="flex gap-2">
          <RoundButton icon="minus" label={labels.zoomOut} onPress={() => zoomTo(z / 1.35)} />
          <RoundButton icon="plus" label={labels.zoomIn} onPress={() => zoomTo(z * 1.35)} />
        </div>
        <div className="flex gap-2">
          <RoundButton icon="fit" label={labels.fit} onPress={() => goTo(width / 2, height / 2, least)} />
          {homeItem && home ? <RoundButton icon="locate" label={labels.locate} onPress={() => goTo(homeItem.x + homeItem.width / 2 + home.shift, homeItem.y + homeItem.height / 2, Math.max(least, START_ZOOM))} /> : null}
          {bigger ? <RoundButton icon="map" label={labels.map} selected={mapOpen} onPress={() => setMapOpen(!mapOpen)} /> : null}
        </div>
        {bigger && mapOpen ? (
          <svg width={MAP_W} height={MAP_H} className="touch-none rounded-xl border border-border bg-card" onPointerDown={onMap} onPointerMove={onMap} aria-label={labels.map} role="img">
            <g transform={`translate(${(MAP_W - width * scale) / 2} ${(MAP_H - height * scale) / 2}) scale(${scale})`}>
              {mapPaths.map((b) => (
                <path key={b.key} d={b.d} className={FILL[b.tone]} fillOpacity={b.opacity} />
              ))}
              <rect
                className="fill-primary/15 stroke-primary"
                x={Math.max(0, (look.left - slackX) / z)}
                y={Math.max(0, (look.top - slackY) / z)}
                width={Math.min(width, look.w / z)}
                height={Math.min(height, look.h / z)}
                strokeWidth={1.5 / scale}
              />
            </g>
          </svg>
        ) : null}
      </div>
    </div>
  );
}
