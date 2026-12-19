import { Platform } from "react-native";
import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { tokenStore } from "@/lib/auth/client";
import { loadCalculationSystemPreference } from "@/lib/calculation-system-storage";
import { deviceStore } from "@/lib/device-store";
import { notifStore } from "./store";
import { refreshWidgets, syncNotifications } from "./sync";

const NOTIFICATION_REFRESH_TASK = "vedicpatro-notification-refresh";
/** Longest a background refresh may run before the task reports back. */
const BACKGROUND_SYNC_BUDGET_MS = 25_000;
/**
 * Android widgets have no timeline (expo-widgets draws only the last snapshot), so a closed app left the
 * date, tithi and verse on yesterday until the 12-hourly run. There the task runs hourly: a widget
 * redraw from what is on the phone, and the full sync only every ~12 hours as before.
 */
const ANDROID_INTERVAL_MIN = 60;
const IOS_INTERVAL_MIN = 12 * 60;
const FULL_SYNC_EVERY_MS = 11 * 60 * 60 * 1000;
const LAST_FULL_SYNC_KEY = "notif:last_background_full_sync";
/** The interval the task was registered with: a change re-registers it. */
const REGISTERED_INTERVAL_KEY = "notif:background_interval_min";
const intervalMin = Platform.OS === "android" ? ANDROID_INTERVAL_MIN : IOS_INTERVAL_MIN;

/*
 * Runs about once a day while the app is closed: tops up the 14-day guidance
 * cache while there is a connection, and re-plans the rolling schedule either
 * way, so the next days' notifications keep arriving without the app being
 * opened. Must be defined at module scope (imported from the root layout).
 */
if (Platform.OS !== "web") {
  TaskManager.defineTask(NOTIFICATION_REFRESH_TASK, async () => {
    try {
      await tokenStore.load();
      // The app is closed, so the root layout never loaded the reader's drik / Surya Siddhanta
      // choice: without this the widget and notifications were refreshed in drik.
      await loadCalculationSystemPreference();
      // Bounded: when Android stops the job, expo-background-task's stop waits on the main thread
      // for this task, and a sync stuck on a slow network made that wait an ANR (Sentry PATRO-11).
      // Whatever finished in time is kept; the next run or app start does the rest.
      const lang = await notifStore.getLang();
      const lastFull = (await deviceStore.get<number>(LAST_FULL_SYNC_KEY)) ?? 0;
      const full = Platform.OS !== "android" || Date.now() - lastFull >= FULL_SYNC_EVERY_MS;
      const work = full
        ? syncNotifications({ lang }).then(() => deviceStore.set(LAST_FULL_SYNC_KEY, Date.now()))
        : refreshWidgets(lang, { offline: true });
      const finished = await Promise.race([
        work.then(() => true),
        new Promise<false>((resolve) => setTimeout(() => resolve(false), BACKGROUND_SYNC_BUDGET_MS)),
      ]);
      return finished ? BackgroundTask.BackgroundTaskResult.Success : BackgroundTask.BackgroundTaskResult.Failed;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export async function registerNotificationRefreshTask(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const registered = await TaskManager.isTaskRegisteredAsync(NOTIFICATION_REFRESH_TASK);
    if (registered && (await deviceStore.get<number>(REGISTERED_INTERVAL_KEY)) === intervalMin) return;
    if (registered) await BackgroundTask.unregisterTaskAsync(NOTIFICATION_REFRESH_TASK);
    await BackgroundTask.registerTaskAsync(NOTIFICATION_REFRESH_TASK, { minimumInterval: intervalMin });
    await deviceStore.set(REGISTERED_INTERVAL_KEY, intervalMin);
  } catch {
    /* background tasks unavailable (simulator / restricted) — foreground sync still runs */
  }
}
