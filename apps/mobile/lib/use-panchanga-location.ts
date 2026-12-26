import { useCallback, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { fetchNearestCity } from "@vedic-patro/api-client";
import { searchCities } from "@/lib/api";
import {
  DEFAULT_PANCHANGA_LOCATION as BASE_DEFAULT_LOCATION,
  displayLocationLabel as displayFullLocationLabel,
  hasCoords,
  healStoredLocation as healSharedLocation,
  type PanchangaLocation,
} from "@vedic-patro/read-models/geography/panchanga-location";
import { KATHMANDU } from "@vedic-patro/domain/astronomy/sky3d/horizon";

export {
  resolveLocationTimezone,
  type PanchangaLocation,
} from "@vedic-patro/read-models/geography/panchanga-location";

const STORAGE_KEY = "vedicPatroLocation";

const DEFAULT_CITY_ID = 1283240;

/* Coordinates ride along with the city_id: client-side geometry (the 3D sky's
   observer frame and its "you are here" pin) has no way to turn an id into a
   place, and without them it silently falls back to a fixed point. */
export const DEFAULT_PANCHANGA_LOCATION: PanchangaLocation = {
  ...BASE_DEFAULT_LOCATION,
  params: {
    ...BASE_DEFAULT_LOCATION.params,
    lat: KATHMANDU.lat,
    lon: KATHMANDU.lon,
    timezone: "Asia/Kathmandu",
  },
};

/**
 * The shared repair of old stored places, plus the app's own: entries written
 * before places carried coordinates hold a bare default city_id, which can be
 * filled in from here (anything else needs `backfillCoords` below).
 */
function healStoredLocation(loc: PanchangaLocation): PanchangaLocation {
  if (!hasCoords(loc) && loc.params.city_id === DEFAULT_CITY_ID) {
    return { ...loc, params: { ...loc.params, lat: KATHMANDU.lat, lon: KATHMANDU.lon } };
  }
  return healSharedLocation(loc);
}

/** A saved place missing its coordinates or its time zone: without a zone every clock on the page reads Nepal time. */
function needsBackfill(loc: PanchangaLocation): boolean {
  return loc.params.city_id != null ? !hasCoords(loc) || !loc.params.timezone : hasCoords(loc) && !loc.params.timezone;
}

/**
 * Last resort for a stored city_id with no coordinates: there is no look-up-by-id
 * endpoint, but the label still carries the city's name, so search for it and take
 * the coordinates off the row whose id matches. Failure just leaves the location
 * as-is — the API side of it works either way.
 */
async function backfillCoords(loc: PanchangaLocation): Promise<PanchangaLocation> {
  const { city_id: id, lat, lon } = loc.params;
  if (!needsBackfill(loc)) return loc;
  if (id == null) {
    const timezone = await fetchNearestCity(lat!, lon!).then((r) => r.city.timezone, () => null);
    return timezone ? { ...loc, params: { ...loc.params, timezone } } : loc;
  }

  const name = loc.label.split(",")[0]?.trim();
  if (!name || name.length < 2) return loc;

  try {
    const { cities } = await searchCities(name, 15);
    const match = cities.find((c) => c.id === id);
    if (!match) return loc;
    return {
      ...loc,
      params: {
        ...loc.params,
        lat: loc.params.lat ?? match.lat,
        lon: loc.params.lon ?? match.lon,
        timezone: loc.params.timezone ?? match.timezone,
      },
    };
  } catch {
    return loc;
  }
}

/**
 * Reads the saved place from SecureStore only — no network. A stored city id with
 * no coordinates is repaired afterwards by `backfillCoords`; waiting for that
 * lookup here left the Panchanga screen on a spinner whenever the connection was
 * slow or down.
 */
async function readStoredLocation(): Promise<PanchangaLocation> {
  try {
    const raw = await SecureStore.getItemAsync(STORAGE_KEY);
    if (!raw) return DEFAULT_PANCHANGA_LOCATION;
    const parsed = JSON.parse(raw) as PanchangaLocation;
    if (!parsed?.label || !parsed?.params) return DEFAULT_PANCHANGA_LOCATION;
    const healed = healStoredLocation(parsed);
    if (JSON.stringify(healed) !== raw) {
      SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(healed)).catch(() => {});
    }
    return healed;
  } catch {
    return DEFAULT_PANCHANGA_LOCATION;
  }
}

/**
 * The saved place, read once per process. Every screen used to read SecureStore
 * on mount and render Kathmandu until it answered, so anyone with another place
 * saved fetched each page twice — Kathmandu first, then their own. The root
 * layout primes this before the splash hides, so screens start on the right place.
 */
let sharedLocation: PanchangaLocation | null = null;
let sharedLocationLoad: Promise<PanchangaLocation> | null = null;

export function loadStoredLocation(): Promise<PanchangaLocation> {
  if (sharedLocation) return Promise.resolve(sharedLocation);
  sharedLocationLoad ??= readStoredLocation().then((stored) => {
    sharedLocation ??= stored;
    return sharedLocation;
  });
  return sharedLocationLoad;
}

/** Every mounted `usePanchangaLocation`: a place picked anywhere (the toolbar's location button) moves them all. */
const locationListeners = new Set<(next: PanchangaLocation) => void>();

function saveLocation(next: PanchangaLocation) {
  sharedLocation = next;
  SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  locationListeners.forEach((fn) => fn(next));
  void repairLocation(next);
}

const BACKFILL_TIMEOUT_MS = 4000;

/** Fills in what a place is missing, with a deadline; dropped if another was picked meanwhile. Gives the place to use. */
async function repairLocation(place: PanchangaLocation): Promise<PanchangaLocation> {
  if (!needsBackfill(place)) return place;
  const healed = await Promise.race([
    backfillCoords(place),
    new Promise<PanchangaLocation>((resolve) => setTimeout(() => resolve(place), BACKFILL_TIMEOUT_MS)),
  ]);
  if (healed !== place && !needsBackfill(healed) && sharedLocation === place) saveLocation(healed);
  return sharedLocation ?? healed;
}

/**
 * The saved place for work off the screen (widgets, the Lock Screen card, notifications), repaired first: without
 * its zone the card measured Melbourne's sunrise and sunset on Nepal's clock.
 */
export async function loadRepairedLocation(): Promise<PanchangaLocation> {
  return repairLocation(await loadStoredLocation());
}

export function usePanchangaLocation(initial?: PanchangaLocation) {
  const [location, setLocationState] = useState<PanchangaLocation>(
    initial ?? sharedLocation ?? DEFAULT_PANCHANGA_LOCATION,
  );
  const [ready, setReady] = useState(Boolean(initial) || sharedLocation != null);

  useEffect(() => {
    if (initial) return;
    let active = true;
    loadStoredLocation().then((stored) => {
      if (!active) return;
      setLocationState(stored);
      setReady(true);
      void repairLocation(stored);
    });
    return () => {
      active = false;
    };
  }, [initial]);

  useEffect(() => {
    if (initial) return;
    locationListeners.add(setLocationState);
    return () => {
      locationListeners.delete(setLocationState);
    };
  }, [initial]);

  const setLocation = useCallback((next: PanchangaLocation) => {
    setLocationState(next);
    saveLocation(next);
  }, []);

  return { location, setLocation, ready };
}

/** Short place name (city only) for the app's compact headers. */
export function displayLocationLabel(
  location: PanchangaLocation | null | undefined,
  apiName?: string | null,
  lang = "ne",
): string {
  return displayFullLocationLabel(location ?? DEFAULT_PANCHANGA_LOCATION, apiName, lang)
    .split(",")[0]!
    .trim();
}
