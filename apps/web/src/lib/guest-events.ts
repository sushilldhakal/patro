/**
 * A signed-out visitor's events are kept in this browser (same shape as the account's), and moved to
 * the account once they sign in — see `configureGuestEvents` in the shared client.
 */
import { configureGuestEvents, uploadGuestEvents, type CalendarEvent } from "@vedic-patro/api-client";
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

// Events still here at sign-out are sent to the account first; what could not go up is parked for that
// account (out of sight) and comes back, to be sent, when it signs in again. Another account that signs
// in never sees them (features/account/device-data.ts).
registerDeviceList({
  name: "guest-events",
  unsent: () => {
    const left = read();
    return left?.length ? left : null;
  },
  restore: (parked) => {
    if (!Array.isArray(parked)) return;
    const here = read() ?? [];
    const back = (parked as CalendarEvent[]).filter((e) => !here.some((h) => h.id === e.id));
    try {
      window.localStorage.setItem(KEY, JSON.stringify([...here, ...back]));
    } catch {
      /* storage full or blocked: they stay parked no longer, as the server never had them either */
    }
  },
  clear: () => {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* blocked storage: nothing kept to drop */
    }
  },
  flush: uploadGuestEvents,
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

export { uploadGuestEvents };
