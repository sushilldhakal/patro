/**
 * Adhik (mala) maas page logic, shared by the website (`apps/web/src/pages/AdhikMaas.tsx`)
 * and the app (`apps/mobile/app/(tabs)/adhik-maas.tsx`): which lunar month is adhik in
 * the browsed year, its BS and AD span, the years around it, and why it happens.
 *
 * The API answers per BS year. An AD year straddles two BS years, so both are asked
 * and only the adhik months that begin inside the AD year are kept.
 */
import { useQueries } from "@tanstack/react-query";
import { spanText, useNowMs, type NowHeroView } from "../common/now-hero";
import { fetchSpecialMonths, specialMonthsKeys, type SpecialMonthsResponse } from "@vedic-patro/api-client";
import {
  AD_MONTH_NAMES,
  AD_MONTH_NAMES_NE,
  BS_MONTH_NAMES,
  BS_MONTHS_NE,
  formatBsCivilIsoRange,
} from "@vedic-patro/domain/calendar/bs-calendar";
import type { Era } from "@vedic-patro/domain/calendar/era";
import { formatBrowsePatroYear } from "@vedic-patro/domain/calendar/patro-year-axis";
import { useLocale } from "@vedic-patro/i18n/react";
import type { PageStatus } from "../_shared";
import { kshayaViewOf } from "./kshaya-view";

/** AD year N begins in BS N+56 (Poush) and ends in BS N+57. */
const AD_TO_BS = 56;
/** The years listed around the browsed BS year. */
const NEARBY_BEFORE = 1;
const NEARBY_AFTER = 3;

export type AdhikMaasView = {
  key: string;
  /** "अधिक जेठ" / "Adhik Jestha". */
  name: string;
  bsRange: string;
  adRange: string;
  days: string;
  /** The month that follows it under the same name. */
  nijNote: string;
};

/** A kshaya month of the year, and the two adhik months either side of it. */
export type KshayaMonthView = Omit<AdhikMaasView, "nijNote"> & { adhikNote: string };

/** The kshaya years of BS 1900–2200 in the Surya reckoning; each is asked again, so one without a kshaya month is not listed. */
const KSHAYA_YEARS = [2020, 2039, 2085, 2104, 2142, 2161, 2180];

export type KshayaYear = { year: number; label: string; month: string; active: boolean };

export type AdhikNearbyYear = {
  year: number;
  label: string;
  /** The adhik month's name, or null when the year has none (undefined while loading). */
  month: string | null | undefined;
  active: boolean;
};

/** The engine spells Baisakh "Baishakh"; every other month matches `BS_MONTH_NAMES`. */
function monthIndexOf(name: string): number {
  const key = name.trim().toLowerCase().replace("baishakh", "baisakh");
  return BS_MONTH_NAMES.findIndex((m) => m.toLowerCase() === key);
}

function monthLabel(name: string, isEn: boolean): string {
  const i = monthIndexOf(name);
  if (i < 0) return name;
  return isEn ? BS_MONTH_NAMES[i]! : BS_MONTHS_NE[i]!;
}

function formatAdRange(startIso: string, endIso: string, isEn: boolean, digits: (v: string | number) => string): string {
  const names = isEn ? AD_MONTH_NAMES : AD_MONTH_NAMES_NE;
  const [ay, am, ad] = startIso.split("-").map(Number);
  const [by, bm, bd] = endIso.split("-").map(Number);
  const a = `${digits(ad!)} ${names[am! - 1]}`;
  const b = `${digits(bd!)} ${names[bm! - 1]}`;
  return ay === by ? `${a} – ${b} ${digits(by!)}` : `${a} ${digits(ay!)} – ${b} ${digits(by!)}`;
}

function daysBetween(startIso: string, endIso: string): number {
  return Math.round((Date.parse(endIso) - Date.parse(startIso)) / 86_400_000) + 1;
}

/** The BS years whose answers the browsed year needs. */
function bsYearsFor(era: Era, year: number): number[] {
  if (era === "bs") return [year];
  if (era === "ad") return [year + AD_TO_BS, year + AD_TO_BS + 1];
  return [];
}

export function useAdhikMaasPage({ year, era, kshayaYears: wantKshayaYears = false }: { year: number; era: Era; /** Also list the years with a kshaya month. */ kshayaYears?: boolean }) {
  const { t, lang, digits } = useLocale();
  const isEn = lang === "en";
  const yearLabel = formatBrowsePatroYear(era, year, lang, digits);
  const bsYears = bsYearsFor(era, year);
  const nearbyYears =
    era === "bs" ? Array.from({ length: NEARBY_BEFORE + NEARBY_AFTER + 1 }, (_, i) => year - NEARBY_BEFORE + i) : [];

  const asked = [...new Set([...bsYears, ...nearbyYears, ...(wantKshayaYears ? KSHAYA_YEARS : [])])];
  const queries = useQueries({
    queries: asked.map((y) => ({
      queryKey: specialMonthsKeys.year(y),
      queryFn: () => fetchSpecialMonths(y),
      staleTime: 1000 * 60 * 60 * 24,
    })),
  });
  const answer = (y: number): SpecialMonthsResponse | undefined => queries[asked.indexOf(y)]?.data;

  const main = bsYears.map((y) => queries[asked.indexOf(y)]!);
  const status: PageStatus = !bsYears.length
    ? "ready"
    : main.every((q) => q.data !== undefined)
      ? "ready"
      : main.some((q) => q.isError)
        ? "error"
        : "loading";

  const months: AdhikMaasView[] = [];
  const spans: { start: string; end: string }[] = [];
  let kshaya: string | null = null;
  const kshayaMonths: KshayaMonthView[] = [];
  for (const y of bsYears) {
    const data = answer(y);
    for (const adhik of data?.adhik_months ?? (data?.adhik_maas ? [data.adhik_maas] : [])) {
      if (!adhik.has_adhik_maas || !adhik.month_name || !adhik.start_date || !adhik.end_date) continue;
      if (era === "ad" && Number(adhik.start_date.slice(0, 4)) !== year) continue;
      const month = monthLabel(adhik.month_name, isEn);
      spans.push({ start: adhik.start_date, end: adhik.end_date });
      months.push({
        key: adhik.start_date,
        name: t("adhik_page.adhik_name", { month }),
        bsRange: formatBsCivilIsoRange(adhik.start_date, adhik.end_date, lang, digits),
        adRange: formatAdRange(adhik.start_date, adhik.end_date, isEn, digits),
        days: t("adhik_page.days", { count: digits(daysBetween(adhik.start_date, adhik.end_date)) }),
        nijNote: t("adhik_page.nij_note", { month }),
      });
    }
    const k = kshayaViewOf(data?.kshaya_maas, { lang, digits, t });
    if (k) {
      kshaya = t("adhik_page.kshaya_found", { month: k.name, range: k.range, adhik: k.adhik || "—" });
      if (era === "bs" || Number(k.startDate.slice(0, 4)) === year) {
        kshayaMonths.push({
          key: k.startDate,
          name: k.name,
          bsRange: k.range,
          adRange: formatAdRange(k.startDate, k.endDate, isEn, digits),
          days: t("adhik_page.days", { count: digits(daysBetween(k.startDate, k.endDate)) }),
          adhikNote: k.adhik ? t("ui.home.kshaya_maas_adhik", { adhik: k.adhik }) : "",
        });
      }
    }
  }

  const nearby: AdhikNearbyYear[] = nearbyYears.map((y) => {
    const data = answer(y);
    const names = (data?.adhik_months ?? (data?.adhik_maas ? [data.adhik_maas] : []))
      .filter((a) => a.has_adhik_maas && a.month_name)
      .map((a) => monthLabel(a.month_name!, isEn));
    return {
      year: y,
      label: digits(y),
      month: data === undefined ? undefined : names.length ? names.join(", ") : null,
      active: y === year,
    };
  });

  const kshayaYears: KshayaYear[] = (wantKshayaYears && bsYears.length ? KSHAYA_YEARS : []).flatMap((y) => {
    const k = kshayaViewOf(answer(y)?.kshaya_maas, { lang, digits, t });
    if (!k) return [];
    const shown = era === "ad" ? Number(k.startDate.slice(0, 4)) : y;
    return [{ year: shown, label: digits(shown), month: k.months, active: shown === year }];
  });

  // The year's adhik maas, against the Nepal clock: on now, still to come, or over.
  const nowMs = useNowMs();
  let hero: NowHeroView | undefined;
  const dayMs = (iso: string) => Date.parse(`${iso}T00:00:00+05:45`);
  const pick = spans.findIndex((sp) => nowMs < dayMs(sp.end) + 86_400_000);
  const shown = pick >= 0 ? pick : spans.length - 1;
  if (shown >= 0) {
    const sp = spans[shown]!;
    const m = months[shown]!;
    const start = dayMs(sp.start);
    const end = dayMs(sp.end) + 86_400_000;
    const state = nowMs >= end ? "past" : nowMs >= start ? "on" : "next";
    hero = {
      eyebrow: t(state === "on" ? "now_hero.adhik_now" : state === "next" ? "now_hero.adhik_next" : "now_hero.adhik_past"),
      live: state === "on",
      tone: state === "past" ? "plain" : "neutral",
      title: m.name,
      subtitle: m.bsRange,
      progress: state === "on" ? (nowMs - start) / (end - start) : undefined,
      foot: {
        left: m.days,
        right:
          state === "on"
            ? t("now_hero.left", { time: spanText(end - nowMs, t, digits) })
            : state === "next"
              ? t("now_hero.starts_in", { time: spanText(start - nowMs, t, digits) })
              : undefined,
      },
      facts: [{ label: t("adhik_page.ad_label"), value: m.adRange }],
    };
  }

  return {
    hero,
    copy: {
      title: t("adhik_page.title"),
      subtitle: t("adhik_page.subtitle"),
      intro: t("adhik_page.intro"),
      resultTitle: t("adhik_page.result_title", { year: yearLabel }),
      none: t("adhik_page.none", { year: yearLabel }),
      unsupported: t("adhik_page.unsupported"),
      bsLabel: t("adhik_page.bs_label"),
      adLabel: t("adhik_page.ad_label"),
      lengthLabel: t("adhik_page.length_label"),
      nearbyTitle: t("adhik_page.nearby_title"),
      nearbyNone: t("adhik_page.nearby_none"),
      learnTitle: t("adhik_page.learn_title"),
      observeTitle: t("adhik_page.observe_title"),
      readMore: t("adhik_page.read_more"),
      loading: t("common.loading"),
      error: t("common.load_error"),
      backHome: t("panchak.back_home"),
    },
    status,
    supported: bsYears.length > 0,
    months,
    kshaya,
    kshayaMonths,
    kshayaYears,
    kshayaCopy: {
      intro: t("adhik_page.kshaya.intro"),
      resultTitle: t("adhik_page.kshaya.result_title", { year: yearLabel }),
      none: t("adhik_page.kshaya.none", { year: yearLabel }),
      yearsTitle: t("adhik_page.kshaya.years_title"),
      learnTitle: t("adhik_page.kshaya.learn_title"),
      observeTitle: t("adhik_page.observe_kshaya_title"),
    },
    kshayaLearn: (["what", "why", "rare"] as const).map((k) => ({
      key: k,
      title: t(`adhik_page.kshaya.${k}_title`),
      body: t(`adhik_page.kshaya.${k}_body`),
    })),
    kshayaObserve: (["before", "month", "after", "festivals"] as const).map((k) => ({
      key: k,
      title: t(`adhik_page.kshaya.${k}_title`),
      body: t(`adhik_page.kshaya.${k}_body`),
    })),
    nearby,
    learn: (["what", "why", "how", "name"] as const).map((k) => ({
      key: k,
      title: t(`adhik_page.learn.${k}_title`),
      body: t(`adhik_page.learn.${k}_body`),
    })),
    observe: (["do", "avoid"] as const).map((k) => ({
      key: k,
      title: t(`adhik_page.observe.${k}_title`),
      body: t(`adhik_page.observe.${k}_body`),
    })),
    /** The learn article that explains adhik and kshaya maas in full. */
    learnSlug: "adhik-kshaya-maas",
  };
}

export type AdhikMaasPage = ReturnType<typeof useAdhikMaasPage>;
