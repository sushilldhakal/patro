import { useEffect, useRef } from "react";
import { AppState, Platform } from "react-native";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { useAuth } from "@/lib/auth/AuthContext";
import { useCalculationSystem, useLocale } from "@/lib/i18n";
import {
  registerNotificationRefreshTask,
} from "@/lib/notifications/background";
import { ensureNotificationChannels, installForegroundHandler } from "@/lib/notifications/channels";
import { registerThisDevice, unregisterThisDevice } from "@/lib/notifications/register-device";
import { cancelAllNotifications } from "@/lib/notifications/scheduler";
import { notifStore } from "@/lib/notifications/store";
import { syncNotifications } from "@/lib/notifications/sync";

if (Platform.OS !== "web") installForegroundHandler();

/**
 * Keeps the local notification schedule in step with the account.
 *
 * Signed in or out: sync on launch and every time the app comes to the
 * foreground, and register the daily background refresh, so the daily rashifal
 * notification keeps arriving for guests too. Signing out cancels the account's
 * notifications and forgets its cached guidance first. A tapped notification
 * opens the Rashifal screen (rashifal) or the Reminders screen (everything
 * else). Renders nothing.
 */
/** A family tree's own page, `/banshabali/<uuid>`: the only address a notice may open. */
function isFamilyTreePath(url: unknown): url is `/banshabali/${string}` {
  return typeof url === "string" && /^\/banshabali\/[0-9a-f-]{36}$/.test(url);
}

export function NotificationsRuntime() {
  const { isAuthenticated, loading } = useAuth();
  const { lang } = useLocale();
  const { key: calculation } = useCalculationSystem();
  const router = useRouter();
  const langRef = useRef<"ne" | "en">(lang === "en" ? "en" : "ne");
  langRef.current = lang === "en" ? "en" : "ne";
  const wasAuthenticated = useRef(false);

  useEffect(() => {
    if (Platform.OS === "web" || loading) return;
    const run = async () => {
      if (isAuthenticated) {
        wasAuthenticated.current = true;
        await syncNotifications({ lang: langRef.current });
        await registerThisDevice(langRef.current);
        return;
      }
      if (wasAuthenticated.current) {
        wasAuthenticated.current = false;
        await unregisterThisDevice();
        await cancelAllNotifications();
        await notifStore.clearAccountData();
      }
      await syncNotifications({ lang: langRef.current });
    };
    void ensureNotificationChannels();
    void registerNotificationRefreshTask();
    void run().catch(() => {});

    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncNotifications({ lang: langRef.current }).catch(() => {});
    });
    return () => sub.remove();
  }, [isAuthenticated, loading]);

  // Wording follows the app language, and windows and the widget follow the calculation
  // (drik / Surya Siddhanta, and drik's ayanamsha): rebuild the schedule when either changes. The caches keep the
  // system they were computed in, so this sync refetches after a switch.
  useEffect(() => {
    if (Platform.OS === "web" || loading) return;
    void syncNotifications({ lang: langRef.current }).catch(() => {});
  }, [lang, calculation, loading]);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const open = (response: Notifications.NotificationResponse) => {
      const { type, url } = response.notification.request.content.data ?? {};
      // A family tree's notice opens that tree, never another address.
      if (type === "banshabali" && isFamilyTreePath(url)) {
        router.push(url);
        return;
      }
      router.push((type === "rashifal" ? "/rashifal" : "/reminders"));
    };
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [router]);

  return null;
}
