import { nepseNumber, useForexRates, useMetalPrices, useNepseLive } from "@vedic-patro/features/home";
import { useLocale } from "@/i18n/locale";
import { useWatchlistAll } from "@/lib/watchlist";

/** One starred item ready to draw: who it is, its price and change, and its page. */
export type WatchRow = {
  entry: string;
  avatar: string;
  title: string;
  subtitle: string;
  value: string;
  up: boolean | null;
  percent?: number;
  text?: string;
  /** For sorting by change: percent, or the signed rupee change. */
  move: number;
  href: string;
};

/** Every starred scrip, currency and metal in the order starred, with today's numbers. */
export function useWatchRows(): WatchRow[] {
  const { t, digits } = useLocale();
  const all = useWatchlistAll();
  const live = useNepseLive();
  const forex = useForexRates();
  const metals = useMetalPrices();
  return all.flatMap((entry): WatchRow[] => {
    const [kind, id] = entry.split(":") as [string, string];
    if (kind === "share") {
      const s = live.data?.stocks.find((x) => x.symbol === id);
      return s
        ? [{ entry, avatar: s.symbol, title: s.name ?? s.symbol, subtitle: `${s.symbol} · ${t("market.shares_kicker")}`, value: digits(nepseNumber(s.ltp)), up: s.change === 0 ? null : s.change > 0, percent: s.percent, move: s.percent, href: `/nepse/${s.symbol}` }]
        : [];
    }
    if (kind === "forex") {
      const c = forex.cards.find((x) => x.code === id);
      return c
        ? [{ entry, avatar: c.code, title: c.name, subtitle: `${c.code} · ${c.perUnit}`, value: c.sell, up: c.change ? c.rising : null, text: c.change ?? "", move: c.change ? (c.rising ? 1 : -1) * Number.parseFloat(c.change) : 0, href: `/forex/${c.code}` }]
        : [];
    }
    const m = metals.cards.find((x) => x.id === id);
    return m ? [{ entry, avatar: m.name, title: m.name, subtitle: metals.copy.tola, value: m.tola, up: m.change ? m.rising : null, text: m.change ?? "", move: 0, href: `/metals/${m.id}` }] : [];
  });
}

