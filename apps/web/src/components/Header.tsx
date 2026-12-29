import { useEffect, useState } from "react";
import { onMenuRequest } from "@/lib/menu-request";
import { useTranslation } from "@vedic-patro/i18n/react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Star,
  Sparkles,
  Sun,
  Moon,
  ChevronDown,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@vedic-patro/design-tokens/cn";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AccountMenu } from "@/components/auth/AccountMenu";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { chooseClockStyle, useClockStyle } from "@/lib/clock-pref";
import { CalendarSystemToggle } from "@vedic-patro/ui/kit/shell";
import { MoreSheet } from "@/components/MoreSheet";
import { isJyotishRoute, isPanchangaRoute } from "@/lib/app-routes";
import { useLocale } from "@/i18n/locale";
import { featureIcon } from "@/lib/nav-icons";
import { shellClasses } from "@vedic-patro/design-tokens/classes/shell-classes";

const PANCHANGA_LINKS = [
  { to: "/panchanga" as const, labelKey: "nav.surya_panchanga", icon: featureIcon("panchanga") },
  { to: "/suryakranti" as const, labelKey: "nav.suryakranti", icon: featureIcon("suryakranti") },
  { to: "/abhijit-muhurta" as const, labelKey: "nav.abhijit_muhurta", icon: featureIcon("abhijit") },
  { to: "/dainikkranti" as const, labelKey: "nav.dainikkranti", icon: featureIcon("dainikkranti") },
  { to: "/panchanga/avakahada-chakra" as const, labelKey: "nav.avakahada_chakra", icon: featureIcon("avakahada") },
] as const;

const JYOTISH_LINKS = [
  { to: "/kundali" as const, labelKey: "nav.jyotish_kundali", icon: featureIcon("kundali") },
  { to: "/jyotish/kundali-milan" as const, labelKey: "nav.jyotish_kundali_milan", icon: featureIcon("kundali-milan") },
  { to: "/jyotish/rashifal" as const, labelKey: "nav.jyotish_rashifal", icon: featureIcon("rashifal") },
] as const;

// Order matters — these render after the पञ्चाङ्ग and ज्योतिष dropdowns.
const NAV = [
  { to: "/vastu" as const, labelKey: "nav.vastu", icon: featureIcon("vastu") },
  { to: "/learn" as const, labelKey: "nav.learn", icon: featureIcon("learn") },
  { to: "/documents" as const, labelKey: "nav.documents", icon: featureIcon("documents") },
] as const;

const desktopLinkClass = cn(
  "flex transition-colors hover:text-foreground hover:bg-muted [&.active]:text-secondary [&.active]:bg-secondary/10",
  shellClasses.navLink,
);

const desktopSubLinkClass = cn(
  "flex hover:bg-muted hover:text-foreground [&.active]:bg-secondary/10 [&.active]:text-secondary",
  shellClasses.navSubLink,
);

function JyotishNavDropdown() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = isJyotishRoute(pathname);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(desktopLinkClass, isActive && "active")}
          aria-expanded={open}
          aria-haspopup="menu"
        >
          <Sparkles className="size-4" />
          {t("nav.jyotish")}
          <ChevronDown
            className={cn("size-3.5 opacity-60 transition-transform", open && "rotate-180")}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-52 p-1">
        {JYOTISH_LINKS.map(({ to, labelKey, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={desktopSubLinkClass}
            activeProps={{ className: "active" }}
            onClick={() => setOpen(false)}
          >
            <Icon className="size-4 shrink-0" />
            {t(labelKey)}
          </Link>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function PanchangaNavDropdown() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = isPanchangaRoute(pathname);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(desktopLinkClass, isActive && "active")}
          aria-expanded={open}
          aria-haspopup="menu"
        >
          <Star className="size-4" />
          {t("nav.surya_panchanga")}
          <ChevronDown
            className={cn("size-3.5 opacity-60 transition-transform", open && "rotate-180")}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-52 p-1">
        {PANCHANGA_LINKS.map(({ to, labelKey, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={desktopSubLinkClass}
            activeProps={{ className: "active" }}
            onClick={() => setOpen(false)}
          >
            <Icon className="size-4 shrink-0" />
            {t(labelKey)}
          </Link>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function BrandLogo({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <img
      src="/favicon.svg"
      alt=""
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden
    />
  );
}

function BrandMark({ className }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <Link to="/" className={cn("flex group", shellClasses.brand, className)}>
      <BrandLogo
        size={42}
      />
      <span className={cn("truncate", shellClasses.brandName)}>
        <span className={shellClasses.brandVedic}>{t("brand_vedic")}</span>
        <span className={shellClasses.brandPatro}> {t("brand_patro")}</span>
      </span>
    </Link>
  );
}

function ThemeToggle({ className, showLabel }: { className?: string; showLabel?: boolean }) {
  const { t } = useTranslation();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const isDark = (resolvedTheme ?? theme) === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn(
        showLabel
          ? "flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold hover:bg-muted hover:text-foreground transition-colors shrink-0"
          : "size-9 rounded-lg border border-border flex items-center justify-center hover:text-foreground hover:bg-muted transition-colors shrink-0",
        className,
      )}
      aria-label={t("theme_toggle")}
    >
      <Sun className="size-4 hidden dark:block" />
      <Moon className="size-4 dark:hidden" />
      {showLabel ? (
        <span>{isDark ? t("theme_light") : t("theme_dark")}</span>
      ) : null}
    </button>
  );
}

/** 12 / 24-hour clock: one press flips it (the More sheet and Settings hold the same choice). */
function ClockToggle() {
  const { t } = useTranslation();
  const twelve = useClockStyle() === "12";
  return (
    <button
      type="button"
      onClick={() => chooseClockStyle(twelve ? "24" : "12")}
      className="h-9 shrink-0 rounded-lg border border-border px-2 text-xs font-semibold transition-colors hover:bg-muted hover:text-foreground"
      aria-label={`${t("ui.settings.clock")}: ${t(twelve ? "ui.settings.clock_12" : "ui.settings.clock_24")}`}
      title={t("ui.settings.clock")}
    >
      {twelve ? "12h" : "24h"}
    </button>
  );
}

export function Header() {
  const { t } = useTranslation();
  const { lang } = useLocale();
  // The menu has no button in the header: the floating bar's More opens it, as in the app.
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => onMenuRequest(() => setMenuOpen(true)), []);

  return (
    <header
      lang={lang}
      data-app-header=""
      className={cn("sticky top-0 z-50 backdrop-blur-md", shellClasses.header)}
    >
      <div className={cn("py-4 h-16 flex gap-3", shellClasses.headerInner)}>
        {/* Desktop — brand left, nav center, theme right */}
        <BrandMark className="hidden lg:flex" />

        <nav className="hidden lg:flex items-center gap-0.5 flex-1 justify-center">
          <PanchangaNavDropdown />
          <JyotishNavDropdown />
          {NAV.map(({ to, labelKey, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={desktopLinkClass}
              activeProps={{ className: "active" }}
            >
              <Icon className="size-4" />
              {t(labelKey)}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2">
          <CalendarSystemToggle />
          <LanguageSwitcher />
          <ThemeToggle />
          <ClockToggle />
          <AccountMenu />
        </div>

        {/* Mobile (< 768px) — brand left; the page's own control (view menu, paksha swap) and account right */}
        <div className="flex items-center justify-between gap-2 w-full md:hidden">
          <BrandMark />

          <div className="flex items-center gap-2 shrink-0">
            <div id="header-page-actions" className="flex items-center empty:hidden" />
            <AccountMenu />
          </div>
        </div>

        {/* Tablet (768px–1023px) — menu left, brand center, lang/theme/account right */}
        <div className="hidden md:grid lg:hidden grid-cols-[1fr_auto_1fr] items-center w-full">
          <div />

          <BrandMark className="justify-center" />

          <div className="flex justify-end items-center gap-2">
            <CalendarSystemToggle />
            <LanguageSwitcher />
            <ThemeToggle />
            <ClockToggle />
          <AccountMenu />
          </div>
        </div>
      </div>
      <MoreSheet open={menuOpen} onOpenChange={setMenuOpen} />
    </header>
  );
}
