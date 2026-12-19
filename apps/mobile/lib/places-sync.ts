import { useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MAX_SAVED_PLACES, PLACES_STORAGE_KEY, type WeatherPlacesStorage } from "@vedic-patro/features/weather";
import { authFetch } from "@/lib/auth/client";

/** `{places: [{id, label, params}], primaryId}` as use-weather-places writes it. */
type Saved = { places: { id: string }[]; primaryId: string };
/** Changes wait this long before the account copy is written, so quick edits make one request. */
const SAVE_DELAY_MS = 800;

let signedIn = false;
/** The account's list has come down: only then may this device's list replace it. */
let accountLoaded = false;
/** The last write to the account failed: signing out keeps the device copy instead of losing it. */
let saveFailed = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
/** The account the device copy was last synced with: another account never inherits it. */
let owner: string | null = null;

function saveToAccount(raw: string) {
  if (!signedIn || !accountLoaded) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    // A failed write keeps the device copy; the next change or sign-in sends it again.
    void authFetch("/places", { method: "PUT", body: raw }).then(
      () => void (saveFailed = false),
      () => void (saveFailed = true),
    );
  }, SAVE_DELAY_MS);
}

/** The saved places (place picker and weather): plain AsyncStorage, copied to the account when signed in. */
export const placesStorage: WeatherPlacesStorage = {
  read: (key) => AsyncStorage.getItem(key),
  write: (key, value) => {
    void AsyncStorage.setItem(key, value);
    if (key === PLACES_STORAGE_KEY) saveToAccount(value);
  },
};

function parse(raw: string | null): Saved | null {
  try {
    const v = raw ? (JSON.parse(raw) as Saved) : null;
    return v && Array.isArray(v.places) && typeof v.primaryId === "string" ? v : null;
  } catch {
    return null;
  }
}

/** The account's list first, then places added on this device before signing in; the account's primary wins. */
function mergePlaces(account: Saved | null, device: Saved | null): Saved | null {
  if (!account) return device;
  const extra = (device?.places ?? []).filter((p) => !account.places.some((a) => a.id === p.id));
  // The server keeps at most MAX_SAVED_PLACES and refuses a longer list whole.
  return { ...account, places: [...account.places, ...extra].slice(0, MAX_SAVED_PLACES) };
}

/**
 * Keeps the saved places on the signed-in account, like the watchlist: on sign-in the account's list
 * comes down (places added on this device are kept after it) and every change goes back up. Signing out
 * clears the device copy, so the next person on the phone starts with their own places.
 */
export function usePlacesSync(account: string | null) {
  useEffect(() => {
    // A save still waiting belongs to the account it was made in; never send it with another's tokens.
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
      if (signedIn) saveFailed = true;
    }
    const inherited = account !== null && owner !== null && owner !== account;
    // shortcut: owner lives in memory, so after a restart a kept copy merges as if added signed out; persist it if that matters.
    if (account === null) {
      if (signedIn && !saveFailed) void AsyncStorage.removeItem(PLACES_STORAGE_KEY);
      signedIn = false;
      accountLoaded = false;
      return;
    }
    signedIn = true;
    owner = account;
    if (inherited) saveFailed = false;
    let live = true;
    let attempt = 0;
    let retry: ReturnType<typeof setTimeout> | null = null;
    // Until the account's list arrives nothing is written back, or this device's list would replace it.
    const load = () =>
      void Promise.all([authFetch<Saved | null>("/places"), inherited ? null : AsyncStorage.getItem(PLACES_STORAGE_KEY)]).then(
        ([account, local]) => {
          if (!live) return;
          accountLoaded = true;
          const merged = mergePlaces(account, parse(local));
          if (!merged) return;
          const raw = JSON.stringify(merged);
          void AsyncStorage.setItem(PLACES_STORAGE_KEY, raw);
          if (!account || merged.places.length !== account.places.length) saveToAccount(raw);
        },
        () => {
          if (live) retry = setTimeout(load, Math.min(60_000, 3_000 * 2 ** attempt++));
        },
      );
    load();
    return () => {
      live = false;
      if (retry) clearTimeout(retry);
    };
  }, [account]);
}
