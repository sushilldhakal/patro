import * as Location from "expo-location";
import { GeoLocateError } from "@vedic-patro/features/panchanga";

/** Android can wait for a fix for ever (indoors, GPS-only providers): give up after this long. */
const FIX_TIMEOUT_MS = 15_000;

/** The device position for "use my location", rejecting with a GeoLocateError. */
export async function locateDevice(): Promise<{ lat: number; lon: number }> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") throw new GeoLocateError("denied");
  if (!(await Location.hasServicesEnabledAsync().catch(() => true))) throw new GeoLocateError("unavailable");
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), FIX_TIMEOUT_MS);
  });
  try {
    const pos =
      (await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), timedOut])) ??
      // No fresh fix in time: a position from the last 10 minutes is close enough for a city.
      (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 }).catch(() => null));
    if (!pos) throw new GeoLocateError("timeout");
    return { lat: pos.coords.latitude, lon: pos.coords.longitude };
  } finally {
    clearTimeout(timer);
  }
}
