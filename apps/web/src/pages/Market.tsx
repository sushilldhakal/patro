import { useState, type ReactNode } from "react";
import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeftRight, Clock, Gem, Repeat, TrendingUp, type LucideIcon } from "lucide-react";
import { brand, illustration, withAlpha } from "@vedic-patro/design-tokens";
import { cn } from "@vedic-patro/design-tokens/cn";
import { navMenuClasses as nav } from "@vedic-patro/design-tokens/classes/shell/nav-menu-classes";
import {
  convertForex,
  lakhGrouped,
  metalCost,
  nepseCrore,
  nepseNumber,
  useForexRates,
  useMarketDate,
  useMetalPrices,
  useNepseLive,
  useNepseMostTraded,
  useNepseMovers,
  type ForexSide,
  type MetalId,
  type MetalUnit,
} from "@vedic-patro/features/home";
import type { NepseQuote } from "@vedic-patro/api-client";
import { PageShell } from "@/components/PageShell";
import {
  Change,
  MarketHeader,
  MarketSection,
  MetalPriceLines,
  PillSwitch,
  QuoteRow,
  RateTable,
  SearchField,
  SymbolAvatar,
} from "@/components/market/MarketParts";
import { useLocale } from "@/i18n/locale";
import { useAuth } from "@/lib/auth/AuthContext";
import { useRouteLoading } from "@/lib/route-loading";
import { useWatchlist, useWatchlistSync, type WatchKind } from "@/lib/watchlist";

const routeApi = getRouteApi("/market");

type Tab = "metals" | "forex" | "shares";
const TINT = { gold: brand.gold, gold22: brand.saffronBright, silver: illustration.gray58, forex: brand.green } as const;
const metalTint = (id: MetalId) => TINT[id];

/** `/market`: gold and silver, foreign currency and shares, as tabs (the app's market page). */
export function Market() {
  const { t } = useLocale();
  const auth = useAuth();
  useWatchlistSync(auth.isAuthenticated);
  useRouteLoading(false);
  const search = routeApi.useSearch();
  const navigate = useNavigate({ from: "/market" });
  const tab: Tab = search.tab === "forex" || search.tab === "shares" ? search.tab : "metals";
  const tabs: { id: Tab; label: string; Icon: LucideIcon }[] = [
    { id: "metals", label: t("market.tab_metals"), Icon: Gem },
    { id: "forex", label: t("market.tab_forex"), Icon: Repeat },
    { id: "shares", label: t("market.tab_shares"), Icon: TrendingUp },
  ];
  return (
    <PageShell showRelatedLinks={false}>
      <MarketHeader title={t("market.title")} />
      <div role="tablist" aria-label={t("market.title")} className={cn(nav.joinedTabs, "mb-4")}>
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={id === tab}
            onClick={() => void navigate({ search: { tab: id }, replace: true })}
            className={cn(nav.tab, nav.hubTab, id === tab ? nav.tabOn : nav.tabOff)}
          >
            <Icon size={16} strokeWidth={1.9} aria-hidden className="shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-4">{tab === "metals" ? <MetalsTab /> : tab === "forex" ? <ForexTab /> : <SharesTab />}</div>
    </PageShell>
  );
}

export default Market;

/** The tab's opening card on a wash of its colour: kicker, title, a line about the source, the date. */
function Hero({ tint, Icon, kicker, title, body, chip }: { tint: string; Icon: LucideIcon; kicker: string; title: string; body: string; chip: string }) {
  return (
    <section
      className="rounded-3xl border p-4"
      style={{ borderColor: withAlpha(tint, 0.35), backgroundImage: `linear-gradient(to bottom, ${withAlpha(tint, 0.32)}, ${withAlpha(tint, 0.06)})` }}
    >
      <p className="m-0 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Icon size={18} aria-hidden />
        {kicker}
      </p>
      <h2 className="mt-2 mb-0 text-2xl font-extrabold">{title}</h2>
      <p className="mt-1 mb-0 text-base leading-relaxed text-muted-foreground">{body}</p>
      {chip ? (
        <p className="mt-3 mb-0 inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm">
          <Clock size={16} aria-hidden className="text-muted-foreground" />
          {chip}
        </p>
      ) : null}
    </section>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4">
      <h2 className="m-0 flex items-center gap-2 text-lg font-bold">
        <span aria-hidden className="h-5 w-1 rounded-full bg-secondary" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function AmountInput({ value, onChange, prefix, label }: { value: string; onChange: (v: string) => void; prefix: string; label: string }) {
  return (
    <label className="flex items-center gap-2 rounded-2xl border border-border bg-background px-4 py-3">
      <span className="text-xl font-bold text-muted-foreground">{prefix}</span>
      <input
        inputMode="decimal"
        aria-label={label}
        value={value}
        placeholder="0"
        onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ""))}
        className="min-w-0 flex-1 bg-transparent text-xl font-bold outline-none"
      />
    </label>
  );
}

function ResultBox({ label, value, unit, line }: { label: string; value: string; unit: string; line: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-secondary/40 bg-secondary/10 p-4">
      <span className="text-sm font-semibold text-secondary">{label}</span>
      <span className="flex flex-wrap items-baseline gap-2">
        <span className="text-4xl font-extrabold tabular-nums">{value}</span>
        <span className="text-base font-semibold text-muted-foreground">{unit}</span>
      </span>
      {line ? <span className="text-sm text-muted-foreground">{line}</span> : null}
    </div>
  );
}

/** Two cards side by side on a wide screen, one under the other on a phone. */
const Wide = ({ children }: { children: ReactNode }) => <div className="grid gap-4 lg:grid-cols-2">{children}</div>;

/** 148.66 → "१४८.६६", 160000 → "१,६०,०००.००": lakh grouping, two decimals. */
function useMoney() {
  const { digits } = useLocale();
  return (v: number) => {
    const [whole, frac] = Math.abs(v).toFixed(2).split(".");
    return digits(`${v < 0 ? "-" : ""}${lakhGrouped(Number(whole))}.${frac}`);
  };
}

function MetalsTab() {
  const { t, digits } = useLocale();
  const metals = useMetalPrices();
  const money = useMoney();
  const [metal, setMetal] = useState<MetalId>("gold");
  const [unit, setUnit] = useState<MetalUnit>("tola");
  const [qty, setQty] = useState("1");
  const card = metals.cards.find((c) => c.id === metal) ?? null;
  const cost = card ? metalCost(Number(qty || 0), unit, card.price) : null;
  const unitLabel = (u: MetalUnit) => t(`market.unit.${u}`);
  return (
    <>
      <Hero
        tint={TINT.gold}
        Icon={Gem}
        kicker={t("market.metal_kicker")}
        title={t("market.metal_hero")}
        body={t("market.metal_hero_body")}
        chip={metals.cards[0] ? t("market.date_chip", { date: metals.cards[0].date, source: "FENEGOSIDA" }) : ""}
      />
      {metals.status === "loading" ? <div className="h-48 animate-pulse rounded-3xl bg-muted" /> : null}
      <WatchlistRows
        kind="metal"
        rows={metals.cards.map((c) => ({
          id: c.id,
          avatar: c.name,
          title: c.name,
          subtitle: metals.copy.tola,
          value: c.tola,
          change: c.change ? { text: c.change, up: c.rising } : null,
          to: `/metals/${c.id}`,
        }))}
      />
      <Wide>
        {metals.cards.length ? (
          <Panel title={t("market.today_rates")}>
            {metals.cards.map((c) => (
              <Link
                key={c.id}
                to="/metals/$metal"
                params={{ metal: c.id }}
                className="rounded-2xl border p-3 text-foreground no-underline hover:bg-muted/60"
                style={{ borderColor: withAlpha(metalTint(c.id), 0.4) }}
              >
                <span className="text-lg font-bold">{c.name} ›</span>
                <MetalPriceLines card={c} tola={metals.copy.tola} tenGram={metals.copy.tenGram} />
              </Link>
            ))}
            <p className="m-0 text-xs text-muted-foreground">{t("metals.gold22_note")}</p>
          </Panel>
        ) : null}
        {card ? (
          <Panel title={t("market.calculator")}>
            <PillSwitch value={metal} onChange={setMetal} options={metals.cards.map((c) => ({ id: c.id, label: c.name }))} />
            <span className="text-sm font-medium text-muted-foreground">{t("market.weight")}</span>
            <AmountInput value={qty} onChange={setQty} prefix={unitLabel(unit)} label={t("market.weight")} />
            <PillSwitch value={unit} onChange={setUnit} options={(["tola", "aana", "gram"] as const).map((u) => ({ id: u, label: unitLabel(u) }))} />
            <ResultBox
              label={t("market.result")}
              value={cost === null ? "—" : t("metals.amount", { amount: money(cost) })}
              unit="NPR"
              line={`${digits(qty || "0")} ${unitLabel(unit)} ${card.name} · ${card.date}`}
            />
          </Panel>
        ) : null}
      </Wide>
    </>
  );
}

function ForexTab() {
  const { t, digits } = useLocale();
  const forex = useForexRates();
  const money = useMoney();
  const [amount, setAmount] = useState("1");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("NPR");
  const [side, setSide] = useState<ForexSide>("mid");
  const value = convertForex(Number(amount || 0), from, to, side, forex.cards);
  const date = forex.copy.source.split("·").pop()?.trim() ?? "";
  const options = [{ code: "NPR", name: t("market.npr") }, ...forex.cards.map((c) => ({ code: c.code, name: c.name }))];
  const currency = (label: string, code: string, set: (c: string) => void) => (
    <label className="flex flex-1 flex-col gap-1">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <select
        value={code}
        onChange={(e) => set(e.target.value)}
        aria-label={`${label} ${code}`}
        className="rounded-2xl border border-border bg-background px-4 py-3 text-xl font-bold"
      >
        {options.map((o) => (
          <option key={o.code} value={o.code}>
            {o.code} · {o.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <>
      <Hero
        tint={TINT.forex}
        Icon={Repeat}
        kicker={t("market.forex_kicker")}
        title={t("market.forex_hero")}
        body={t("market.forex_hero_body")}
        chip={date ? t("market.date_chip", { date, source: "NRB" }) : ""}
      />
      {forex.status === "loading" ? <div className="h-96 animate-pulse rounded-3xl bg-muted" /> : null}
      <WatchlistRows
        kind="forex"
        rows={forex.cards.map((c) => ({
          id: c.code,
          avatar: c.code,
          title: `${c.code} · ${c.name}`,
          subtitle: c.perUnit,
          value: c.sell,
          change: c.change ? { text: c.change, up: c.rising } : null,
          to: `/forex/${c.code}`,
        }))}
      />
      <Wide>
        {forex.cards.length ? (
          <Panel title={t("market.converter")}>
            <span className="text-sm font-medium text-muted-foreground">{t("market.amount")}</span>
            <AmountInput value={amount} onChange={setAmount} prefix={from} label={t("market.amount")} />
            <div className="flex items-end gap-3">
              {currency(t("market.from"), from, setFrom)}
              <button
                type="button"
                aria-label={t("market.swap")}
                onClick={() => {
                  setFrom(to);
                  setTo(from);
                }}
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:opacity-90"
              >
                <ArrowLeftRight size={22} aria-hidden />
              </button>
              {currency(t("market.to"), to, setTo)}
            </div>
            <PillSwitch
              value={side}
              onChange={setSide}
              options={[
                { id: "buy", label: forex.copy.buy },
                { id: "sell", label: forex.copy.sell },
                { id: "mid", label: t("market.mid") },
              ]}
            />
            <ResultBox
              label={t("market.result")}
              value={value === null ? "—" : money(value)}
              unit={to}
              line={value === null ? "" : t("market.rate_line", { amount: digits(amount || "0"), from, value: money(value), to, date })}
            />
          </Panel>
        ) : null}
        {forex.cards.length ? (
          <Panel title={t("market.rate_table")}>
            <RateTable
              head={[forex.copy.currency, forex.copy.buy, forex.copy.sell]}
              rows={forex.cards.map((c) => ({
                key: c.code,
                cells: [`${c.code} · ${c.name}`, c.buy, c.sell],
                sub: c.perUnit,
                change: c.change ? { text: c.change, up: c.rising } : null,
              }))}
              hrefOf={(code) => `/forex/${code}`}
            />
          </Panel>
        ) : null}
      </Wide>
    </>
  );
}

/** The starred rows of one kind, in the order they were starred; a hint when there are none. */
function WatchlistRows({
  kind,
  rows,
}: {
  kind: WatchKind;
  rows: { id: string; avatar: string; title: string; subtitle: string; value: string; change: { text: string; up: boolean } | null; to: string }[];
}) {
  const { t } = useLocale();
  const watch = useWatchlist(kind);
  const starred = watch.ids.flatMap((id) => rows.filter((r) => r.id === id));
  return (
    <MarketSection title={t("market.watchlist")}>
      {starred.length ? (
        starred.map((r) => (
          <QuoteRow
            key={r.id}
            avatar={r.avatar}
            title={r.title}
            subtitle={r.subtitle}
            value={r.value}
            change={r.change ? <Change up={r.change.up} text={r.change.text} /> : <Change up={null} text="" />}
            to={r.to}
          />
        ))
      ) : (
        <p className="m-0 py-2 text-sm text-muted-foreground">{t("market.watch_empty")}</p>
      )}
    </MarketSection>
  );
}

/** Rows shown before "show all", so the first paint stays light. */
const SHARES_FIRST = 30;

/** NEPSE: the day's totals, starred scrips, top movers, the most traded, then every traded scrip with search. */
function SharesTab() {
  const { t, digits } = useLocale();
  const live = useNepseLive();
  const day = useMarketDate();
  const watch = useWatchlist("share");
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const data = live.data;
  const stocks = data?.stocks ?? [];
  const q = query.trim().toLowerCase();
  const rows = stocks.filter((s) => !q || s.symbol.toLowerCase().includes(q) || (s.name ?? "").toLowerCase().includes(q));
  const shown = all || q ? rows : rows.slice(0, SHARES_FIRST);
  const watched = watch.ids.flatMap((id) => stocks.filter((s) => s.symbol === id));
  const time = data?.as_of?.slice(11, 16) ?? "";
  const chip = data ? t(data.market_open ? "market.shares_live" : "market.shares_closed", { date: data.date ? day(data.date) : "", time: digits(time) }) : "";
  const quoteRow = (s: NepseQuote) => (
    <QuoteRow
      key={s.symbol}
      avatar={s.symbol}
      title={s.symbol}
      subtitle={s.name}
      value={digits(nepseNumber(s.ltp))}
      change={<Change up={s.change === 0 ? null : s.change > 0} value={s.percent} />}
      to={`/nepse/${s.symbol}`}
    />
  );
  return (
    <>
      {q ? null : (
        <Hero tint={brand.blue} Icon={TrendingUp} kicker={t("market.shares_kicker")} title={t("market.shares_hero")} body={t("market.shares_hero_body")} chip={chip} />
      )}
      {live.isLoading ? <div className="h-96 animate-pulse rounded-3xl bg-muted" /> : null}
      {/* No prices (feed stopped, too old, or not loaded): say so, never show old ones. */}
      {live.unavailable ? (
        <p className="m-0 text-base text-muted-foreground">{t(live.data === undefined && live.isError ? "market.shares_error" : "market.shares_unavailable")}</p>
      ) : null}
      {data ? (
        <>
          <div className="flex">
            <SearchField value={query} onChange={setQuery} placeholder={t("market.shares_search")} />
          </div>
          {q ? (
            <MarketSection title={t("market.search_results", { count: digits(rows.length) })}>
              {rows.length ? rows.slice(0, 50).map(quoteRow) : <p className="m-0 py-2 text-sm text-muted-foreground">{t("market.search_none")}</p>}
            </MarketSection>
          ) : (
            <>
              <div className="flex gap-3">
                {[
                  [t("market.shares_turnover"), digits(nepseCrore(data.turnover))],
                  [t("market.shares_volume"), digits(nepseNumber(data.volume, 0))],
                  [t("market.shares_trades"), digits(nepseNumber(data.transactions, 0))],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0 flex-1 rounded-2xl border border-border bg-card p-3">
                    <span className="block text-xs text-muted-foreground">{label}</span>
                    <span className="block truncate text-base font-bold tabular-nums">{value}</span>
                  </div>
                ))}
              </div>
              <Wide>
                <MarketSection title={t("market.watchlist")} to="/watchlist">
                  {watched.length ? watched.slice(0, 5).map(quoteRow) : <p className="m-0 py-2 text-sm text-muted-foreground">{t("market.watch_empty")}</p>}
                </MarketSection>
                <TopMoversCard />
              </Wide>
              <MostTradedCard />
              <MarketSection title={t("market.shares_list", { count: digits(data.scrips) })}>
                {shown.map(quoteRow)}
                {!all && rows.length > SHARES_FIRST ? (
                  <button type="button" onClick={() => setAll(true)} className="rounded-full border border-border py-2.5 text-base font-semibold hover:bg-muted">
                    {t("market.shares_all", { count: digits(rows.length) })}
                  </button>
                ) : null}
              </MarketSection>
            </>
          )}
          <p className="m-0 text-xs text-muted-foreground">{t("market.shares_source")}</p>
        </>
      ) : null}
    </>
  );
}

/** Today's top gainers or losers as a 4 × 2 grid of badges; the title opens the full ranking. */
function TopMoversCard() {
  const { t } = useLocale();
  const [direction, setDirection] = useState<"up" | "down">("up");
  const movers = useNepseMovers(direction, "1D");
  if (!movers.live.data) return null;
  return (
    <MarketSection title={t("market.top_movers")} to={`/nepse/movers?direction=${direction}`}>
      <PillSwitch
        value={direction}
        onChange={setDirection}
        options={[
          { id: "up", label: t("market.top_gainers") },
          { id: "down", label: t("market.top_losers") },
        ]}
      />
      <div className="grid grid-cols-4 gap-y-2">
        {movers.list.slice(0, 8).map(({ quote: s, percent }) => (
          <Link
            key={s.symbol}
            to="/nepse/$symbol"
            params={{ symbol: s.symbol }}
            aria-label={`${s.symbol} ${percent.toFixed(2)}%`}
            className="flex flex-col items-center gap-0.5 py-1 text-foreground no-underline hover:opacity-80"
          >
            <SymbolAvatar label={s.symbol} />
            <span className="max-w-full truncate text-sm font-semibold">{s.symbol}</span>
            <Change up={percent > 0} value={percent} className="text-xs" />
          </Link>
        ))}
      </div>
    </MarketSection>
  );
}

/** The day's ten most traded scrips by rupees, as cards in a row; "view all" opens the full ranking. */
function MostTradedCard() {
  const { t, digits } = useLocale();
  const most = useNepseMostTraded("turnover", "1D");
  if (!most.live.data) return null;
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="m-0 text-lg font-bold">{t("market.most_traded")}</h2>
        <Link to="/nepse/most-traded" className="text-base font-semibold text-secondary no-underline">
          {t("common.view_all")} ›
        </Link>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {most.list.slice(0, 10).map(({ quote: s, turnover }, i) => (
          <Link
            key={s.symbol}
            to="/nepse/$symbol"
            params={{ symbol: s.symbol }}
            className="relative flex w-40 shrink-0 flex-col rounded-2xl border p-3 text-foreground no-underline hover:bg-muted/60"
            style={{ borderColor: withAlpha(brand.blue, 0.35), backgroundColor: withAlpha(brand.blue, 0.06) }}
          >
            <span aria-hidden className="absolute -top-1 right-2 text-5xl font-extrabold text-foreground/10">
              {digits(i + 1)}
            </span>
            <SymbolAvatar label={s.symbol} size={36} />
            <span className="mt-2 truncate text-base font-extrabold">{s.symbol}</span>
            {s.name ? <span className="truncate text-xs text-muted-foreground">{s.name}</span> : null}
            <span className="mt-3 text-base font-bold tabular-nums">{digits(nepseNumber(s.ltp))}</span>
            <Change up={s.change === 0 ? null : s.change > 0} value={s.percent} />
            <span className="truncate text-xs text-muted-foreground">{t("market.shares_turnover_short", { value: digits(nepseCrore(turnover)) })}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
