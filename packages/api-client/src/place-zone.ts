import { staticNearestCity } from "./static-data";

/**
 * A place with coordinates but no time zone (older saves, weather places) cannot be computed on the
 * phone outside Nepal, so every request for it went to the server. Its zone is the nearest known
 * city's (the same static city tiles "use my location" snaps to, within 60 km), looked up once per
 * place; with no city near, or the tiles unreachable, the server still answers.
 */
const placeZones = new Map<string, Promise<string | null>>();
function zoneNear(lat: number, lon: number): Promise<string | null> {
  const key = `${lat.toFixed(2)}:${lon.toFixed(2)}`;
  let zone = placeZones.get(key);
  if (!zone) {
    zone = staticNearestCity(lat, lon).then((r) => r?.city.timezone ?? null).catch(() => null);
    placeZones.set(key, zone);
    // A miss (offline) is not remembered, so the next request tries again.
    void zone.then((z) => z ?? placeZones.delete(key));
  }
  return zone;
}

export function withPlaceZone<T extends object>(calendar: T): T {
  const fix = async (arg: unknown): Promise<unknown> => {
    const p = arg as { lat?: unknown; lon?: unknown; timezone?: unknown } | null | undefined;
    if (!p || typeof p !== "object" || typeof p.lat !== "number" || typeof p.lon !== "number" || p.timezone) return arg;
    const zone = await zoneNear(p.lat, p.lon);
    return zone ? { ...p, timezone: zone } : arg;
  };
  return new Proxy(calendar, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if (typeof value !== "function") return value;
      return async (...args: unknown[]) => {
        const last = args.length - 1;
        if (last >= 0) args[last] = await fix(args[last]);
        return value.apply(target, args);
      };
    },
  });
}

