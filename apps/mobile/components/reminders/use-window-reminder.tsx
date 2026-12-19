import { useCallback, useRef, useState } from "react";
import { haptics } from "@vedic-patro/ui/motion";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLocale } from "@/lib/i18n";
import { afterRemindersChanged } from "@/lib/notifications/triggers";
import { isCurrentlyOnline } from "@/lib/offline/network-status";
import { AddReminderForm } from "./AddReminderForm";

export type ReminderTarget = {
  /** `WINDOW_OPTIONS` key; the form starts on it. */
  windowKey?: string;
  /** Shown under the title, e.g. "राहु काल · १०:३० – १२:००". */
  subtitle?: string;
};

/**
 * What every "set a reminder" entry point needs before the form: a signed-in user (reminders
 * live on the server) and whether we are online.
 */
function useReminderPrep() {
  const { isAuthenticated } = useAuth();
  const { lang } = useLocale();
  const l = lang === "en" ? "en" : "ne";
  const [authOpen, setAuthOpen] = useState(false);
  const [online, setOnline] = useState(true);

  /** Loads what the form needs; false (and the sign-in dialog) when signed out. */
  const prepare = useCallback(async (): Promise<boolean> => {
    if (!isAuthenticated) {
      setAuthOpen(true);
      return false;
    }
    setOnline(await isCurrentlyOnline());
    return true;
  }, [isAuthenticated]);

  const created = useCallback(() => afterRemindersChanged(l, true), [l]);

  const authDialog = <AuthDialog open={authOpen} onOpenChange={setAuthOpen} initialMode="login" />;

  return { prepare, online, created, authDialog };
}

/** A "new reminder" sheet that any page can open on a given window. */
export function useWindowReminder() {
  const prep = useReminderPrep();
  const [target, setTarget] = useState<ReminderTarget | null>(null);
  const armed = useRef<string | undefined>(undefined);
  const savedPulseRef = useRef<(id: string) => void>(() => {});
  const arm = useCallback((id?: string) => {
    armed.current = id;
  }, []);

  const open = useCallback(
    async (next: ReminderTarget) => {
      if (await prep.prepare()) setTarget(next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the members it reads are listed; the object itself is new every render
    [prep.prepare],
  );

  const element = (
    <>
      <BottomSheetModal variant="page" visible={target != null} onClose={() => setTarget(null)} maxHeight="88%">
        <AddReminderForm
          active={target != null}
          online={prep.online}
          initialKey={target?.windowKey}
          subtitle={target?.subtitle}
          onClose={() => setTarget(null)}
          onCreated={async () => {
            const id = armed.current;
            armed.current = undefined;
            haptics.success();
            if (id) savedPulseRef.current(id);
            setTarget(null);
            await prep.created();
          }}
        />
      </BottomSheetModal>
      {prep.authDialog}
    </>
  );

  return { open, element, arm, savedPulseRef };
}
