/**
 * Saved places kept only on the device (the website): parked under the leaving account at sign-out or a
 * switch, out of sight, and handed back when it signs in here again (account/device-data.ts). They are
 * never sent up, so the whole list is the account's unsent part. A guest's places stay and fold into the
 * next account. (The app syncs its places to the account instead: apps/mobile lib/places-sync.ts.)
 */
import { registerDeviceList } from "../account/device-data";
import { MAX_SAVED_PLACES, PLACES_STORAGE_KEY, type WeatherPlacesStorage } from "./use-weather-places";

type Saved = { places: { id: string }[]; primaryId: string };

export type DevicePlacesStore = {
  get: (key: string) => string | null;
  set: (key: string, value: string) => void;
  remove: (key: string) => void;
};

function parse(raw: string | null): Saved | null {
  try {
    const v = raw ? (JSON.parse(raw) as Saved) : null;
    return v && Array.isArray(v.places) && typeof v.primaryId === "string" ? v : null;
  } catch {
    return null;
  }
}

/** Registers the device's places with the account settling; returns the storage the weather pages use. */
export function registerDevicePlaces(store: DevicePlacesStore): WeatherPlacesStorage {
  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach((l) => l());
  registerDeviceList({
    name: "places",
    clear: () => {
      store.remove(PLACES_STORAGE_KEY);
      changed();
    },
    unsent: () => {
      const saved = parse(store.get(PLACES_STORAGE_KEY));
      return saved?.places.length ? saved : null;
    },
    // The places here first (a guest's, the newest), then parked ones not already in the list.
    restore: (parked) => {
      const back = parse(JSON.stringify(parked ?? null));
      if (!back) return;
      const here = parse(store.get(PLACES_STORAGE_KEY));
      const extra = back.places.filter((p) => !here?.places.some((h) => h.id === p.id));
      const merged = here ? { ...here, places: [...here.places, ...extra].slice(0, MAX_SAVED_PLACES) } : back;
      store.set(PLACES_STORAGE_KEY, JSON.stringify(merged));
      changed();
    },
  });
  return {
    read: store.get,
    write: store.set,
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => void listeners.delete(onChange);
    },
  };
}
