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

// Events still here at sign-out are sent to the account first, then dropped; another account that
// signs in drops a previous account's instead of taking them (features/account/device-data.ts).
registerDeviceList({
  clear: () => deviceStore.remove(KEY_GUEST),
  flush: uploadGuestEvents,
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
