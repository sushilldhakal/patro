import { createWatchlist } from "@vedic-patro/features/market";
import { deviceStore } from "@/lib/device-store";

export type { WatchKind } from "@vedic-patro/features/market";
const KEY = "market.watchlist";

export const { useWatchlistSync, useWatchlist, useWatchlistAll, removeWatched } = createWatchlist({
  read: async () => (await deviceStore.get<string[]>(KEY)) ?? [],
  write: (ids) => void deviceStore.set(KEY, ids),
});
