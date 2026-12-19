/**
 * A signed-out visitor's events are kept in this browser (same shape as the account's), and moved to
 * the account once they sign in — see `configureGuestEvents` in the shared client.
 */
import { configureGuestEvents, type CalendarEvent } from "@vedic-patro/api-client";
import { deviceDataSettled, registerDeviceList } from "@vedic-patro/features/account";

const KEY = "vp:guest-events";

function read(): CalendarEvent[] | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CalendarEvent[]) : null;
  } catch {
    return null;
  }
}

// Events left here when an account signs out never moved to it: they wait for that account, and
// another account that signs in first drops them instead of taking them (features/account/device-data.ts).
registerDeviceList({
  clear: () => {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* blocked storage: nothing kept to drop */
    }
  },
  unsaved: () => (read() ?? []).length > 0,
});

configureGuestEvents({
  ready: deviceDataSettled,
  get: read,
  // Storage full or blocked throws, so the form says the save failed instead of losing the event.
  set(events) {
    if (events.length === 0) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(events));
  },
});

export { uploadGuestEvents } from "@vedic-patro/api-client";
