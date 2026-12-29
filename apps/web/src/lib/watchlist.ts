import { createWatchlist } from "@vedic-patro/features/market";
import { getLocalStorageItem, setLocalStorageItem } from "@vedic-patro/ui/browser-storage";

export type { WatchKind } from "@vedic-patro/features/market";
const KEY = "market.watchlist";

export const { useWatchlistSync, useWatchlist, useWatchlistAll, removeWatched } = createWatchlist({
  read: () => {
    try {
      const saved: unknown = JSON.parse(getLocalStorageItem(KEY) ?? "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  },
  write: (ids) => setLocalStorageItem(KEY, JSON.stringify(ids)),
});
