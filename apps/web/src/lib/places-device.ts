/** The website's saved places (localStorage), parked per account at sign-out (features/weather/device-places.ts). */
import { registerDevicePlaces } from "@vedic-patro/features/weather";
import { getLocalStorageItem, removeLocalStorageItem, setLocalStorageItem } from "@vedic-patro/ui/browser-storage";

export const PLACES_STORAGE = registerDevicePlaces({ get: getLocalStorageItem, set: setLocalStorageItem, remove: removeLocalStorageItem });
