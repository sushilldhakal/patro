import { refreshTodayWidget } from "@/lib/widgets/today-widget";
import { exportToPhoneCalendar, importPhoneCalendars } from "@/lib/events/device-calendars";
import { listEvents, uploadGuestEvents } from "@/lib/events/api";
import { planEventAlerts } from "@/lib/events/alerts";
import { Platform } from "react-native";
import { listProfiles, tokenStore, type Profile } from "@/lib/auth/client";
import { isCurrentlyOnline } from "@/lib/offline/network-status";
import { DEFAULT_PANCHANGA_LOCATION, readStoredLocation } from "@/lib/use-panchanga-location";
import { fetchDailyGuidance, listReminders } from "./api";
import { getNotificationPermission } from "./permissions";
import { planNotifications } from "./plan";
import { syncRashifalCache } from "./rashifal";
import { applySchedule, NOTIFICATION_BUDGET } from "./scheduler";
import { notifStore, type CachedProfile } from "./store";
import type { GuidanceRange } from "./types";
import { calculationKey } from "@vedic-patro/domain/calendar/calculation-system";
import { todayIn } from "./zoned";

/** Days of guidance fetched and cached ahead — what offline use runs on. */
const GUIDANCE_DAYS = 14;
/** Re-fetch once the cache has fewer than this many future days left. */
const REFRESH_BELOW_DAYS = 8;

export interface SyncResult {
  scheduled: number;
  online: boolean;
  permission: "granted" | "denied" | "undetermined";
}

function futureDays(range: GuidanceRange | null | undefined, today: string): number {
  return range ? range.days.filter((d) => d.date >= today).length : 0;
}

/**
 * Refreshes what can be refreshed, then rebuilds the schedule from the cache.
 *
 * Offline it skips the network entirely and plans from whatever was cached
 * earlier (including by an offline pack), so a phone with no signal keeps
 * firing the notifications it already knows about.
 */
export interface SyncOptions {
  lang: "ne" | "en";
  /** Re-fetch even if the cache still looks fresh (after a profile or place change). */
  force?: boolean;
}

// One sync at a time. App start, the offline pack, a profile save and the background task can all
// ask at once; two overlapping runs each fetched a week of rashifal and rescheduled every
// notification, twice the work on phones short of memory (Sentry PATRO-K shows the doubled
// fetches just before a freeze on a Redmi 9A). Calls made while one runs fold into a single next
// run (forced if any of them asked, in the language last asked for).
let running = false;
let queued: { promise: Promise<SyncResult>; options: Required<SyncOptions> } | null = null;
let current: Promise<SyncResult> | null = null;

export function syncNotifications(options: SyncOptions): Promise<SyncResult> {
  const asked: Required<SyncOptions> = { lang: options.lang, force: options.force ?? false };
  if (queued) {
    queued.options = { lang: asked.lang, force: queued.options.force || asked.force };
    return queued.promise;
  }
  if (!running) return start(asked);
  const entry = { options: asked } as { promise: Promise<SyncResult>; options: Required<SyncOptions> };
  entry.promise = current!.catch(() => undefined).then(() => {
    queued = null;
    return start(entry.options);
  });
  queued = entry;
  return entry.promise;
}

function start(options: Required<SyncOptions>): Promise<SyncResult> {
  running = true;
  current = runSync(options).finally(() => {
    running = false;
  });
  return current;
}

async function runSync(options: Required<SyncOptions>): Promise<SyncResult> {
  const { lang, force } = options;
  if (Platform.OS === "web") return { scheduled: 0, online: false, permission: "denied" };
  await notifStore.setLang(lang);

  const signedIn = Boolean(tokenStore.access || tokenStore.refresh);
  const permission = await getNotificationPermission();
  // Guests with notifications off have nothing to schedule — skip the network; only the widget
  // follows their on-phone events.
  if (!signedIn && permission !== "granted") {
    void refreshGuestWidget(lang).catch(() => {});
    return { scheduled: 0, online: false, permission };
  }

  const online = await isCurrentlyOnline();
  const location = await readStoredLocation().catch(() => DEFAULT_PANCHANGA_LOCATION);
  const tz = location.params.timezone ?? "Asia/Kathmandu";
  const today = todayIn(tz);

  let profiles: CachedProfile[] = signedIn ? await notifStore.getProfiles() : [];
  let reminders = signedIn ? await notifStore.getReminders() : [];
  // A guest's events live on the phone (see lib/events/api.ts), so they are read even offline.
  let events = signedIn ? await notifStore.getEvents() : await guestEvents();
  let fullProfiles: Profile[] | null = null;

  if (online && signedIn) {
    try {
      fullProfiles = await listProfiles();
      profiles = fullProfiles.map((p) => ({ id: p.id, full_name: p.full_name }));
      await notifStore.setProfiles(profiles);
    } catch {
      /* keep the cached list */
    }
    try {
      reminders = await listReminders();
      await notifStore.setReminders(reminders);
    } catch {
      /* keep the cached rules */
    }
    try {
      // The phone's calendars the user chose to keep in step (Google, iCloud, …).
      await uploadGuestEvents().catch(() => 0); // saved before signing in
      await importPhoneCalendars().catch(() => 0);
      events = await listEvents(new Date(Date.now() - 86_400_000).toISOString());
      await notifStore.setEvents(events);
      // And the other way: the user's own events into the Vedic Patro calendar on the phone.
      await exportToPhoneCalendar(events).catch(() => 0);
    } catch {
      /* keep the cached events */
    }
  }

  const rashifalSettings = await notifStore.getRashifalSettings();
  let rashifalCache = null;
  if (rashifalSettings.enabled) {
    try {
      rashifalCache = await syncRashifalCache({
        online,
        force,
        today,
        timezone: tz,
        location: location.params,
        settings: rashifalSettings,
        // Signed in but offline: no fresh profiles, so only a cache already
        // built for them is used (the key check inside rejects a mismatch).
        profiles: fullProfiles,
        signedIn,
      });
    } catch {
      /* the rashifal notification is an extra — never block the rest */
    }
  }

  const guidance: Record<string, GuidanceRange | null> = {};
  const calculation = calculationKey();
  for (const profile of profiles) {
    let range = (await notifStore.getGuidance(profile.id)) ?? null;
    // A copy computed in another calculation (or before it was recorded) is never used, online or
    // off: its windows are not this reader's.
    if (range && range.calculation !== calculation) range = null;
    const needsFetch = force || futureDays(range, today) < REFRESH_BELOW_DAYS || range?.location.timezone !== tz;
    if (online && needsFetch) {
      try {
        range = { ...(await fetchDailyGuidance(profile.id, today, GUIDANCE_DAYS, location.params)), fetchedAt: Date.now(), calculation };
        await notifStore.setGuidance(profile.id, range);
      } catch {
        /* fall back to whatever is cached */
      }
    }
    guidance[profile.id] = range;
  }

  // The home-screen widget follows the same data: today, the next festival, the next event.
  void refreshTodayWidget({ lang, timezone: tz, events, location: location.params }).catch(() => {});

  if (permission !== "granted") return { scheduled: 0, online, permission };

  const planned = planNotifications({
    now: new Date(),
    lang,
    profiles: profiles.map((p) => ({ id: p.id, name: p.full_name })),
    guidance,
    reminders,
    briefing: await notifStore.getBriefing(),
    rashifal: { settings: rashifalSettings, cache: rashifalCache },
    budget: NOTIFICATION_BUDGET,
  });
  // The user's own events come first: they asked for these alerts by name.
  const eventAlerts = planEventAlerts(events, new Date(), lang);
  const scheduled = await applySchedule([...eventAlerts, ...planned].slice(0, NOTIFICATION_BUDGET));
  return { scheduled, online, permission };
}

/** A guest's events: the phone's calendars brought in first, then what is saved on the phone. */
async function guestEvents() {
  try {
    await importPhoneCalendars();
  } catch {
    /* keep what was imported before */
  }
  try {
    const events = await listEvents(new Date(Date.now() - 86_400_000).toISOString());
    await exportToPhoneCalendar(events).catch(() => 0);
    return events;
  } catch {
    return [];
  }
}

async function refreshGuestWidget(lang: "ne" | "en") {
  const location = await readStoredLocation().catch(() => DEFAULT_PANCHANGA_LOCATION);
  await refreshTodayWidget({ lang, timezone: location.params.timezone ?? "Asia/Kathmandu", events: await guestEvents(), location: location.params });
}

/**
 * Feed the home-screen widgets without a full notification sync: the app opening or coming back to
 * the foreground. Uses the events already on hand (the cached account copy, or the guest's saved
 * ones) so it costs only the widget's own requests.
 */
/**
 * `preview`: build the Lock Screen card for its settings page even where no widget runs (Expo Go).
 * `offline`: the events kept on the phone only, no account request (the hourly background redraw).
 */
export async function refreshWidgets(lang: "ne" | "en", { preview = false, offline = false }: { preview?: boolean; offline?: boolean } = {}): Promise<void> {
  if (Platform.OS === "web") return;
  const location = await readStoredLocation().catch(() => DEFAULT_PANCHANGA_LOCATION);
  const signedIn = Boolean(tokenStore.access || tokenStore.refresh);
  // Signed in: the account's events (the cache when offline); a guest's are saved on the phone.
  const since = new Date(Date.now() - 86_400_000).toISOString();
  // Signed out, listEvents reads the phone only; signed in, the cache stands in for the account.
  const cached = () => (signedIn ? notifStore.getEvents().catch(() => []) : listEvents(since).catch(() => []));
  const events = offline && signedIn ? await cached() : await listEvents(since).catch(cached);
  await refreshTodayWidget({ lang, timezone: location.params.timezone ?? "Asia/Kathmandu", events, location: location.params, preview });
}
