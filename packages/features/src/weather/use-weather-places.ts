/**
 * The weather page's own places: "here" (the device's GPS, else the app's chosen place) and the
 * places the reader added with "+". The reader marks one primary: the page opens on it. Adding a
 * place never touches the app's location, so no other page moves.
 */
import { useEffect, useRef, useState } from "react";
import { fetchNearestCity, type LocationParams } from "@vedic-patro/api-client";
import {
  DEFAULT_PANCHANGA_LOCATION,
  cityToLocation,
  type PanchangaLocation,
} from "@vedic-patro/read-models/geography/panchanga-location";
import type { LocateDevice } from "../panchanga/use-location-selector";

/** Where the list is kept: `read` may answer now (web) or later (device). Same shape as the vastu planner's. */
export type WeatherPlacesStorage = {
  read: (key: string) => string | null | Promise<string | null>;
  write: (key: string, value: string) => void;
  /** Calls back when the list was replaced from outside (the account's came down, or an account's was dropped). */
  subscribe?: (onChange: () => void) => () => void;
};

export type WeatherPlace = {
  id: string;
  label: string;
  params: LocationParams;
};
/** `here`: the GPS position's city name and time zone, kept so "here" is known at once next time (key = rounded lat,lon). */
type Saved = { places: WeatherPlace[]; primaryId: string; here?: { key: string; label: string; timezone?: string } };

/** The first page: GPS, or the app's place when GPS is refused. */
export const HERE_ID = "here";
/** Where the list is kept; the app also syncs it with the account under this key. */
export const PLACES_STORAGE_KEY = "weather.places.v1";
/** The account keeps at most this many saved places (apps/rust accounts/places.rs); more are not added. */
export const MAX_SAVED_PLACES = 50;
const STORAGE_KEY = PLACES_STORAGE_KEY;
/** Give up on GPS after this long (a permission prompt left open, no fix indoors). */
const GPS_WAIT_MS = 12_000;

/** Kathmandu is on every list and can't be removed. */
export const KATHMANDU_ID = `city:${DEFAULT_PANCHANGA_LOCATION.params.city_id}`;
const KATHMANDU: WeatherPlace = { id: KATHMANDU_ID, ...DEFAULT_PANCHANGA_LOCATION };

/**
 * The pinned place, matched by place rather than id: a Kathmandu saved earlier from search or the
 * Nepal list has its own id (coordinates, another city id), and must not show up as a second copy.
 */
export function isKathmandu(p: WeatherPlace): boolean {
  if (p.id === KATHMANDU_ID || p.params.city_id === DEFAULT_PANCHANGA_LOCATION.params.city_id) return true;
  if (p.params.city_id != null) return false; // another city
  const { lat, lon } = p.params;
  /* Within ~2 km of the centre (27.7172 N, 85.3240 E): takes the Nepal list's Kathmandu (27.7, 85.3167,
     1.9 km off) but never Lalitpur (27.6833, 85.3333) or Kirtipur, which are their own places. */
  return lat != null && lon != null && Math.abs(lat - 27.7172) < 0.02 && Math.abs(lon - 85.324) < 0.01;
}

/**
 * The same place under another id: one city id, or coordinates within ~1 km (a city from search and the
 * same town from the Nepal list, or GPS, differ by a few hundred metres and carry different ids).
 * Two different city ids are never the same place, and neighbouring towns (Lalitpur, Kathmandu) stay apart.
 */
export function samePlace(a: LocationParams, b: LocationParams): boolean {
  if (a.city_id != null && b.city_id != null) return a.city_id === b.city_id;
  // Kathmandu is stored by city id only, the Nepal list's Kathmandu by coordinates only.
  if (isKathmandu({ id: "", label: "", params: a }) && isKathmandu({ id: "", label: "", params: b })) return true;
  return a.lat != null && a.lon != null && b.lat != null && b.lon != null &&
    Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lon - b.lon) < 0.01;
}

export function placeId(params: LocationParams): string {
  return params.city_id != null
    ? `city:${params.city_id}`
    : `geo:${params.lat?.toFixed(2)},${params.lon?.toFixed(2)}`;
}

export function parseSavedPlaces(raw: string | null): Saved {
  try {
    const v = raw ? (JSON.parse(raw) as Partial<Saved>) : null;
    const kept = Array.isArray(v?.places)
      ? v.places.filter((p) => p && typeof p.id === "string" && p.params)
      : [];
    // One Kathmandu: lists saved before it was pinned get it at the top; a list that already had one
    // keeps that one (the primary if two), dropping the pinned copy an earlier version added.
    const ktm = kept.filter(isKathmandu);
    const keep =
      ktm.find((p) => p.id === v?.primaryId) ?? ktm.find((p) => p.id !== KATHMANDU_ID) ?? ktm[0];
    const once = keep ? kept.filter((p) => !isKathmandu(p) || p === keep) : [KATHMANDU, ...kept];
    // A place saved twice under two ids (an earlier version matched by id only): keep the first, or the primary.
    const places: WeatherPlace[] = [];
    for (const p of once) {
      const at = places.findIndex((q) => samePlace(q.params, p.params));
      if (at < 0) places.push(p);
      else if (p.id === v?.primaryId) places[at] = p;
    }
    const here =
      v?.here && typeof v.here.key === "string" && typeof v.here.label === "string" ? v.here : undefined;
    const primaryId =
      typeof v?.primaryId === "string" &&
      (v.primaryId === HERE_ID || places.some((p) => p.id === v.primaryId))
        ? v.primaryId
        : HERE_ID;
    return { places, primaryId, here };
  } catch {
    return { places: [KATHMANDU], primaryId: HERE_ID };
  }
}

export function useWeatherPlaces({
  location,
  locate,
  storage,
}: {
  location: PanchangaLocation;
  locate?: LocateDevice;
  storage?: WeatherPlacesStorage;
}) {
  // GPS once per visit; the app's place when it is refused or slow.
  const [gps, setGps] = useState<{ lat: number; lon: number } | null>(null);
  const [gpsState, setGpsState] = useState<"trying" | "on" | "off">(
    locate ? "trying" : "off",
  );
  useEffect(() => {
    if (!locate) return;
    let live = true;
    const timer = setTimeout(
      () => live && setGpsState((s) => (s === "trying" ? "off" : s)),
      GPS_WAIT_MS,
    );
    locate()
      .then(({ lat, lon }) => {
        if (!live) return;
        // ~1 km: the server snaps to the nearest city anyway, and the exact position never leaves the device.
        setGps({
          lat: Math.round(lat * 100) / 100,
          lon: Math.round(lon * 100) / 100,
        });
        setGpsState((s) => (s === "trying" ? "on" : s));
      })
      .catch(() => live && setGpsState("off"))
      .finally(() => clearTimeout(timer));
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [locate]);

  const [saved, setSaved] = useState<Saved>({ places: [KATHMANDU], primaryId: HERE_ID });
  const [loaded, setLoaded] = useState(!storage);
  const [index, setIndex] = useState(0);
  const opened = useRef(false);
  useEffect(() => {
    if (!storage) return;
    let live = true;
    let reads = 0;
    const read = () => {
      const n = ++reads;
      void Promise.resolve(storage.read(STORAGE_KEY)).then((raw) => {
      if (!live || n !== reads) return;
      const next = parseSavedPlaces(raw);
      setSaved(next);
      setLoaded(true);
      // Open on the primary place, once.
      if (!opened.current) {
        opened.current = true;
        const at =
          next.primaryId === HERE_ID
            ? 0
            : next.places.findIndex((p) => p.id === next.primaryId) + 1;
        setIndex(Math.max(0, at));
      } else setIndex((i) => Math.min(i, next.places.length));
      });
    };
    read();
    // An open screen shows the new list at once, and never writes the old one back over it.
    const unsubscribe = storage.subscribe?.(read);
    return () => {
      live = false;
      unsubscribe?.();
    };
  }, [storage]);
  const persist = (next: Saved) => {
    setSaved(next);
    storage?.write(STORAGE_KEY, JSON.stringify(next));
  };

  // Name the GPS position once (nearest city) and keep the name with the list, so "here" is never just "Current location".
  const gpsKey = gps ? `${gps.lat},${gps.lon}` : null;
  const savedRef = useRef(saved);
  savedRef.current = saved;
  useEffect(() => {
    if (!gps || !gpsKey || !loaded || (savedRef.current.here?.key === gpsKey && savedRef.current.here.timezone)) return;
    let live = true;
    fetchNearestCity(gps.lat, gps.lon)
      .then(({ city }) => {
        if (!live) return;
        const next = { ...savedRef.current, here: { key: gpsKey, label: cityToLocation(city).label, timezone: city.timezone } };
        setSaved(next);
        storage?.write(STORAGE_KEY, JSON.stringify(next));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [gps, gpsKey, loaded, storage]);

  const usingGps = gpsState === "on" && gps != null;
  const here: WeatherPlace = {
    id: HERE_ID,
    // While GPS is still answering, the last known GPS name stands in.
    label: usingGps
      ? saved.here?.key === gpsKey ? saved.here.label : ""
      : gpsState === "trying" ? (saved.here?.label ?? "") : location.label,
    // With its zone: chosen as the app's place (or a birth place) without one, it was read on Nepal's clock.
    params: usingGps ? { ...gps, ...(saved.here?.key === gpsKey && saved.here.timezone ? { timezone: saved.here.timezone } : {}) } : location.params,
  };
  const pages = [here, ...saved.places];
  const at = Math.min(index, pages.length - 1);
  const current = pages[at]!;

  return {
    pages,
    index: at,
    current,
    primaryId: saved.primaryId,
    /** "Here" is waiting for GPS: no request yet, so it does not load the app's place first. */
    waiting: current.id === HERE_ID && gpsState === "trying",
    usingGps: current.id === HERE_ID && usingGps,
    /** GPS answered: "here" is the device's position (for any page, not only the current one). */
    gpsOn: usingGps,
    select: (i: number) => setIndex(Math.max(0, Math.min(pages.length - 1, i))),
    next: () => setIndex((i) => Math.min(pages.length - 1, i + 1)),
    prev: () => setIndex((i) => Math.max(0, i - 1)),
    /** Adds a place (or finds it if already there), optionally as primary, and shows it. */
    add: (place: PanchangaLocation, primary: boolean) => {
      // Already there (any id, or the city GPS shows as "here"): show that one instead of a second copy.
      const label = place.label.trim().toLowerCase();
      if (usingGps && (samePlace(here.params, place.params) || (here.label !== "" && here.label.trim().toLowerCase() === label))) {
        persist({ ...saved, primaryId: primary ? HERE_ID : saved.primaryId });
        setIndex(0);
        return;
      }
      const exists = saved.places.findIndex((p) => p.id === placeId(place.params) || samePlace(p.params, place.params));
      if (exists < 0 && saved.places.length >= MAX_SAVED_PLACES) return;
      const id = exists >= 0 ? saved.places[exists]!.id : placeId(place.params);
      const places =
        exists >= 0
          ? saved.places
          : [...saved.places, { id, label: place.label, params: place.params }];
      persist({ ...saved, places, primaryId: primary ? id : saved.primaryId });
      setIndex((exists >= 0 ? exists : places.length - 1) + 1);
    },
    makePrimary: (id: string) => persist({ ...saved, primaryId: id }),
    /** A saved place's own name ("Home", "Ama's house"); its city and coordinates stay. */
    rename: (id: string, label: string) => {
      const name = label.trim();
      if (name) persist({ ...saved, places: saved.places.map((p) => (p.id === id ? { ...p, label: name } : p)) });
    },
    remove: (id: string) => {
      if (saved.places.some((p) => p.id === id && isKathmandu(p))) return;
      const places = saved.places.filter((p) => p.id !== id);
      persist({
        ...saved,
        places,
        primaryId: saved.primaryId === id ? HERE_ID : saved.primaryId,
      });
      setIndex((i) => Math.min(i, places.length));
    },
  };
}
