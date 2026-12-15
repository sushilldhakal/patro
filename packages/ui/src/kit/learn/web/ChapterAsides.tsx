import { Icon } from "@vedic-patro/ui";
import { kitIcons } from "@vedic-patro/ui/classes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { useChapterCaption, useChapterStill, useChapterTip, useChapterTyped, useMoonPhaseHud } from "@vedic-patro/features/learn";
import type { ChapterCaptionProps, ChapterStillProps, ChapterTipProps, ChapterTypedProps, MoonPhaseHudProps } from "../contract";

/** Mount with `key={src}` so a failed picture does not hide the next one. */
export function ChapterStill({ src, captionKey, onClose }: ChapterStillProps) {
  const still = useChapterStill(src, captionKey);
  if (!still.visible) return null;
  const base = import.meta.env.BASE_URL ?? "/";
  return (
    <figure
      className={cn(
        "absolute left-3 top-[5.25rem] z-10 m-0 w-[min(240px,45%)] overflow-hidden rounded-xl",
        "border border-white/20 bg-black/80 backdrop-blur",
      )}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={still.closeLabel}
        className="absolute right-1 top-1 z-10 grid size-6 cursor-pointer place-items-center rounded-full bg-black/60 text-white/70 hover:text-white"
      >
        <Icon node={kitIcons.x} size={12} tone="foreground" className="text-white" />
      </button>
      <img src={`${base}${src}`} alt={still.caption} onError={still.onError} className="block w-full object-contain" />
      {still.caption ? <figcaption className="px-2 py-1.5 text-xs leading-snug text-white/70">{still.caption}</figcaption> : null}
    </figure>
  );
}

/** Mount with `key={typedKey}` so each new line types in afresh. */
export function ChapterTyped({ typedKey }: ChapterTypedProps) {
  const line = useChapterTyped(typedKey);
  if (!line) return null;
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-4 z-10 flex justify-center">
      <p
        className={cn(
          "m-0 max-w-full rounded-2xl border border-white/15 bg-black/70 px-4 py-2 text-center backdrop-blur",
          "text-lg font-bold leading-snug text-white sm:text-2xl",
          "animate-in fade-in-0 slide-in-from-bottom-2 duration-500 motion-reduce:slide-in-from-bottom-0",
        )}
      >
        {line}
      </p>
    </div>
  );
}

/** Mount with `key={tipKey}`. The tip retires itself; the key arms the next one. */
export function ChapterTip({ tipKey }: ChapterTipProps) {
  const tip = useChapterTip(tipKey);
  if (!tip) return null;
  return (
    <div className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/20 bg-black/75 px-3.5 py-1.5 text-xs font-semibold text-white/85 backdrop-blur">
      {tip}
    </div>
  );
}

/**
 * The narration line, in its own strip above the transport — never over the
 * scene, where it would cover the bodies it is talking about. The strip keeps
 * a fixed height so the controls under it do not jump as lines change.
 */
export function ChapterCaption({ captionKey }: ChapterCaptionProps) {
  const line = useChapterCaption(captionKey);
  return (
    <p aria-live="polite" className="m-0 flex min-h-[3.5rem] items-center justify-center px-2 text-center text-sm leading-relaxed text-white sm:text-base">
      {line}
    </p>
  );
}

/** The Moon as the Earth sees it, its tithi, and where the month stands. */
export function MoonPhaseHud({ phase }: MoonPhaseHudProps) {
  const m = useMoonPhaseHud(phase);
  return (
    <div className="pointer-events-none absolute left-2 top-2 z-10 w-60 rounded-xl border border-white/20 bg-black/70 p-3 backdrop-blur sm:left-3 sm:top-3">
      <div className="flex items-center gap-2.5">
        <svg width="76" height="76" viewBox="0 0 56 56" aria-hidden="true">
          <circle cx="28" cy="28" r="24" className="fill-white/10 stroke-white/30" />
          <path d={m.litPath} className="fill-white" />
        </svg>
        <div className="min-w-0">
          <div className={m.shukla ? "text-lg font-bold leading-tight text-white" : "text-lg font-bold leading-tight text-amber-300"}>{m.pakshaLabel}</div>
          <div className="mt-0.5 text-sm text-white/80">{m.tithiLabel}</div>
        </div>
      </div>
      <div className="relative mt-3 flex h-2.5 rounded-full">
        <div className="flex-1 rounded-l-full bg-white/85" />
        <div className="flex-1 rounded-r-full bg-white/15" />
        <div
          className="absolute -top-1 h-4 w-1 -translate-x-1/2 rounded-full bg-amber-400"
          style={{ left: `${m.phase * 100}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-xs font-semibold text-white/70">
        <span>{m.shuklaShort}</span>
        <span>{m.krishnaShort}</span>
      </div>
    </div>
  );
}
