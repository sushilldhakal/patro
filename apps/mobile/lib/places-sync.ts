import { useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { deviceDataSettled, registerDeviceList } from "@vedic-patro/features/account";
import { MAX_SAVED_PLACES, PLACES_STORAGE_KEY, type WeatherPlacesStorage } from "@vedic-patro/features/weather";
import { authFetch } from "@/lib/auth/client";

/** `{places: [{id, label, params}], primaryId}` as use-weather-places writes it. */
type Saved = { places: { id: string }[]; primaryId: string };
/** Changes wait this long before the account copy is written, so quick edits make one request. */
const SAVE_DELAY_MS = 800;

/** The signed-in account (user id): saves go up bound to it, never with another account's tokens. */
let account: string | null = null;
/** The account's list has come down: only then may this device's list replace it. */
let accountLoaded = false;
/** The last write to the account failed: the next change, sign-in or sign-out sends it again. */
let saveFailed = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
/** The signed-in account lacks changes on this device; parked at sign-out if still so. */
let pending = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

function cancelSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
}

// Bound to the account it was made in: after a switch it is refused, never sent with the new tokens.
const put = (raw: string, owner: string) =>
  authFetch("/places", { method: "PUT", body: raw, account: owner }).then(
    () => void ((saveFailed = false), (pending = false)),
    () => void (saveFailed = true),
  );

function saveToAccount(raw: string) {
  if (account !== null) pending = true;
  if (account === null || !accountLoaded) return;
  cancelSave();
  const owner = account;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void put(raw, owner);
  }, SAVE_DELAY_MS);
}

// Which account the device copy belongs to is settled centrally (features/account/device-data.ts).
registerDeviceList({
  name: "places",
  clear: async () => {
    cancelSave();
    saveFailed = false;
    pending = false;
    await AsyncStorage.removeItem(PLACES_STORAGE_KEY);
    changed();
  },
  unsent: async () => (pending ? parse(await AsyncStorage.getItem(PLACES_STORAGE_KEY)) : null),
  // Folded into the device list; the account's load adds what it lacks and saves.
  restore: async (parked) => {
    const back = parse(JSON.stringify(parked ?? null));
    if (!back) return;
    const merged = mergePlaces(parse(await AsyncStorage.getItem(PLACES_STORAGE_KEY)), back);
    if (merged) await AsyncStorage.setItem(PLACES_STORAGE_KEY, JSON.stringify(merged));
    pending = true;
    changed();
  },
  flush: async () => {
    if (account === null || !accountLoaded || !(saveFailed || saveTimer)) return;
    const owner = account;
    cancelSave();
    const raw = await AsyncStorage.getItem(PLACES_STORAGE_KEY);
    if (raw) await put(raw, owner);
  },
});

/** The saved places (place picker and weather): plain AsyncStorage, copied to the account when signed in. */
export const placesStorage: WeatherPlacesStorage = {
  read: (key) => AsyncStorage.getItem(key),
  write: (key, value) => {
    void AsyncStorage.setItem(key, value);
    if (key === PLACES_STORAGE_KEY) saveToAccount(value);
  },
  subscribe: (onChange) => {
    listeners.add(onChange);
    return () => void listeners.delete(onChange);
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
 * comes down (places added on this device are kept after it) and every change goes back up. Leaving an
 * account drops the device copy (settleDeviceData), so the next person starts with their own places.
 */
export function usePlacesSync(next: string | null) {
  useEffect(() => {
    // A save still waiting belongs to the account it was made in; never send it with another's tokens.
    cancelSave();
    saveFailed = false;
    account = next;
    // Until this account's list arrives nothing is written back, or this device's list would replace it.
    accountLoaded = false;
    if (next === null) return;
    let live = true;
    let attempt = 0;
    let retry: ReturnType<typeof setTimeout> | null = null;
    // The device copy is read only once it is known to be this account's (or a guest's).
    const load = () =>
      void Promise.all([
        authFetch<Saved | null>("/places", { account: next }),
        deviceDataSettled().then(() => AsyncStorage.getItem(PLACES_STORAGE_KEY)),
      ]).then(
        ([remote, local]) => {
          if (!live) return;
          accountLoaded = true;
          const merged = mergePlaces(remote, parse(local));
          if (!merged) return;
          const raw = JSON.stringify(merged);
          void AsyncStorage.setItem(PLACES_STORAGE_KEY, raw).then(changed);
          if (!remote || merged.places.length !== remote.places.length) saveToAccount(raw);
          else pending = false;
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
  }, [next]);
}
