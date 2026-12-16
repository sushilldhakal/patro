// design-ok-file: a fixed-size phone wallpaper canvas (pixel geometry for the screenshot), not page layout.
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { fetchPanchangaDay, panchangaKeys, type PanchangaDay } from "@/lib/api";
import { parsePatroDayUrl } from "@/lib/patro-day-url";
import { parseCivilIsoToDate } from "@vedic-patro/domain/calendar/patro-day";
import { parseStoredCalculationSystem, setCalculationSystem, getCalculationSystem } from "@vedic-patro/domain/calendar/calculation-system";
import { searchToLocation } from "@/lib/url-state";
import { useRouteLoading } from "@/lib/route-loading";
import { useLocale, bilingualText, normalizeLang } from "@/i18n/locale";
import { BS_MONTH_NAMES, BS_MONTHS_NE, adToBS } from "@vedic-patro/domain/calendar/bs-calendar";
import {
  formatTimeShort,
  getPanchangaDetail,
  getSunriseDisplay,
  getSunsetDisplay,
  getVaaraEn,
  getVaaraNe,
  toNepaliDigits,
} from "@vedic-patro/read-models/panchanga/panchanga-format";
import { tFor } from "@vedic-patro/i18n/runtime";

/**
 * Headless render target for the iPhone daily wallpaper. The server (`/v1/wallpaper`) opens this
 * page at the phone's size and screenshots it; an Apple Shortcut fetches that PNG each morning and
 * sets it as the wallpaper. The page derives the day itself, like every other page: the server only
 * takes the picture. Query: lat, lon, tz, place, lang (ne|en), system (drik|surya_siddhanta),
 * screen (lock|home), ad (1 = the AD date under the BS one). Not linked anywhere.
 */
const routeApi = getRouteApi("/panchanga/wallpaper");

/** The CSS size of the frame; the server screenshots it at 3x (1179 × 2556, an iPhone's screen). */
const WALLPAPER_W = 393;
const WALLPAPER_H = 852;

const KATHMANDU = { label: "Kathmandu", params: { lat: 27.7172, lon: 85.324, timezone: "Asia/Kathmandu" } } as const;

function query(): URLSearchParams {
  return new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
}

function anga(p: PanchangaDay | undefined, key: "tithi" | "nakshatra" | "yoga" | "karana"): PanchangaDay[typeof key] {
  if (!p) return undefined;
  const fromDetail = p.mode === "ephemeris" ? undefined : getPanchangaDetail(p)?.[key];
  return fromDetail ?? p[key];
}

export function PanchangaWallpaper() {
  const { lang, digits, setLang } = useLocale();
  const search = routeApi.useSearch();
  const location = searchToLocation(search) ?? KATHMANDU;
  const [wanted] = useState(() => {
    const q = query();
    // Before the first request, so the day is worked out in the reader's own system.
    const system = parseStoredCalculationSystem(q.get("system"));
    if (system && system !== getCalculationSystem()) setCalculationSystem(system);
    return { lang: normalizeLang(q.get("lang") ?? "ne"), screen: q.get("screen") === "home" ? "home" : "lock", ad: q.get("ad") === "1" };
  });
  useEffect(() => {
    if (wanted.lang !== lang) void setLang(wanted.lang);
  }, [wanted.lang, lang, setLang]);
  useRouteLoading(false);

  const dayState = parsePatroDayUrl(search as Record<string, unknown>, wanted.lang === "en" ? "en" : "ne");
  const q = useQuery({
    queryKey: panchangaKeys.daySelection(dayState, location.params),
    queryFn: () => fetchPanchangaDay(dayState, location.params),
    staleTime: Infinity,
  });
  const p = q.data;

  // Tell the screenshotter the fonts are in and the day has painted.
  const ready = (Boolean(p) || q.isError) && lang === wanted.lang;
  useEffect(() => {
    if (!ready) return;
    let raf = 0;
    const mark = () => document.getElementById("wallpaper-capture")?.setAttribute("data-og-ready", "1");
    void document.fonts.ready.then(() => {
      raf = requestAnimationFrame(() => requestAnimationFrame(mark));
    });
    const timer = window.setTimeout(mark, 400);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [ready]);

  const sky = "#141A3A";
  const moonInk = "#F4D58D";
  const ink = "#EEF0FA";
  const muted = "#C9CFF2";
  const civil = p?.date_ad ? parseCivilIsoToDate(p.date_ad) : new Date();
  const bs = adToBS(civil);
  const month = bilingualText(lang, BS_MONTHS_NE[bs.month - 1], BS_MONTH_NAMES[bs.month - 1]);
  const weekday = p ? bilingualText(lang, getVaaraNe(p, p.weekday) ?? "", getVaaraEn(p, p.weekday) ?? "") : "";
  const bsLine = lang === "en" ? `${weekday}, ${bs.day} ${month} ${bs.year}` : `${weekday}, ${month} ${digits(bs.day)}, ${digits(bs.year)}`;
  // The AD date only when the reader asks for both; it stays Latin so Nepali text keeps no English month names.
  const adLine = wanted.ad ? civil.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "";

  const name = (key: "tithi" | "nakshatra" | "yoga" | "karana") => {
    const a = anga(p, key);
    return a ? bilingualText(lang, a.name_ne ?? a.name ?? "—", a.name ?? a.name_ne ?? "—") : "—";
  };
  const t0 = anga(p, "tithi");
  const tithiEnd = formatTimeShort(t0 && "end_local_time" in t0 ? t0.end_local_time : undefined);
  const until = tFor(lang, "sections.until");
  const tithiUntil = !tithiEnd ? "" : lang === "en" ? `${until} ${tithiEnd}` : `${toNepaliDigits(tithiEnd)} ${until}`;
  // 1-15 shukla, 16-30 krishna; without a number, the middle of the paksha the day names.
  const krishnaDay = /krishna|कृष्ण/i.test(`${p?.paksha ?? ""} ${p?.paksha_ne ?? ""}`);
  const tithiNo = (t0 && "number" in t0 ? t0.number : undefined) ?? (krishnaDay ? 23 : 8);
  const paksha = p ? tFor(lang, tithiNo > 15 ? "ui.settings.wallpaper_krishna" : "ui.settings.wallpaper_shukla") : "";
  const limbs = (["nakshatra", "yoga", "karana"] as const)
    .map((k) => `${name(k)} ${tFor(lang, k === "nakshatra" ? "nakshatra" : `kundali.${k}`)}`)
    .join(" · ");
  const sunLine = `${tFor(lang, "kundali.sunrise")} ${(p && getSunriseDisplay(p)) || "—"} · ${tFor(lang, "kundali.sunset")} ${(p && getSunsetDisplay(p)) || "—"}`;

  return (
    <div id="wallpaper-capture" style={{ width: WALLPAPER_W, height: WALLPAPER_H, position: "relative", overflow: "hidden", background: sky, color: ink }}>
      <Backdrop />
      {wanted.screen === "home" ? (
        // Home screen: icons cover most of it, so it is the picture and the tithi only.
        <div style={{ position: "absolute", left: 0, right: 0, top: 196, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <Moon tithi={tithiNo} size={210} lit={moonInk} />
          <div style={{ marginTop: 30, fontSize: 24, lineHeight: 1.2, fontWeight: 800, color: moonInk }}>{[paksha, name("tithi")].filter(Boolean).join(" ")}</div>
          <div style={{ fontSize: 15, color: muted }}>{`${month} ${digits(bs.day)} · ${weekday}`}</div>
        </div>
      ) : (
        // Lock screen: the clock and widgets keep the top 300 px; notifications rise from the bottom over the hills.
        <div style={{ position: "absolute", left: 24, right: 24, top: 312, display: "flex", gap: 16, alignItems: "flex-start" }}>
          <Moon tithi={tithiNo} size={78} lit={moonInk} />
          <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 22, lineHeight: 1.25, fontWeight: 800 }}>{bsLine}</div>
            {adLine ? <div style={{ fontSize: 15, lineHeight: 1.3, color: muted }}>{adLine}</div> : null}
            <div style={{ marginTop: 6, fontSize: 18, lineHeight: 1.3, fontWeight: 600, color: moonInk }}>
              {[paksha, name("tithi")].filter(Boolean).join(" ")} <span style={{ fontSize: 14, fontWeight: 400, color: muted }}>{tithiUntil}</span>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.4, color: muted }}>{limbs}</div>
            <div style={{ fontSize: 14, lineHeight: 1.4, color: muted }}>{sunLine}</div>
          </div>
        </div>
      )}
    </div>
  );
}

const STARS = [[22, 48], [70, 30], [118, 58], [160, 24], [214, 40], [262, 22], [300, 56], [350, 34], [372, 90], [30, 150], [352, 170], [18, 236], [376, 250], [40, 470], [120, 500], [200, 488], [290, 510], [356, 476], [84, 560], [250, 580], [330, 600], [160, 612]] as const;

/** Stars and two ranges of hills; the hills sit where notifications and the dock go. */
function Backdrop() {
  return (
    <svg width={WALLPAPER_W} height={WALLPAPER_H} viewBox={`0 0 ${WALLPAPER_W} ${WALLPAPER_H}`} aria-hidden style={{ position: "absolute", inset: 0 }}>
      {STARS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.6 : 1} fill="#FFFFFF" opacity={0.35 + ((i * 37) % 60) / 100} />
      ))}
      <path d="M0 700 L40 668 L72 684 L118 630 L150 660 L196 604 L236 650 L270 628 L318 676 L352 646 L393 672 L393 852 L0 852 Z" fill="#232B5C" />
      <ellipse cx={150} cy={690} rx={70} ry={10} fill="#FFFFFF14" />
      <path d="M0 760 L54 722 L96 744 L150 706 L210 748 L262 716 L318 752 L393 728 L393 852 L0 852 Z" fill="#0C1129" />
    </svg>
  );
}

/** The Moon as it stands at this tithi: lit on the right while waxing, on the left while waning. */
function Moon({ tithi, size, lit }: { tithi: number; size: number; lit: string }) {
  const elong = ((tithi - 0.5) * 12 * Math.PI) / 180;
  const rx = Math.abs(Math.cos(elong)) * 70;
  const gibbous = Math.cos(elong) < 0;
  const waning = tithi > 15;
  return (
    <div style={{ position: "relative", width: size, height: size, flex: "0 0 auto" }}>
      <div style={{ position: "absolute", inset: -size * 0.3, borderRadius: "50%", background: `radial-gradient(circle, ${lit}40 30%, ${lit}00 70%)` }} />
      <svg width={size} height={size} viewBox="0 0 150 150" aria-hidden style={{ position: "relative" }}>
        <circle cx={75} cy={75} r={70} fill="#2B3268" />
        <path
          d={`M75 5 A70 70 0 0 1 75 145 A${rx.toFixed(2)} 70 0 0 ${gibbous ? 1 : 0} 75 5 Z`}
          fill={lit}
          transform={waning ? "translate(150 0) scale(-1 1)" : undefined}
        />
      </svg>
    </div>
  );
}
