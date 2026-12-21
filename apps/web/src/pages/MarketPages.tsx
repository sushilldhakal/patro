import { useState } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowUpDown, Plus, Trash2 } from "lucide-react";
import { brand, illustration } from "@vedic-patro/design-tokens";
import {
  NEPSE_PERIODS,
  NEPSE_RANGES,
  RANGE_DAYS,
  countSince,
  nepseCrore,
  nepseNumber,
  useForexDetail,
  useMarketDate,
  useMetalDetail,
  useNepseMostTraded,
  useNepseMovers,
  useNepseStock,
  type MetalId,
  type NepsePeriod,
  type NepseRange,
} from "@vedic-patro/features/home";
import { PageShell } from "@/components/PageShell";
import {
  Change,
  FilterSelect,
  MarketChart,
  MarketHeader,
  MarketSection,
  MetalPriceLines,
  QuoteRow,
  RangeTabs,
  RankingPage,
  RateTable,
  SearchField,
  StarButton,
  SymbolAvatar,
  WatchQuoteRow,
} from "@/components/market/MarketWebParts";
import { useWatchRows } from "@/components/market/watch-rows";
import { useLocale } from "@/i18n/locale";
import { useAuth } from "@/lib/auth/AuthContext";
import { useRouteLoading } from "@/lib/route-loading";
import { removeWatched, useWatchlistSync } from "@/lib/watchlist";

/** The web's market sub-pages, one per app screen (apps/mobile/app/{watchlist,nepse,metals,forex}). */

const UP = "var(--color-success)";
const DOWN = "var(--color-danger)";

type Sort = "added" | "name" | "gain" | "loss";

/** `/watchlist`: every starred scrip, currency and metal, with search, sort and remove. */
export function Watchlist() {
  const { t } = useLocale();
  const auth = useAuth();
  useWatchlistSync(auth.user?.id ?? null);
  useRouteLoading(false);
  const rows = useWatchRows();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("added");
  const q = query.trim().toLowerCase();
  const shown = rows
    .filter((r) => !q || r.title.toLowerCase().includes(q) || r.subtitle.toLowerCase().includes(q))
    .sort((a, b) => (sort === "name" ? a.title.localeCompare(b.title) : sort === "gain" ? b.move - a.move : sort === "loss" ? a.move - b.move : 0));
  return (
    <PageShell showRelatedLinks={false}>
      <MarketHeader title={t("market.watchlist")} />
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <SearchField value={query} onChange={setQuery} placeholder={t("market.watch_search")} />
          <label className="flex items-center gap-1 rounded-full border border-border bg-card pl-3">
            <ArrowUpDown size={18} aria-hidden />
            <FilterSelect
              label={t("market.sort")}
              value={sort}
              onChange={setSort}
              options={[
                { id: "added", label: t("market.sort_added") },
                { id: "name", label: t("market.sort_name") },
                { id: "gain", label: t("market.top_gainers") },
                { id: "loss", label: t("market.top_losers") },
              ]}
            />
          </label>
        </div>
        <div className="flex flex-col gap-1 rounded-3xl border border-border bg-card p-3">
          <Link to="/market" search={{ tab: "shares" }} className="flex items-center gap-3 rounded-2xl p-1 text-foreground no-underline hover:bg-muted/60">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted">
              <Plus size={24} aria-hidden />
            </span>
            <span className="text-base font-semibold">{t("market.watch_add_button")}</span>
          </Link>
          {shown.map((r) => (
            <div key={r.entry} className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <WatchQuoteRow row={r} />
              </div>
              <button
                type="button"
                aria-label={`${t("market.watch_remove")} ${r.title}`}
                onClick={() => removeWatched(r.entry)}
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-danger"
              >
                <Trash2 size={18} aria-hidden />
              </button>
            </div>
          ))}
          {!shown.length ? <p className="m-0 px-1 py-4 text-sm text-muted-foreground">{t(q ? "market.search_none" : "market.watch_home_empty")}</p> : null}
        </div>
      </div>
    </PageShell>
  );
}

const moversRoute = getRouteApi("/nepse/movers");

/** `/nepse/movers`: every NEPSE gainer or loser over a day to five years. */
export function NepseMovers() {
  const { t, digits } = useLocale();
  useRouteLoading(false);
  const search = moversRoute.useSearch();
  const [direction, setDirection] = useState<"up" | "down">(search.direction === "down" ? "down" : "up");
  const [period, setPeriod] = useState<NepsePeriod>("1D");
  const movers = useNepseMovers(direction, period);
  return (
    <PageShell showRelatedLinks={false}>
      <MarketHeader title={t("market.top_movers_title")} />
      <div className="flex flex-col gap-4">
        <p className="m-0 text-sm leading-relaxed text-muted-foreground">{t("market.top_movers_note")}</p>
        <RankingPage
          loading={movers.loading}
          empty={!movers.list.length}
          unavailable={movers.unavailable}
          chips={
            <>
              <FilterSelect
                label={t("market.filter")}
                value={direction}
                onChange={setDirection}
                options={[
                  { id: "up", label: t("market.top_gainers") },
                  { id: "down", label: t("market.top_losers") },
                ]}
              />
              <FilterSelect label={t("market.timeframe")} value={period} onChange={setPeriod} options={NEPSE_PERIODS.map((p) => ({ id: p, label: t(`market.period_${p}`) }))} />
            </>
          }
        >
          {movers.list.slice(0, 50).map(({ quote: s, percent }) => (
            <QuoteRow
              key={s.symbol}
              avatar={s.symbol}
              title={s.name ?? s.symbol}
              subtitle={s.symbol}
              value={digits(nepseNumber(s.ltp))}
              change={<Change up={percent > 0} value={percent} />}
              to={`/nepse/${s.symbol}`}
            />
          ))}
        </RankingPage>
      </div>
    </PageShell>
  );
}

/** `/nepse/most-traded`: NEPSE scrips by rupees or shares traded, over a day to five years. */
export function NepseMostTraded() {
  const { t, digits } = useLocale();
  useRouteLoading(false);
  const [by, setBy] = useState<"turnover" | "volume">("turnover");
  const [period, setPeriod] = useState<NepsePeriod>("1D");
  const most = useNepseMostTraded(by, period);
  return (
    <PageShell showRelatedLinks={false}>
      <MarketHeader title={t("market.most_traded")} />
      <div className="flex flex-col gap-4">
        <p className="m-0 text-sm leading-relaxed text-muted-foreground">{t("market.most_traded_note")}</p>
        <RankingPage
          loading={most.loading}
          empty={!most.list.length}
          unavailable={most.unavailable}
          chips={
            <>
              <FilterSelect
                label={t("market.rank_by")}
                value={by}
                onChange={setBy}
                options={[
                  { id: "turnover", label: t("market.by_turnover") },
                  { id: "volume", label: t("market.by_volume") },
                ]}
              />
              <FilterSelect label={t("market.timeframe")} value={period} onChange={setPeriod} options={NEPSE_PERIODS.map((p) => ({ id: p, label: t(`market.period_${p}`) }))} />
            </>
          }
        >
          {most.list.slice(0, 50).map(({ quote: s, turnover, volume, percent }, i) => (
            <QuoteRow
              key={s.symbol}
              avatar={s.symbol}
              title={`${digits(i + 1)}. ${s.name ?? s.symbol}`}
              subtitle={`${s.symbol} · ${
                by === "turnover" ? t("market.shares_turnover_short", { value: digits(nepseCrore(turnover)) }) : t("market.shares_count", { value: digits(nepseNumber(volume, 0)) })
              }`}
              value={digits(nepseNumber(s.ltp))}
              change={<Change up={percent === 0 ? null : percent > 0} value={percent} />}
              to={`/nepse/${s.symbol}`}
            />
          ))}
        </RankingPage>
      </div>
    </PageShell>
  );
}

const stockRoute = getRouteApi("/nepse/$symbol");

/** `/nepse/$symbol`: one scrip — last price and change, a chart from today to all history, key stats. */
export function NepseStock() {
  const symbol = stockRoute.useParams().symbol.toUpperCase();
  const { t, digits } = useLocale();
  const [range, setRange] = useState<NepseRange>("1D");
  const page = useNepseStock(symbol, range);
  const day = useMarketDate();
  useRouteLoading(page.loading && !page.quote);
  const q = page.quote;
  const money = (v: number) => digits(nepseNumber(v));
  const up = !q || q.change === 0 ? null : q.change > 0;
  const tone = up === null ? "var(--muted-foreground)" : up ? UP : DOWN;
  const first = page.chart.values[0];
  const last = page.chart.values.at(-1);
  const rangeChange = range !== "1D" && first && last ? last - first : null;
  const stats: [string, string][] = q
    ? [
        [t("market.shares_open"), money(q.open)],
        [t("market.shares_high"), money(q.high)],
        [t("market.shares_low"), money(q.low)],
        [t("market.shares_prev"), money(q.prev_close)],
        ...(page.week52
          ? ([
              [t("market.high_52w"), money(page.week52.high)],
              [t("market.low_52w"), money(page.week52.low)],
            ] as [string, string][])
          : []),
        [t("market.shares_volume"), digits(nepseNumber(q.volume, 0))],
        [t("market.shares_turnover_rs"), money(q.turnover)],
      ]
    : [];
  return (
    <PageShell showRelatedLinks={false}>
      <MarketHeader title={symbol} right={<StarButton kind="share" id={symbol} />} />
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="m-0 text-base font-semibold">
              {symbol}
              {q?.name ? ` · ${q.name}` : ""}
            </p>
            <p className="m-0 text-sm text-muted-foreground">{t("market.shares_kicker")}</p>
          </div>
          <SymbolAvatar label={symbol} size={56} />
        </div>
        {q ? (
          <div className="flex flex-col gap-0.5">
            <span className="text-5xl font-extrabold tabular-nums">{money(q.ltp)}</span>
            <p className="m-0 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              <span className="tabular-nums">{digits(`${q.change > 0 ? "+" : ""}${nepseNumber(q.change)}`)}</span>
              <Change up={up} value={q.percent} />
              <span>
                ·{" "}
                {t(page.marketOpen ? "market.shares_live" : "market.shares_closed", {
                  date: page.asOf ? day(page.asOf.slice(0, 10)) : "",
                  time: digits(page.asOf?.slice(11, 16) ?? ""),
                })}
              </span>
            </p>
            {rangeChange !== null && first ? (
              <p className="m-0 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                <span className="tabular-nums">{digits(`${rangeChange > 0 ? "+" : ""}${nepseNumber(rangeChange)}`)}</span>
                <Change up={rangeChange === 0 ? null : rangeChange > 0} value={(rangeChange / first) * 100} />
                <span>· {t(`market.range_past_${range}`)}</span>
              </p>
            ) : null}
          </div>
        ) : page.loading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-muted" />
        ) : (
          <p className="m-0 text-base text-muted-foreground">{t(page.unavailable ? "market.shares_unavailable" : "market.shares_not_traded")}</p>
        )}
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3">
          {range === "1D" && page.today.values.length > 1 ? (
            <MarketChart
              labels={page.today.labels.map((l) => digits(l))}
              lines={[{ label: symbol, values: page.today.values, color: tone }]}
              format={money}
              visible={page.today.values.length}
              baseline={q ? q.prev_close : undefined}
            />
          ) : range !== "1D" && page.history.candles.length > 1 ? (
            <MarketChart
              labels={page.history.labels}
              lines={[{ label: symbol, values: page.history.candles.map((c) => c.c), color: rangeChange !== null && rangeChange < 0 ? DOWN : UP }]}
              format={money}
              visible={page.visibleDays}
            />
          ) : page.loading ? (
            <div className="h-72 animate-pulse rounded-xl bg-muted" />
          ) : (
            <p className="m-0 py-16 text-center text-sm text-muted-foreground">{t(page.error ? "market.shares_error" : "market.shares_no_chart")}</p>
          )}
          <RangeTabs ranges={NEPSE_RANGES} value={range} onChange={setRange} />
        </div>
        {stats.length ? (
          <MarketSection title={t("market.key_stats")}>
            {stats.map(([label, value]) => (
              <p key={label} className="m-0 flex items-center justify-between py-2">
                <span className="text-base text-muted-foreground">{label}</span>
                <span className="text-base font-semibold tabular-nums">{value}</span>
              </p>
            ))}
          </MarketSection>
        ) : null}
        <p className="m-0 text-xs text-muted-foreground">{t("market.shares_source")}</p>
      </div>
    </PageShell>
  );
}

/** Gold and silver are published once a day, about a year back; NRB's rates likewise. */
const DAILY_RANGES: NepseRange[] = ["1W", "1M", "6M", "1Y"];
const METAL_COLOR: Record<MetalId, string> = { gold: brand.gold, gold22: brand.saffronBright, silver: illustration.gray58 };

const metalRoute = getRouteApi("/metals/$metal");

/** `/metals/$metal`: today's price per tola and per 10 grams, a year's chart, then every published day. */
export function MetalDetail() {
  const { metal } = metalRoute.useParams();
  const id: MetalId = metal === "silver" || metal === "gold22" ? metal : "gold";
  const page = useMetalDetail(id);
  const { t } = useLocale();
  const [range, setRange] = useState<NepseRange>("6M");
  useRouteLoading(page.status === "loading");
  return (
    <PageShell showRelatedLinks={false}>
      <MarketHeader title={page.card?.name ?? page.copy.title} subtitle={page.copy.subtitle} right={<StarButton kind="metal" id={id} />} />
      {page.card ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-border bg-card p-4">
            <MetalPriceLines card={page.card} tola={page.copy.tola} tenGram={page.copy.tenGram} />
            <p className="mt-2 mb-0 text-xs text-muted-foreground">
              {page.card.date} · {page.copy.note}
            </p>
            {id === "gold22" ? <p className="mt-1 mb-0 text-xs text-muted-foreground">{t("metals.gold22_note")}</p> : null}
          </div>
          <h2 className="m-0 text-base font-bold">{page.copy.history}</h2>
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3">
            <MarketChart
              labels={page.chart.labels}
              format={page.chart.format}
              lines={[{ label: page.copy.tola, values: page.chart.values, color: METAL_COLOR[id] }]}
              visible={countSince(page.chart.dates, RANGE_DAYS[range])}
            />
            <RangeTabs ranges={DAILY_RANGES} value={range} onChange={setRange} />
          </div>
          <RateTable head={[page.copy.date, page.copy.tola, page.copy.tenGram]} rows={page.rows.map((r) => ({ key: r.date, cells: [r.date, r.tola, r.tenGram] }))} />
        </div>
      ) : null}
    </PageShell>
  );
}

const forexRoute = getRouteApi("/forex/$code");

/** `/forex/$code`: today's NRB buying and selling rate, a year's chart, then the last 30 days. */
export function ForexDetail() {
  const code = forexRoute.useParams().code.toUpperCase();
  const page = useForexDetail(code);
  const [range, setRange] = useState<NepseRange>("1M");
  useRouteLoading(page.status === "loading");
  return (
    <PageShell showRelatedLinks={false}>
      <MarketHeader
        title={page.card ? `${page.card.code} · ${page.card.name}` : code}
        subtitle={page.card?.perUnit ?? page.copy.subtitle}
        right={<StarButton kind="forex" id={code} />}
      />
      {page.card ? (
        <div className="flex flex-col gap-4">
          <div className="flex gap-3">
            {[
              [page.copy.buy, page.card.buy],
              [page.copy.sell, page.card.sell],
            ].map(([label, value]) => (
              <div key={label} className="flex-1 rounded-2xl border border-border bg-card p-3">
                <span className="block text-xs text-muted-foreground">{label}</span>
                <span className="block text-xl font-bold tabular-nums">{value}</span>
                {label === page.copy.sell && page.card?.change ? <Change up={page.card.rising} text={page.card.change} /> : null}
              </div>
            ))}
          </div>
          <p className="m-0 text-xs text-muted-foreground">{page.copy.source}</p>
          <h2 className="m-0 text-base font-bold">{page.copy.history}</h2>
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3">
            <MarketChart
              labels={page.chart.labels}
              format={page.chart.format}
              lines={page.chart.series.map((s) => ({ label: s.label, values: s.values, color: s.key === "buy" ? "var(--secondary)" : "var(--primary)" }))}
              visible={countSince(page.chart.dates, RANGE_DAYS[range])}
            />
            <RangeTabs ranges={DAILY_RANGES} value={range} onChange={setRange} />
          </div>
          <RateTable
            head={[page.copy.date, page.copy.buy, page.copy.sell]}
            rows={page.rows.map((r) => ({ key: r.date, cells: [r.date, r.buy, r.sell], change: r.change ? { text: r.change, up: r.rising } : null }))}
          />
        </div>
      ) : null}
    </PageShell>
  );
}
