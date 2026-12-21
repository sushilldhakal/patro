import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Search, Star } from "lucide-react";
import { brand, withAlpha } from "@vedic-patro/design-tokens";
import { cn } from "@vedic-patro/design-tokens/cn";
import type { MetalCardView, NepseRange } from "@vedic-patro/features/home";
import { useLocale } from "@/i18n/locale";
import { useWatchlist, type WatchKind } from "@/lib/watchlist";
import type { WatchRow } from "./watch-rows";

/** The web's copy of the app's market parts (apps/mobile/components/market). */

const AVATAR_TINTS = [brand.blue, brand.green, brand.vermilion, brand.saffron, brand.gold];

/** A round badge with a scrip's or currency's first letters, tinted by its name. */
export function SymbolAvatar({ label, size = 44 }: { label: string; size?: number }) {
  const tint = AVATAR_TINTS[[...label].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_TINTS.length]!;
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full font-extrabold"
      style={{ width: size, height: size, backgroundColor: withAlpha(tint, 0.16), color: tint, fontSize: size * 0.3 }}
    >
      {label.slice(0, 3)}
    </span>
  );
}

/** ▲ 2.46% in green, ▼ in red, a dash when level; `text` replaces the percent (a rupee change). */
export function Change({ up, value, text, className }: { up: boolean | null; value?: number; text?: string; className?: string }) {
  const { digits } = useLocale();
  const body = text ?? (value === undefined ? "" : `${Math.abs(value).toFixed(2)}%`);
  return (
    <span
      className={cn(
        "text-sm font-semibold tabular-nums",
        up === null ? "text-muted-foreground" : up ? "text-success" : "text-danger",
        className,
      )}
    >
      {up === null ? "–" : up ? "▲" : "▼"} {digits(body)}
    </span>
  );
}

/** The round star by the title: adds or removes the page's item on the watchlist. */
export function StarButton({ kind, id }: { kind: WatchKind; id: string }) {
  const { t } = useLocale();
  const list = useWatchlist(kind);
  const on = list.has(id);
  return (
    <button
      type="button"
      onClick={() => {
        if (!list.toggle(id)) window.alert(t("market.watchlist_full"));
      }}
      aria-pressed={on}
      aria-label={t(on ? "market.watch_remove" : "market.watch_add")}
      className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card hover:bg-muted"
    >
      <Star size={22} strokeWidth={2} color={on ? brand.gold : "currentColor"} fill={on ? brand.gold : "none"} />
    </button>
  );
}

/** A market page's top row: back, the title (and a line under it), and an optional star. */
export function MarketHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const { t } = useLocale();
  const navigate = useNavigate();
  return (
    <div className="mb-4 flex items-center gap-3">
      <button
        type="button"
        aria-label={t("market.back")}
        onClick={() => (window.history.length > 1 ? window.history.back() : void navigate({ to: "/hub/$id", params: { id: "tools" } }))}
        className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card hover:bg-muted"
      >
        <ChevronLeft size={22} aria-hidden />
      </button>
      <div className="min-w-0 flex-1 text-center">
        <h1 className="m-0 truncate text-xl font-bold">{title}</h1>
        {subtitle ? <p className="m-0 truncate text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {right ?? <span className="size-11 shrink-0" />}
    </div>
  );
}

/** A rounded card: a small muted title (a link when it opens a page), then its rows. */
export function MarketSection({ title, children, to }: { title: string; children: ReactNode; to?: string }) {
  return (
    <section className="flex flex-col gap-2 rounded-3xl border border-border bg-card p-3">
      {to ? (
        <Link to={to as "/"} className="flex items-center gap-1 self-start text-base font-semibold text-muted-foreground no-underline hover:text-foreground">
          {title}
          <ChevronRight size={18} aria-hidden />
        </Link>
      ) : (
        <h2 className="m-0 text-base font-semibold text-muted-foreground">{title}</h2>
      )}
      {children}
    </section>
  );
}

/** Two or more options in a pill track, the chosen one filled. */
export function PillSwitch<T extends string>({
  value,
  options,
  onChange,
  strong,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  /** The chart's range switch: the chosen pill in the accent colour. */
  strong?: boolean;
}) {
  return (
    <div role="tablist" className={cn("flex rounded-full p-1", strong ? "border border-border bg-card" : "bg-muted")}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "flex-1 truncate rounded-full py-2 text-sm font-semibold",
              on ? (strong ? "bg-secondary text-secondary-foreground" : "bg-card text-foreground") : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** The time-range switch under a market chart. */
export function RangeTabs({ ranges, value, onChange }: { ranges: NepseRange[]; value: NepseRange; onChange: (r: NepseRange) => void }) {
  const { t } = useLocale();
  return <PillSwitch strong value={value} onChange={onChange} options={ranges.map((r) => ({ id: r, label: t(`market.range_${r}`) }))} />;
}

/** A labelled drop-down filter (the app's filter chip and its sheet). */
export function FilterSelect<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="rounded-full border border-border bg-card px-4 py-2.5 text-base font-medium"
    >
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** One row: avatar, name over a secondary line, then value over its change. */
export function QuoteRow({
  avatar,
  title,
  subtitle,
  value,
  change,
  to,
}: {
  avatar: string;
  title: string;
  subtitle?: string | null;
  value: string;
  change: ReactNode;
  to?: string;
}) {
  const body = (
    <>
      <SymbolAvatar label={avatar} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-bold text-foreground">{title}</span>
        {subtitle ? <span className="block truncate text-sm text-muted-foreground">{subtitle}</span> : null}
      </span>
      <span className="flex flex-col items-end">
        <span className="text-base font-bold tabular-nums text-foreground">{value}</span>
        {change}
      </span>
    </>
  );
  const row = "flex items-center gap-3 rounded-xl px-1 py-2.5";
  return to ? (
    <Link to={to as "/"} className={cn(row, "no-underline hover:bg-muted/60")}>
      {body}
    </Link>
  ) : (
    <div className={row}>{body}</div>
  );
}

/** The rounded search field of the market pages. */
export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="flex flex-1 items-center gap-2 rounded-full border border-border bg-card px-4 py-3">
      <Search size={20} aria-hidden className="text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoCapitalize="characters"
        autoCorrect="off"
        className="min-w-0 flex-1 bg-transparent text-base outline-none"
      />
    </label>
  );
}

/** A plain rate table: a header row, then one row per line, each optionally a link. */
export function RateTable({
  head,
  rows,
  hrefOf,
}: {
  head: string[];
  rows: { key: string; cells: string[]; sub?: string; change?: { text: string; up: boolean } | null }[];
  hrefOf?: (key: string) => string;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex border-b border-border bg-muted px-3 py-2">
        {head.map((h, i) => (
          <span key={h} className={cn("flex-1 text-xs font-bold text-muted-foreground", i && "text-right")}>
            {h}
          </span>
        ))}
      </div>
      {rows.map((r, n) => {
        const cells = r.cells.map((c, i) => (
          <span key={i} className="min-w-0 flex-1">
            <span className={cn("block truncate text-sm tabular-nums text-foreground", i ? "text-right" : "font-semibold")}>{c}</span>
            {i === 0 && r.sub ? <span className="block truncate text-xs text-muted-foreground">{r.sub}</span> : null}
            {i === r.cells.length - 1 && r.change ? (
              <span className={cn("block text-right text-xs font-semibold tabular-nums", r.change.up ? "text-success" : "text-danger")}>
                {r.change.up ? "▲" : "▼"} {r.change.text}
              </span>
            ) : null}
          </span>
        ));
        const cls = cn("flex items-center px-3 py-2.5", n && "border-t border-border");
        return hrefOf ? (
          <Link key={r.key} to={hrefOf(r.key) as "/"} className={cn(cls, "no-underline hover:bg-muted/60")}>
            {cells}
          </Link>
        ) : (
          <div key={r.key} className={cls}>
            {cells}
          </div>
        );
      })}
    </div>
  );
}

/** A metal's price per tola (with the day's change) and per 10 grams. */
export function MetalPriceLines({ card, tola, tenGram }: { card: MetalCardView; tola: string; tenGram: string }) {
  return (
    <div className="pt-1">
      <p className="m-0 flex flex-wrap items-baseline gap-x-1">
        <span className="text-sm font-medium text-muted-foreground">{tola}</span>
        <span className="text-2xl font-bold tabular-nums">{card.tola}</span>
        {card.change ? (
          <span className={cn("text-sm font-semibold tabular-nums", card.rising ? "text-success" : "text-danger")}>
            {card.rising ? "▲" : "▼"}
            {card.change}
          </span>
        ) : null}
      </p>
      <p className="m-0 flex items-baseline gap-x-1">
        <span className="text-sm font-medium text-muted-foreground">{tenGram}</span>
        <span className="text-lg font-semibold tabular-nums">{card.tenGram}</span>
      </p>
    </div>
  );
}

type ChartLine = { label: string; values: number[]; color: string };

/**
 * The market chart: the latest `visible` points as lines, a dashed baseline if given, and a crosshair that
 * reads the point under the pointer.
 * shortcut: lines only (a candle day draws its close), no pinch/pan; port the app's candle chart if the web needs it.
 */
export function MarketChart({
  labels,
  lines,
  format,
  visible,
  baseline,
  height = 280,
}: {
  labels: string[];
  lines: ChartLine[];
  format: (v: number) => string;
  visible: number;
  baseline?: number;
  height?: number;
}) {
  const [at, setAt] = useState<number | null>(null);
  const n = labels.length;
  const from = Math.max(0, n - Math.max(2, visible));
  const shown = lines.map((l) => ({ ...l, values: l.values.slice(from) }));
  const count = n - from;
  const all = shown.flatMap((l) => l.values).filter(Number.isFinite);
  if (baseline !== undefined) all.push(baseline);
  if (count < 2 || !all.length) return null;
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo || hi || 1) * 0.08;
  const W = 600;
  const x = (i: number) => (i / (count - 1)) * W;
  const y = (v: number) => height - ((v - (lo - pad)) / (hi - lo + 2 * pad)) * height;
  const pick = at ?? count - 1;
  return (
    <figure className="m-0 flex flex-col gap-2">
      <figcaption className="flex flex-wrap items-baseline gap-x-3 text-sm">
        <span className="text-muted-foreground">{labels[from + pick]}</span>
        {shown.map((l) => (
          <span key={l.label} className="font-semibold tabular-nums" style={{ color: l.color }}>
            {shown.length > 1 ? `${l.label} ` : ""}
            {format(l.values[pick]!)}
          </span>
        ))}
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${height}`}
        preserveAspectRatio="none"
        className="h-72 w-full touch-none"
        role="img"
        aria-label={`${labels[from]} – ${labels[n - 1]}`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setAt(Math.round(((e.clientX - r.left) / r.width) * (count - 1)));
        }}
        onPointerLeave={() => setAt(null)}
      >
        {baseline !== undefined ? (
          <line x1={0} x2={W} y1={y(baseline)} y2={y(baseline)} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="6 6" vectorEffect="non-scaling-stroke" />
        ) : null}
        {shown.map((l) => (
          <polyline
            key={l.label}
            fill="none"
            stroke={l.color}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            points={l.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
          />
        ))}
        {at !== null ? <line x1={x(at)} x2={x(at)} y1={0} y2={height} stroke="currentColor" strokeOpacity={0.4} vectorEffect="non-scaling-stroke" /> : null}
      </svg>
    </figure>
  );
}

/** A ranking page's body: its filters, then the rows (or why there are none). */
export function RankingPage({ chips, loading, empty, unavailable = false, children }: { chips: ReactNode; loading: boolean; empty: boolean; unavailable?: boolean; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <>
      <div className="flex flex-wrap gap-2">{chips}</div>
      <div className="rounded-3xl border border-border bg-card px-3 py-1">
        {loading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t("market.loading")}</p>
        ) : empty ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t(unavailable ? "market.shares_unavailable" : "market.ranking_empty")}</p>
        ) : (
          children
        )}
      </div>
    </>
  );
}

export function WatchQuoteRow({ row }: { row: WatchRow }) {
  return <QuoteRow avatar={row.avatar} title={row.title} subtitle={row.subtitle} value={row.value} change={<Change up={row.up} value={row.percent} text={row.text} />} to={row.href} />;
}
