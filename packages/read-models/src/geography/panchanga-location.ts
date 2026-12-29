import type { LocationParams } from "@vedic-patro/api-client";
import { NEPAL_CITIES, localizeNepalCityLabel, nepalCityEnglishLabel } from "./cities/nepal-cities";
import { GENERIC_API_LOCATION_NAMES, hasDevanagari } from "@vedic-patro/domain/geography/panchanga-location";
import { validTimeZone } from "@vedic-patro/domain/calendar/zoned-time";

export * from "@vedic-patro/domain/geography/panchanga-location";

export interface PanchangaLocation {
  label: string;
  params: LocationParams;
}

export const DEFAULT_PANCHANGA_LOCATION: PanchangaLocation = {
  label: "Kathmandu, NP",
  params: { city_id: 1283240 },
};

/**
 * Best-effort IANA timezone for a location. City and coordinate selections carry
 * their own timezone; the default Kathmandu (and any city the API didn't tag)
 * falls back to Nepal time so "today" stays correct for the patro's home region.
 */
export function resolveLocationTimezone(location: PanchangaLocation): string {
  return location.params.timezone ?? "Asia/Kathmandu";
}

/** True once the location can drive client-side geometry, not just an API call. */
export function hasCoords(loc: PanchangaLocation): boolean {
  return loc.params.lat != null && loc.params.lon != null;
}

/**
 * Older Nepali-UI picks stored `city=सिरहा` which GeoNames cannot resolve.
 * Rewrite those prefs to lat/lon (or drop the bad city name when coords exist).
 */
export function healStoredLocation(loc: PanchangaLocation): PanchangaLocation {
  const { params } = loc;
  // A place saved from a bad shared link before links were checked: off the globe, a zone nobody knows,
  // a made-up city id or an endless label. Start again from the default rather than keep reading it.
  const { lat, lon, timezone, city_id } = params;
  const offGlobe =
    (lat != null || lon != null) && !(Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat!) <= 90 && Math.abs(lon!) <= 180);
  const badZone = timezone != null && validTimeZone(timezone) !== timezone;
  const badCity = city_id != null && !(Number.isInteger(city_id) && city_id > 0);
  if (offGlobe || badZone || badCity || typeof loc.label !== "string" || loc.label.length > 120) return DEFAULT_PANCHANGA_LOCATION;
  if (!params.city || !hasDevanagari(params.city)) return loc;

  if (params.lat != null && params.lon != null) {
    return {
      ...loc,
      params: {
        lat: params.lat,
        lon: params.lon,
        timezone: params.timezone ?? "Asia/Kathmandu",
      },
    };
  }

  const needle = params.city.trim();
  const match = NEPAL_CITIES.find(
    (c) => c.name_ne === needle || c.name_ne.startsWith(needle) || needle.startsWith(c.name_ne.split(" ")[0]!),
  );
  if (!match) return loc;

  return {
    label: `${nepalCityEnglishLabel(match)}, NP`,
    params: {
      lat: match.lat,
      lon: match.lon,
      timezone: "Asia/Kathmandu",
    },
  };
}

export function cityToLocation(city: {
  id: number;
  ascii_name: string;
  name: string;
  country: string;
  timezone?: string;
  lat?: number;
  lon?: number;
  local?: boolean;
}): PanchangaLocation {
  const displayName = city.name || city.ascii_name;
  const label = `${displayName}, ${city.country}`;
  // Curated Nepal entries have no backend city_id — drive the panchanga from
  // their coordinates + timezone. Do not send `city=` (especially Devanagari):
  // GeoNames resolve only matches English/ascii names.
  if (city.local && city.lat != null && city.lon != null) {
    return {
      label,
      params: {
        lat: city.lat,
        lon: city.lon,
        timezone: city.timezone ?? "Asia/Kathmandu",
      },
    };
  }
  /* `city_id` stays the identity the panchanga is computed from — appendLocation
     prefers it and never sends the coordinates, and locationCacheKey keys off it
     too, so carrying lat/lon here changes neither the request nor the cache.
     They ride along for the callers that need to place the city rather than ask
     the API about it: the 3D sky draws its observer frame and its "you are here"
     pin straight from these, and without them every city rendered as Kathmandu. */
  return {
    label,
    params: {
      city_id: city.id,
      ...(city.lat != null && city.lon != null ? { lat: city.lat, lon: city.lon } : {}),
      ...(city.timezone ? { timezone: city.timezone } : {}),
    },
  };
}

export function coordsToLocation(lat: number, lon: number, timezone?: string): PanchangaLocation {
  return {
    label: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
    params: {
      lat,
      lon,
      timezone: timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  };
}

/**
 * Location name for display. Stored labels (and the English-only names the API
 * returns) are rewritten into the active language whenever they name one of the
 * curated Nepal districts, so the place doesn't stay in the language it was
 * picked in after the reader switches.
 */
export function displayLocationLabel(
  location: PanchangaLocation,
  apiName?: string | null,
  lang = "ne",
): string {
  const { lat, lon } = location.params;
  const name = apiName?.trim();
  if (name && !GENERIC_API_LOCATION_NAMES.has(name.toLowerCase())) {
    return localizeNepalCityLabel(name, lang, lat, lon);
  }
  return localizeNepalCityLabel(location.label, lang, lat, lon);
}
