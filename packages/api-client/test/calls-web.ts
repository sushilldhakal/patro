// URL golden calls for apps/web/src/lib/api.ts.
import * as api from "@/lib/api";
import type { LocationParams } from "@vedic-patro/api-client";
import type { InstantQuery } from "@vedic-patro/domain/calendar/instant";
import type { PatroDisplayContext } from "@/lib/patro-day-url";
import type { PatroDayFetchState } from "@/lib/patro-day-url";
import { setCalculationSystem } from "@vedic-patro/domain/calendar/calculation-system";
// The goldens are the Surya Siddhanta: the default, so no siddhanta= in the URLs.
setCalculationSystem("surya_siddhanta");
const L: (LocationParams | undefined)[] = [undefined, { city_id: 1283240, timezone: "Asia/Kathmandu" }, { lat: 27.7, lon: 85.3, timezone: "Asia/Kathmandu" }, { city: "Pokhara", lat: 28.2, lon: 83.98 }, { city: "पोखरा", lat: 28.2, lon: 83.98 }];
const moment: InstantQuery = { inputEra: "bs", year: 2050, month: 5, day: 12, clock: "06:30" };
const display: PatroDisplayContext = { era: "bs", language: "ne" };
const states: PatroDayFetchState[] = [
  { kind: "today", display },
  { kind: "jd", jd: 2461324.5, display: { era: "ad", language: "en" } },
  { kind: "input", inputEra: "bs", year: 2083, month: 6, day: 24, display },
];
import * as pkg from "@vedic-patro/api-client";
const a = { ...pkg, ...api };
export const calls: [string, () => unknown][] = [];
const add = (n: string, f: () => unknown) => calls.push([n, f]);
L.forEach((loc, i) => {
  const s = `#${i}`;
  add("fetchNearestCity" + s, () => a.fetchNearestCity(27.7, 85.3, "NP"));
  add("searchCities" + s, () => a.searchCities("kath", 15, "NP"));
  states.forEach((st, j) => {
    add(`fetchPanchangaDay${j}` + s, () => a.fetchPanchangaDay(st, loc, { clock: "06:00" }));
    add(`fetchRashifal${j}` + s, () => a.fetchRashifal(st, "monthly", loc));
    add(`fetchPersonalRashifal${j}` + s, () => a.fetchPersonalRashifal(st, "daily", { moment, birthLat: 27.7, birthLon: 85.3, birthTz: "Asia/Kathmandu" }, loc));
    add(`fetchPanchangaAtTimeForDay${j}` + s, () => a.fetchPanchangaAtTimeForDay(st, "06:30", loc, { ayanamsha: "lahiri" }));
  });
  add("fetchPanchangaCivilDay" + s, () => a.fetchPanchangaCivilDay("2026-10-10", display, loc));
  add("fetchNepalPanchanga" + s, () => a.fetchNepalPanchanga("2026-10-10", loc));
  add("fetchCivilTimeline" + s, () => a.fetchCivilTimeline("2026-10-10", "ad", loc));
  add("fetchPanchangaAtTime" + s, () => a.fetchPanchangaAtTime("2026-10-10T06:30", loc, { ayanamsha: "lahiri" }));
  add("fetchPanchangaAtTimeJd" + s, () => a.fetchPanchangaAtTimeJd(2461324.5, "06:30", loc));
  add("fetchTropicalSeasons" + s, () => a.fetchTropicalSeasons(loc));
  add("fetchVimshottari" + s, () => a.fetchVimshottari(moment, loc, { ayanamsha: "lahiri", cycles: 2 }));
  add("fetchGochar" + s, () => a.fetchGochar("2026-10-10", "ad", loc));
  add("fetchGocharJd" + s, () => a.fetchGocharJd(2461324.5, loc));
  add("fetchGocharIngress" + s, () => a.fetchGocharIngress("2026-04-14", "2027-04-13", loc, { level: "rashi", era: "bs" }));
  add("fetchGrahaSthiti" + s, () => a.fetchGrahaSthiti("2026-10-10", loc, "ad"));
  add("fetchGrahaAstaYear" + s, () => a.fetchGrahaAstaYear(2083, loc, "bs"));
  add("fetchGrahaVakriYear" + s, () => a.fetchGrahaVakriYear(2083, loc, "bs"));
  add("fetchEclipseYear" + s, () => a.fetchEclipseYear("solar", 2083, loc, "bs"));
  add("fetchPanchakYear" + s, () => a.fetchPanchakYear(2083, loc, "bs"));
  add("fetchMonthCalendar" + s, () => a.fetchMonthCalendar(2083, 6, loc));
  add("fetchMonthCalendar-opts" + s, () => a.fetchMonthCalendar(2026, 10, loc, { era: "ad", clock: "06:00", full: false, excludeInternational: true }));
  add("fetchYearWheelCalendar" + s, () => a.fetchYearWheelCalendar(2083, loc, "bs"));
  add("fetchYearSunTimes" + s, () => a.fetchYearSunTimes(2083, "bs", loc));
  add("fetchSait" + s, () => a.fetchSait(2083, "vivah", loc));
  add("fetchSaitDetail" + s, () => a.fetchSaitDetail(2083, "vivah", loc, ["b", "a"], "janma"));
  add("fetchSaitPersonalize" + s, () => a.fetchSaitPersonalize(2083, "vivah", loc, moment, "Asia/Kathmandu", "male"));
  add("fetchSaitMonthAll" + s, () => a.fetchSaitMonthAll(2083, 6, loc));
  add("fetchElementSpans" + s, () => a.fetchElementSpans("tithi", { era: "bs", year: 2083, month: 6 }, loc));
  add("fetchElementMonth" + s, () => a.fetchElementMonth("tithi", 2083, 6, loc));
  add("fetchElementDay" + s, () => a.fetchElementDay("tithi", "2026-10-10", loc));
  add("fetchKundali" + s, () => a.fetchKundali("2026-10-10", "ad", loc));
  add("fetchShadbala" + s, () => a.fetchShadbala(moment, loc));
  add("fetchKundaliDetail" + s, () => a.fetchKundaliDetail(moment, loc, { ayanamsha: "raman" }));
  add("streamKundaliReport" + s, () => a.streamKundaliReport(moment, loc, { lang: "ne" }, () => {}));
});
add("fetchPopularCities", () => a.fetchPopularCities());
add("fetchJanmaRashi", () => a.fetchJanmaRashi(moment, "Asia/Kathmandu"));
add("fetchCalendarHeader", () => a.fetchCalendarHeader(2083, 6));
add("fetchPatroMonth", () => a.fetchPatroMonth(2083, 6));
add("fetchHolidays", () => a.fetchHolidays(2083, "bs"));
add("fetchHolidays-ad", () => a.fetchHolidays(2026, "ad"));
add("fetchFestivals", () => a.fetchFestivals(2083));
add("fetchFestivals-month", () => a.fetchFestivals(2083, { month: 6, era: "bs" }));
add("fetchUpcomingFestivals", () => a.fetchUpcomingFestivals(30, 10, true));
add("fetchSaitYears", () => a.fetchSaitYears());
add("fetchSaitAbout", () => a.fetchSaitAbout());
add("fetchSaitAboutCategory", () => a.fetchSaitAboutCategory("vivah"));
add("fetchElements", () => a.fetchElements());
add("fetchAdToBs", () => a.fetchAdToBs("2026-10-10"));
add("fetchBsToAd", () => a.fetchBsToAd("2083-06-24"));
add("fetchSpecialMonths", () => a.fetchSpecialMonths(2083));
add("fetchYogaReference", () => a.fetchYogaReference());
add("fetchBhavaReference", () => a.fetchBhavaReference());
add("fetchDashaChildren", () => a.fetchDashaChildren("Sun", "2020-01-01", "2026-01-01", "vimshottari"));
add("fetchKundaliMilan", () => a.fetchKundaliMilan({ moment, lat: 27.7, lon: 85.3, timezone: "Asia/Kathmandu" }, { moment, lat: 1, lon: 2, timezone: "UTC" }, { lang: "ne" }));
add("fetchVastuSketch", () => a.fetchVastuSketch({ plot_width: 10, plot_depth: 12, facing: "east", plan: { bedrooms: 2, toilets: 1, bathrooms: 1, combined: 0, master_bedroom: 1, extras: [], mode: "flexible", storeys: 1, floors: {} } }));
add("fetchPatroCapabilities", () => a.fetchPatroCapabilities());

// ─── Documents ───────────────────────────────────────────────────────────────
import * as docs from "@/lib/documents-api";
const d = { ...pkg, ...docs };
add("fetchDocuments", () => d.fetchDocuments());
add("fetchDocumentDetail", () => d.fetchDocumentDetail("hanuman chalisa"));
add("fetchDocumentChapter", () => d.fetchDocumentChapter("bhagavad-gita", 3));
add("fetchDocumentChapterPage", () => d.fetchDocumentChapterPage("bhagavad-gita", 3, { cursor: 10, direction: "prev", limit: 25, verse: "3.1" }));
add("fetchVedaDaily", () => d.fetchVedaDaily("2026-10-10"));

// ─── Auth and profiles (method and body are part of the record) ──────────────
import * as auth from "@/lib/auth/client";
const au = { ...pkg, ...auth };
add("apiSignup", () => au.apiSignup("a@b.np", "pw123456"));
add("apiLogin", () => au.apiLogin("a@b.np", "pw123456"));
add("apiGoogle", () => au.apiGoogle("google-id-token"));
add("apiFacebook", () => au.apiFacebook("fb-access-token"));
add("apiForgotPassword", () => au.apiForgotPassword("a@b.np"));
add("apiResetPassword", () => au.apiResetPassword("reset-token", "pw654321"));
add("apiVerifyEmail", () => au.apiVerifyEmail("verify-token"));
add("apiMe", () => au.apiMe());
add("apiResendVerification", () => au.apiResendVerification());
add("listProfiles", () => au.listProfiles());
add("createProfile", () => au.createProfile({ full_name: "राम", birth_era: "bs", birth_date: "2050-05-12" }));
add("updateProfile", () => au.updateProfile("p-1", { full_name: "Ram" }));
add("deleteProfile", () => au.deleteProfile("p-1"));
add("apiDeleteAccount", () => au.apiDeleteAccount());
add("apiLogout", async () => {
  await au.tokenStore.set({ access_token: "acc", refresh_token: "ref", token_type: "bearer", expires_in: 3600 });
  await au.apiLogout();
});

// ─── Sky favourites (account-backed when signed in) ─────────────────────────
// The sync/merge lives in @vedic-patro/features (useSkyBookmarks) and is not
// exported; these are the two requests it makes when signed in.
import { fetchSkyFavourites, putSkyFavourites } from "@vedic-patro/api-client";
add("syncFavourites", () => fetchSkyFavourites());
add("putFavourites", () => putSkyFavourites(["M31", "M42"]));
