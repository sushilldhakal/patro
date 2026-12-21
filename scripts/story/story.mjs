// The daily Facebook story (1080×1920 PNG): fills template.html from one day's panchanga payload
// (GET /panchanga/{iso}?detail=true, Kathmandu) and screenshots it with headless Chromium.
// Nothing is calculated here except clock arithmetic; every value comes from the Rust API.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const KTM_OFFSET_MIN = 345; // +05:45 since 1986
const PLANETS = [["sun", "सूर्य"], ["moon", "चन्द्र"], ["mars", "मंगल"], ["mercury", "बुध"], ["jupiter", "गुरु"], ["venus", "शुक्र"], ["saturn", "शनि"], ["rahu", "राहु"], ["ketu", "केतु"]];
const GOOD_CHOGHADIYA = new Set(["अमृत", "शुभ", "लाभ"]);
const MUHURTA = [
  ["auspicious_timings", "brahma_muhurta", "ब्रह्म मुहूर्त", "good"],
  ["auspicious_timings", "abhijit", "अभिजित", "good"],
  ["inauspicious_timings", "rahu_kalam", "राहु काल", "bad"],
  ["inauspicious_timings", "yamaganda", "यमगण्ड", "bad"],
  ["inauspicious_timings", "gulika", "गुलिक काल", "bad"],
  ["inauspicious_timings", "dur_muhurtam", "दुर्मुहूर्त", "bad"],
  ["auspicious_timings", "godhuli_muhurta", "गोधूलि", "good"],
];

/** An instant as Kathmandu clock time counted from the day's midnight: past midnight reads 24+ ("26:41").
 * `short` is the API's own "HH:MM" for it, kept as is so the story shows what the app shows. */
function clockOn(iso, instant, short) {
  const ms = Date.parse(instant);
  if (!Number.isFinite(ms)) return "";
  const midnight = Date.parse(`${iso}T00:00:00Z`) - KTM_OFFSET_MIN * 60_000;
  // A time before this midnight (a moonset left over from the day before) reads as its own clock, never negative.
  const days = Math.max(0, Math.floor((ms - midnight) / 86_400_000));
  const m = /^(\d\d):(\d\d)/.exec(short ?? "");
  if (m) return `${String(Number(m[1]) + 24 * days).padStart(2, "0")}:${m[2]}`;
  let min = Math.round((ms - midnight) / 60_000);
  if (min < 0) min = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}
/** "2026-12-19 16:58" (the API's local end time) as a clock on `iso`. */
const localClockOn = (iso, local) => (local ? clockOn(iso, `${local.replace(" ", "T")}:00+05:45`) : "");
const degMin = (dms) => {
  const m = /^(\d+)°(\d+)'/.exec(dms ?? "");
  return m ? `${Number(m[1])}°${m[2]}'` : "";
};

/** The template's data for one day. `p` is the day payload with detail=true. */
export function storyData(p, iso) {
  const d = p.detail ?? {};
  const bs = p.bs_date ?? {};
  const samvatsara = d.samvatsara?.name_ne ?? "";
  const lunarMonth = p.lunar_month ?? {};
  // Shaka turns over at Chaitra shukla 1, a few weeks before BS Baisakh 1: BS − 135, one more once lunar Chaitra has begun in BS Chaitra.
  const shaka = Number(bs.year) - 135 + (bs.month === 12 && lunarMonth.name === "Chaitra" ? 1 : 0);
  const paksha = (d.paksha?.name_ne ?? "").replace(/\s*पक्ष$/, "");
  const masa = `${lunarMonth.is_adhik ? "अधिक " : ""}${d.paksha?.lunar_month_ne ?? lunarMonth.name_ne ?? ""}`;
  const anga = (label, block) => ({ label, value: block?.name_ne ?? "", next: block?.next_ne ?? "", till: localClockOn(iso, block?.end) });
  const rashiSpans = p.chandra_rashi_spans ?? [];
  const timing = (list, key) => (p.muhurta?.[list] ?? []).find((t) => t.key === key)?.segments ?? [];
  const muhurta = MUHURTA.flatMap(([list, key, name, type]) =>
    timing(list, key).slice(0, 1).map((s) => ({ name, type, time: `${clockOn(iso, s.start_time, s.start_local_time_short)}–${clockOn(iso, s.end_time, s.end_local_time_short)}` })),
  );
  const sunriseUtc = Date.parse(d.sunrise?.utc ?? "");
  const chog = (phase) =>
    (d.choghadiya ?? [])
      .filter((c) => c.phase === phase)
      .map((c) => ({
        start: clockOn(iso, new Date(sunriseUtc + c.start_g * 24 * 60_000).toISOString()),
        name: c.name_ne,
        type: GOOD_CHOGHADIYA.has(c.name_ne) ? "good" : c.name_ne === "चर" ? "neu" : "bad",
      }));
  const planets = PLANETS.filter(([id]) => p.planets?.[id]).map(([id, planet]) => {
    const g = p.planets[id];
    const flag = [g.is_combust && "अस्त", g.is_retrograde && id !== "rahu" && id !== "ketu" && "वक्री"].filter(Boolean).join(" ");
    return { id, planet, rashi: g.rashi_ne ?? "", deg: degMin(g.dms_in_rashi), ...(flag ? { flag } : {}) };
  });
  return {
    title: "वैदिक पात्रो",
    tagline: "दैनिक पञ्चाङ्ग · काठमाडौं",
    samvat: [`विक्रम संवत् ${bs.year} ${samvatsara}`.trim(), `नेपाल संवत् ${d.ns_date?.year ?? ""}`, `शक ${shaka}`],
    bs: { year: String(bs.year ?? ""), month: bs.month_name_ne ?? "", day: String(bs.day ?? "") },
    yearLine: `${bs.year} वि.सं. ${samvatsara}`.trim(),
    // Nepali text names BS dates only: no English month names.
    adDate: "",
    weekday: p.weekday ?? "",
    tithiLine: [masa, paksha, p.tithi?.name_ne].filter(Boolean).join(" "),
    meta: `ऋतु: ${p.ritu_ne ?? ""} · अयन: ${p.aayan_ne ?? ""}`,
    festival: (p.festivals ?? []).slice(0, 2).map((f) => f.name_ne || f.name).join(" · "),
    panchanga: [
      anga("तिथि", p.tithi),
      anga("नक्षत्र", p.nakshatra),
      anga("योग", p.yoga),
      anga("करण", p.karana),
      { label: "चन्द्र राशि", value: rashiSpans[0]?.name_ne ?? p.chandra_rashi_ne ?? "", next: rashiSpans[1]?.name_ne ?? "", till: rashiSpans.length > 1 ? clockOn(iso, rashiSpans[0].end_time, rashiSpans[0].end_local_time_short) : "" },
    ],
    sunMoon: Object.fromEntries(["sunrise", "sunset", "moonrise", "moonset"].map((k) => [k, clockOn(iso, d[k]?.local, d[k]?.local_time_short)])),
    muhurta,
    choghadiya: { day: chog("day"), night: chog("night") },
    planetNote: "उदयकालिक स्पष्टग्रह · सूर्य सिद्धान्त",
    planets,
    cta: "आफ्नो सहरको सूर्योदय, राहु काल र चौघडिया — वैदिक पात्रो एपमा",
    website: "vedicpatro.com",
    stores: "<b>निःशुल्क</b> · विज्ञापन रहित<br>App Store · Google Play",
    footnote: "२४ भन्दा माथिको समय भोलि सूर्योदय अघिको हो।",
    logo: "",
  };
}

/** Headless Chromium: STORY_BROWSER, else PATRO_RS_OG_BROWSER, else Playwright's, else a local Chrome. */
function browserPath() {
  const named = (process.env.STORY_BROWSER || process.env.PATRO_RS_OG_BROWSER || "").trim();
  if (named) return named;
  const pw = join(homedir(), ".cache/ms-playwright");
  if (existsSync(pw)) {
    // The same build the OG cards use on the server: headless_shell first, then full Chromium.
    const dirs = readdirSync(pw).sort().reverse();
    for (const [prefix, bin] of [["chromium_headless_shell-", "chrome-linux/headless_shell"], ["chromium-", "chrome-linux/chrome"]]) {
      const hit = dirs.filter((d) => d.startsWith(prefix)).map((d) => join(pw, d, bin)).find(existsSync);
      if (hit) return hit;
    }
  }
  const mac = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  return existsSync(mac) ? mac : "chromium";
}

/** Renders the story PNG to `out` (an absolute path). */
export function renderStory(data, out) {
  const dir = mkdtempSync(join(tmpdir(), "vp-story-"));
  try {
    const html = readFileSync(join(HERE, "template.html"), "utf8")
      .replace("<head>", `<head><base href="${pathToFileURL(HERE).href}/">`)
      .replace("<script>", `<script>window.DATA=${JSON.stringify(data).replace(/</g, "\\u003c")};</script><script>`);
    const page = join(dir, "story.html");
    writeFileSync(page, html);
    execFileSync(
      browserPath(),
      ["--headless", "--no-sandbox", "--hide-scrollbars", "--allow-file-access-from-files", "--window-size=1080,1920", "--force-device-scale-factor=1", "--virtual-time-budget=10000", `--screenshot=${out}`, pathToFileURL(page).href],
      { stdio: "ignore", timeout: 120_000 },
    );
    if (!existsSync(out)) throw new Error("the browser wrote no screenshot");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
