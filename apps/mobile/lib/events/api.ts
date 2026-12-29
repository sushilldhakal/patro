/**
 * The events API lives in the shared client, so the website and the app save the same records.
 * Signed out, events are kept in the phone's database instead (`configureGuestEvents`), so a guest's
 * alerts and widget work too; they move to the account on sign-in (`uploadGuestEvents`).
 */
import { configureGuestEvents, uploadGuestEvents, type CalendarEvent } from "@vedic-patro/api-client";
import { deviceDataSettled, registerDeviceList } from "@vedic-patro/features/account";
import { deviceStore } from "@/lib/device-store";

const KEY_GUEST = "events:guest";

configureGuestEvents({
  get: () => deviceStore.get<CalendarEvent[]>(KEY_GUEST),
  set: (events) => deviceStore.set(KEY_GUEST, events),
  ready: deviceDataSettled,
});

// Events still here at sign-out are sent to the account first; what could not go up is parked for that
// account (out of sight) and comes back, to be sent, when it signs in again. Another account that signs
// in never sees them (features/account/device-data.ts).
registerDeviceList({
  name: "guest-events",
  clear: () => deviceStore.remove(KEY_GUEST),
  flush: uploadGuestEvents,
  unsent: async () => {
    const left = await deviceStore.get<CalendarEvent[]>(KEY_GUEST);
    return left?.length ? left : null;
  },
  restore: async (parked) => {
    if (!Array.isArray(parked)) return;
    const here = (await deviceStore.get<CalendarEvent[]>(KEY_GUEST)) ?? [];
    const back = (parked as CalendarEvent[]).filter((e) => !here.some((h) => h.id === e.id));
    await deviceStore.set(KEY_GUEST, [...here, ...back]);
  },
});

export {
  EVENT_ALERTS,
  EVENT_PRIORITIES,
  EVENT_REPEATS,
  createEvent,
  deleteEvent,
  listEvents,
  updateEvent,
  uploadGuestEvents,
  type CalendarEvent,
  type CalendarEventInput,
  type EventPriority,
  type EventRepeat,
} from "@vedic-patro/api-client";
