import { lazy, Suspense, useState } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { Moon, Sun, X } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslation } from "@vedic-patro/i18n/react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { navMenuClasses as nav } from "@vedic-patro/design-tokens/classes/shell/nav-menu-classes";
import { ListGroup, ListRow } from "@vedic-patro/ui/kit/account";
import { CalculationSystemToggle, CalendarSystemToggle } from "@vedic-patro/ui/kit/shell";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { GetTheApp } from "@/components/GetTheApp";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useAuth } from "@/lib/auth/AuthContext";
import { importWithRetry } from "@/lib/lazy-route";
import { chooseClockStyle, useClockStyle } from "@/lib/clock-pref";

const LazyAuthDialog = lazy(() => importWithRetry(() => import("@/components/auth/AuthDialog")).then((m) => ({ default: m.AuthDialog })));

/** Light | dark as two icons, the app's segmented pill. */
function ThemeSegment() {
  const { t } = useTranslation();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const isDark = (resolvedTheme ?? theme) === "dark";
  const options = [
    { key: "light", label: t("theme_light"), Icon: Sun, on: !isDark },
    { key: "dark", label: t("theme_dark"), Icon: Moon, on: isDark },
  ];
  return (
    <div role="tablist" aria-label={t("theme_label")} className={nav.moreSegment}>
      {options.map(({ key, label, Icon, on }) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={on}
          aria-label={label}
          onClick={() => setTheme(key)}
          className={cn(nav.moreSegmentItem, on ? nav.moreSegmentOn : nav.moreSegmentOff)}
        >
          <Icon className="size-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}

/** 12 | 24-hour clock, the same pill. */
function ClockSegment() {
  const { t } = useTranslation();
  const twelve = useClockStyle() === "12";
  const options = [
    { key: "12" as const, label: t("ui.settings.clock_12"), on: twelve },
    { key: "24" as const, label: t("ui.settings.clock_24"), on: !twelve },
  ];
  return (
    <div role="tablist" aria-label={t("ui.settings.clock")} className={nav.moreSegment}>
      {options.map(({ key, label, on }) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={on}
          aria-label={label}
          onClick={() => chooseClockStyle(key)}
          className={cn(nav.moreSegmentItem, "px-2 text-xs font-semibold", on ? nav.moreSegmentOn : nav.moreSegmentOff)}
        >
          {key}
        </button>
      ))}
    </div>
  );
}

/**
 * The floating bar's More, as in the app (NavDrawerHost): a sheet from the bottom with only what is yours —
 * profile or log in, settings, the switches people reach for (BS | AD, language, theme, Drik | Surya), then
 * every page. The pages themselves live on the bar's three hubs.
 */
export function MoreSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const go = (to: string) => () => {
    onOpenChange(false);
    void navigate({ to } as never);
  };
  const close = () => onOpenChange(false);
  // A guest's first row signs in (the account page needs an account).
  const [authOpen, setAuthOpen] = useState(false);
  const signIn = () => {
    onOpenChange(false);
    setAuthOpen(true);
  };

  return (
    <>
    {authOpen ? (
      <Suspense fallback={null}>
        <LazyAuthDialog open={authOpen} onOpenChange={setAuthOpen} initialMode="login" />
      </Suspense>
    ) : null}
    <Drawer direction="bottom" open={open} onOpenChange={onOpenChange}>
      <DrawerContent className={nav.moreSheet}>
        <div className={nav.moreHead}>
          <DrawerTitle className={nav.moreTitle}>{t("ui.more.more")}</DrawerTitle>
          <DrawerDescription className="sr-only">{t("tagline")}</DrawerDescription>
          <DrawerClose asChild>
            <Button variant="ghost" size="icon" className="rounded-full" aria-label={t("ui.common.close")}>
              <X className="size-5" aria-hidden />
            </Button>
          </DrawerClose>
        </div>
        <div className={nav.moreBody}>
          <ListGroup>
            {isAuthenticated ? (
              <ListRow icon="sliders" tint="violet" title={t("ui.settings.title")} onPress={go("/account")} />
            ) : (
              <ListRow icon="user" tint="teal" title={t("ui.nav.log_in")} onPress={signIn} />
            )}
          </ListGroup>
          <ListGroup>
            <ListRow icon="calendar" tint="blue" title={t("calendar_system.label")} trailing={<CalendarSystemToggle />} />
            <ListRow icon="language" tint="indigo" title={t("language")} trailing={<LanguageSwitcher />} />
            <ListRow icon="palette" tint="amber" title={t("theme_label")} trailing={<ThemeSegment />} />
            <ListRow icon="reminders" tint="teal" title={t("ui.settings.clock")} trailing={<ClockSegment />} />
            <ListRow icon="globe" tint="orange" title={t("calculation_system.label")} trailing={<CalculationSystemToggle />} />
          </ListGroup>
          <GetTheApp variant="compact" />
          <div className={nav.moreLegal}>
            <Link to="/privacy" onClick={close}>
              {t("footer.privacy")}
            </Link>
            <Link to="/terms" onClick={close}>
              {t("footer.terms")}
            </Link>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
    </>
  );
}
