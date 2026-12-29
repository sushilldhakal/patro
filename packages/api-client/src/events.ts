/**
 * The user's events and reminders (`/events`) — one record for both, shared by the website and the
 * app — and the day guidance the new-event form shows as tips.
 */
import { AuthError, authFetch, hasStoredSession, storedAccount } from "./auth";
import { apiBaseUrl } from "./client";
import { ApiError } from "./http";

/**
 * How often an event comes back, in Apple Calendar's order. Weekdays are Monday–Friday and
 * weekends Saturday–Sunday (iCalendar's BYDAY, so an invitation repeats the same way).
 */
export const EVENT_REPEATS = [
  "never",
  "daily",
  "weekdays",
  "weekends",
  "weekly",
  "fortnightly",
  "monthly",
  "quarterly",
  "half_yearly",
  "yearly",
] as const;
export type EventRepeat = (typeof EVENT_REPEATS)[number];

/**
 * What "+" creates: an event (a date or a span), a task (something to complete) or an appointment (a
 * commitment at a time). "reminder" is the older name of a task and is still read.
 */
export type EventKind = "event" | "task" | "appointment" | "reminder";
/** The three the "+" menu offers, in order. */
export const NEW_EVENT_KINDS = ["event", "task", "appointment"] as const;
export type NewEventKind = (typeof NEW_EVENT_KINDS)[number];

/** A reminder's priority, as Apple Reminders: 0 none, 1 low, 2 medium, 3 high. */
export const EVENT_PRIORITIES = [0, 1, 2, 3] as const;
export type EventPriority = (typeof EVENT_PRIORITIES)[number];

/** Alert choices, minutes before the start (Apple Calendar's list); null = none. */
export const EVENT_ALERTS = [null, 0, 5, 10, 15, 30, 60, 120, 1440, 2880, 10080] as const;

export interface CalendarEvent {
  id: string;
  /** Missing on records saved before reminders had their own tab: an event. */
  kind?: EventKind;
  priority?: EventPriority;
  title: string;
  location: string | null;
  notes: string | null;
  all_day: boolean;
  starts_at: string;
  ends_at: string;
  timezone: string;
  repeat: EventRepeat;
  alerts: number[];
  /**
   * Where it came from: `sait` + ceremony id; `shubh` / `ashubh` + the day's window key
   * (`abhijit`, `rahu_kalam` …); `pushkara` + the lagna; or `device` + the phone calendar's event id.
   */
  source_kind: string | null;
  source_key: string | null;
  invitees: string[];
  profile_id: string | null;
  /** A guest event the account refused to take, with the server's reason; editing it tries again. Device only. */
  upload_error?: string;
}

export type CalendarEventInput = Omit<CalendarEvent, "id" | "upload_error">;

// ─── Guests ───────────────────────────────────────────────────────────────────
// Signed out, events are kept on this device (the phone's database, the browser's storage) with
// the same shape, so alerts and the widget work without an account. Invitations need an account:
// a guest's invitees are dropped. On sign-in `uploadGuestEvents` moves them to the account once.

/** Where a guest's events are kept on this device. */
export interface GuestEventStore {
  get(): Promise<CalendarEvent[] | null> | CalendarEvent[] | null;
  set(events: CalendarEvent[]): Promise<void> | void;
  /** Resolves once it is settled whose events the device holds (a switch drops another account's leftovers). */
  ready?(): Promise<void>;
}

let guestStore: GuestEventStore | null = null;

/** Call once at start-up with this device's storage; without it, signed-out saves fail as before. */
export function configureGuestEvents(store: GuestEventStore): void {
  guestStore = store;
}

const isGuest = () => !hasStoredSession() && guestStore != null;

/** Ids of events kept on this device start with this. */
export const GUEST_EVENT_PREFIX = "local:";

export const isGuestEvent = (event: Pick<CalendarEvent, "id">) => event.id.startsWith(GUEST_EVENT_PREFIX);

async function readGuest(): Promise<CalendarEvent[]> {
  await guestStore?.ready?.();
  return (await guestStore?.get()) ?? [];
}

function guestRecord(id: string, input: CalendarEventInput): CalendarEvent {
  return { ...input, id, invitees: [], alerts: [...new Set(input.alerts)].sort((a, b) => a - b).slice(0, 2) };
}

function newGuestId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${GUEST_EVENT_PREFIX}${Date.now().toString(36)}${rand}`;
}

export async function listEvents(since?: string): Promise<CalendarEvent[]> {
  const fromDevice = async () => {
    const all = await readGuest();
    return since ? all.filter((e) => e.ends_at >= since || e.repeat !== "never") : all;
  };
  if (isGuest()) return [...(await fromDevice())].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  // A move in progress finishes first, so no event is listed twice (on the device and on the account).
  await uploading?.catch(() => 0);
  const account = await authFetch<CalendarEvent[]>(`/events${since ? `?since=${encodeURIComponent(since)}` : ""}`);
  // Guest events the account has not taken yet stay listed (and editable, on the device) until it does.
  return [...account, ...(await fromDevice())];
}

export async function createEvent(input: CalendarEventInput): Promise<CalendarEvent> {
  if (isGuest()) {
    const row = guestRecord(newGuestId(), input);
    await guestStore!.set([...(await readGuest()), row]);
    return row;
  }
  return authFetch<CalendarEvent>("/events", { method: "POST", body: JSON.stringify(input) });
}

export async function updateEvent(id: string, input: CalendarEventInput): Promise<CalendarEvent> {
  if (isGuest() || (guestStore && isGuestEvent({ id }))) {
    const row = guestRecord(id, input);
    await guestStore!.set((await readGuest()).map((e) => (e.id === id ? row : e)));
    return row;
  }
  return authFetch<CalendarEvent>(`/events/${id}`, { method: "PUT", body: JSON.stringify(input) });
}

export async function deleteEvent(id: string): Promise<void> {
  if (isGuest() || (guestStore && isGuestEvent({ id }))) {
    await guestStore!.set((await readGuest()).filter((e) => e.id !== id));
    return;
  }
  return authFetch<void>(`/events/${id}`, { method: "DELETE" });
}

let uploading: Promise<number> | null = null;

/** The browser's Web Locks, where there are any: two tabs then never send the same events. */
type Locks = { request<T>(name: string, run: () => Promise<T>): Promise<T> };

/**
 * Signed in now: move the events saved as a guest to the account. Each one is removed from the
 * device as soon as the server has it, so a failure part-way leaves the rest for the next try (they
 * stay listed meanwhile). One move runs at a time, in this tab and across the browser's tabs, so
 * nothing is sent twice. Profiles are per account, so the guest's profile link is dropped.
 * Returns how many moved.
 */
export function uploadGuestEvents(): Promise<number> {
  const locks = (globalThis.navigator as { locks?: Locks } | undefined)?.locks;
  uploading ??= (locks ? locks.request("vp:guest-events-upload", moveGuestEvents) : moveGuestEvents()).finally(() => {
    uploading = null;
  });
  return uploading;
}

async function moveGuestEvents(): Promise<number> {
  if (!guestStore || !hasStoredSession()) return 0;
  let moved = 0;
  // Every event goes to the account the move started in: a sign-out or switch midway stops it, so
  // the rest never reach the next account. (A Face ID resume starts with no access token: the first
  // request binds the move.)
  let owner = storedAccount();
  for (const event of await readGuest()) {
    const { id, upload_error: _refused, ...input } = event;
    try {
      await authFetch<CalendarEvent>("/events", {
        method: "POST",
        body: JSON.stringify({ ...input, profile_id: null }),
        ...(owner ? { account: owner } : {}),
      });
    } catch (e) {
      if (e instanceof AuthError && e.status === 401) break;
      // Refused for good (not offline, busy or signed out): say why on the event, where the reader sees it.
      if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) {
        const why = e.detail ?? `HTTP ${e.status}`;
        await guestStore.set((await readGuest()).map((g) => (g.id === id ? { ...g, upload_error: why } : g)));
      }
      continue;
    }
    owner ??= storedAccount();
    // Read the list again: an event added, edited or deleted during the upload must not be undone
    // by writing back the copy read before it.
    await guestStore.set((await readGuest()).filter((e) => e.id !== id));
    moved += 1;
  }
  return moved;
}

/** A शुभ / अशुभ window of the day, local "HH:MM". */
export interface DayWindow {
  kind: "shubh" | "ashubh";
  key: string;
  name_ne: string | null;
  name_en: string | null;
  start: string;
  end: string | null;
}

/** Chandra and tara for one stretch of a panchanga day, between Moon changes. */
export interface PersonalSegment {
  start: string;
  end: string;
  chandra: { house: number; state: "good" | "weak" | "ashtama" };
  tara: { num: number; name_ne: string; name_en: string; state: "good" | "caution" | "bad" };
}

export interface PersonalLord {
  lord: string;
  lord_ne: string;
  lord_en: string;
  asta: boolean;
  vakri: boolean;
}

/** A profile's own filter for one panchanga day. Absent when the profile has no birth chart. */
export interface PersonalGuidance {
  janma_rashi: { number: number; name_ne: string; name_en: string };
  janma_nakshatra: { number: number; name_ne: string; name_en: string };
  dasha: { maha: PersonalLord; antar: PersonalLord };
  segments: PersonalSegment[];
}

type Tone = "best" | "good" | "neutral" | "bad" | "worst";

/**
 * A profile's own reading of one day: its birth chart read against the day's sky (the personal
 * rashifal). The paragraph names where the running dasha lords sit in the kundali.
 */
export interface DayReading {
  percent: number | null;
  prediction_ne: string;
  prediction_en: string;
  dasha: { maha: DayReadingLord | null; antar: DayReadingLord | null };
  /** Career, finance, health, relationships, learning, travel — scored for the day. */
  domains: { key: string; label_ne: string; label_en: string; tone: Tone; percent: number }[];
  /** Each graha's transit, by house from the natal Moon. */
  gochar: { graha: string; graha_ne: string; graha_en: string; sign_ne: string; sign_en: string; house: number; favourable: boolean; retrograde: boolean; bindu: number | null }[];
}
export interface DayReadingLord {
  lord: string;
  lord_ne: string;
  lord_en: string;
  end: string | null;
}

/** One day of a profile's guidance: what the form's tips are made of. */
export interface DayGuidance {
  date: string;
  personal_tone: "best" | "good" | "neutral" | "bad" | "worst" | null;
  summary_ne: string;
  summary_en: string;
  do_ne: string[];
  do_en: string[];
  dont_ne: string[];
  dont_en: string[];
  careful_ne: string[];
  careful_en: string[];
  windows: DayWindow[];
  personal?: PersonalGuidance | null;
  /** Present for a profile with a birth chart, on an API new enough to send it. */
  reading?: DayReading | null;
}

export const fetchDayGuidance = (
  profileId: string,
  date: string,
  location: { lat?: number | null; lon?: number | null; timezone?: string | null; city_id?: number | null },
  days = 1,
) => {
  const params = new URLSearchParams({ from: date, days: String(days) });
  if (location.city_id != null) params.set("city_id", String(location.city_id));
  if (location.lat != null) params.set("lat", String(location.lat));
  if (location.lon != null) params.set("lon", String(location.lon));
  if (location.timezone) params.set("timezone", location.timezone);
  return authFetch<{ days: DayGuidance[] }>(`/profiles/${profileId}/daily-guidance?${params.toString()}`);
};

// ─── Subscription link ────────────────────────────────────────────────────────
// A private calendar URL the user adds once in Google Calendar or Apple Calendar; those apps fetch
// it again on their own schedule, so new, changed and deleted events follow.

export interface CalendarFeed {
  token: string;
  /** On the API base: `/calendar/<token>.ics`. */
  path: string;
  /** When Google or Apple Calendar last fetched the link (the subscription worked), else null. */
  synced_at?: string | null;
  synced_app?: "google" | "apple" | null;
}

export const fetchCalendarFeed = () => authFetch<CalendarFeed>("/events/feed");

/** A new link; calendars subscribed to the old one stop getting updates. */
export const resetCalendarFeed = () => authFetch<CalendarFeed>("/events/feed/reset", { method: "POST" });

export interface CalendarFeedLinks {
  /** https://…/calendar/<token>.ics — for "From URL" in Google Calendar, or any app. */
  https: string;
  /** webcal://… — opens Apple Calendar's Subscribe on iPhone, iPad and Mac. */
  webcal: string;
  /** Google Calendar's "add this calendar" page for the link. */
  google: string;
}

/**
 * The feed's links. `origin` resolves a relative API base (the website's `/api`); the app's base is
 * already absolute.
 */
export function calendarFeedLinks(path: string, origin?: string): CalendarFeedLinks {
  const https = new URL(`${apiBaseUrl().replace(/\/+$/, "")}${path}`, origin).toString();
  const webcal = https.replace(/^https?:/, "webcal:");
  return { https, webcal, google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}` };
}
