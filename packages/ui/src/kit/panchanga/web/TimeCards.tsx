import type { CSSProperties, ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { useLocale } from "@vedic-patro/i18n/react";
import { toneColor, toneTint, type TimeTone } from "./time-tones";

/** A card of rows: a bold title, an optional note under it, and the good / bad key. */
export function TimeCard({ title, note, legend = true, children }: { title: string; note?: string; legend?: boolean; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <section className="rounded-2xl border border-border bg-card p-2">
      <div className="flex items-center justify-between gap-3 px-2 pb-2 pt-1">
        <div className="min-w-0 flex-1">
          <h3 className="m-0 text-base font-bold text-foreground">{title}</h3>
          {note ? <p className="m-0 text-xs text-muted-foreground">{note}</p> : null}
        </div>
        {legend ? (
          <div className="flex items-center gap-3">
            {(["good", "bad"] as const).map((k) => (
              <span key={k} className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: toneColor(k) }} />
                {t(k === "good" ? "ui.panchanga.kind_good" : "ui.panchanga.kind_bad")}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}

/** Rows in one column on a phone, two side by side from md: filled down the first column, then the second. */
export function TimeColumns<T>({ items, render }: { items: T[]; render: (item: T) => ReactNode }) {
  return <div className={cn(items.length >= 4 && "md:columns-2 md:gap-2")}>{items.map(render)}</div>;
}

/**
 * One row: a coloured bar for its tone, the name (and a "Now" badge while it is on), the time or
 * value under it. Rows already over are faded; `right` holds an action.
 */
export function TimeRow({
  tone,
  name,
  time,
  sub,
  icon,
  now,
  past,
  right,
}: {
  tone: TimeTone;
  name: string;
  time?: string;
  sub?: string;
  icon?: ReactNode;
  now?: boolean;
  past?: boolean;
  right?: ReactNode;
}) {
  const { t } = useLocale();
  const style: CSSProperties | undefined = now ? { backgroundColor: toneTint(tone) } : undefined;
  return (
    <div className={cn("flex break-inside-avoid items-center gap-3 rounded-xl px-2 py-2.5", past && "opacity-45")} style={style}>
      <span className="w-1 self-stretch rounded-full" style={{ backgroundColor: toneColor(tone) }} />
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold text-foreground">{name}</span>
          {now ? (
            <span className="rounded-full px-2 py-0.5 text-xs font-bold text-white" style={{ backgroundColor: toneColor(tone === "neutral" ? "good" : tone) }}>
              {t("panchanga.day_cycle.now")}
            </span>
          ) : null}
        </div>
        {time ? <div className="font-num text-sm text-muted-foreground">{time}</div> : null}
        {sub ? <div className="whitespace-pre-line text-sm text-muted-foreground">{sub}</div> : null}
      </div>
      {right}
    </div>
  );
}

/** A rounded tile: a small label (with its icon) above the value, washed in its colour. */
export function Tile({ label, icon, color, children }: { label: string; icon?: ReactNode; color?: string; children: ReactNode }) {
  const c = color ?? "var(--muted-foreground)";
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1 rounded-xl px-3 py-2.5" style={{ backgroundColor: `color-mix(in srgb, ${c} 15%, transparent)` }}>
      <div className="flex items-center gap-1.5">
        {icon ?? (color ? <span className="size-2 rounded-full" style={{ backgroundColor: color }} /> : null)}
        <span className="truncate text-xs font-semibold text-muted-foreground">{label}</span>
      </div>
      {children}
    </div>
  );
}

/** Label on the left, value on the right, a hairline between rows. */
export function FactRows({ rows }: { rows: { key: string; label: string; value: string }[] }) {
  return (
    <div className="px-2">
      {rows.map((r, i) => (
        <div key={r.key} className={cn("flex items-center justify-between gap-3 py-2.5", i > 0 && "border-t border-border")}>
          <span className="text-sm text-muted-foreground">{r.label}</span>
          <span className="text-right text-sm font-semibold text-foreground">{r.value}</span>
        </div>
      ))}
    </div>
  );
}
