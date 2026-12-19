// node --test scripts/story
import assert from "node:assert/strict";
import test from "node:test";
import { storyData } from "./story.mjs";

test("story data reads clocks past midnight as 24+ and maps the day", () => {
  const p = {
    bs_date: { year: 2083, month: 9, day: 4, month_name_ne: "पौष" },
    weekday: "शनिवार",
    lunar_month: { name: "Mangsir", is_adhik: false },
    tithi: { name_ne: "दशमी", next_ne: "एकादशी", end: "2026-12-20 01:58" },
    chandra_rashi_spans: [{ name_ne: "मीन", end_time: "2026-12-19T05:58:13+00:00" }, { name_ne: "मेष" }],
    planets: { jupiter: { rashi_ne: "सिंह", dms_in_rashi: "07°50'20\"", is_retrograde: true }, rahu: { rashi_ne: "कुम्भ", dms_in_rashi: "03°14'52\"", is_retrograde: true } },
    muhurta: { inauspicious_timings: [{ key: "rahu_kalam", segments: [{ start_time: "2026-12-19T09:26:47+05:45", end_time: "2026-12-19T10:43:21+05:45", start_local_time_short: "09:26", end_local_time_short: "10:43" }] }] },
    festivals: [{ name_ne: "कीर्तिपुरमा इन्द्रायणी जात्रा" }],
    detail: {
      samvatsara: { name_ne: "रौद्र" },
      ns_date: { year: 1147 },
      paksha: { name_ne: "शुक्ल पक्ष", lunar_month_ne: "मार्गशीर्ष" },
      sunrise: { utc: "2026-12-19T01:08:41+00:00", local: "2026-12-19T06:53:41+05:45" },
      moonset: { local: "2026-12-20T02:41:34+05:45", local_time_short: "02:41" },
      choghadiya: [{ phase: "day", name_ne: "अमृत", start_g: 0 }, { phase: "night", name_ne: "चर", start_g: 42.75 }],
    },
  };
  const d = storyData(p, "2026-12-19");
  assert.equal(d.panchanga[0].till, "25:58");
  assert.equal(d.sunMoon.moonset, "26:41");
  assert.equal(d.sunMoon.sunrise, "06:54");
  assert.equal(d.panchanga[4].till, "11:43");
  assert.deepEqual(d.muhurta, [{ name: "राहु काल", type: "bad", time: "09:26–10:43" }]);
  assert.deepEqual(d.choghadiya.day[0], { start: "06:54", name: "अमृत", type: "good" });
  assert.deepEqual(d.choghadiya.night[0], { start: "24:00", name: "चर", type: "neu" });
  assert.deepEqual(d.planets.map((x) => x.flag ?? ""), ["वक्री", ""]);
  assert.equal(d.tithiLine, "मार्गशीर्ष शुक्ल दशमी");
  assert.equal(d.samvat[1], "नेपाल संवत् 1147");
  assert.equal(d.festival, "कीर्तिपुरमा इन्द्रायणी जात्रा");
  // A moonset before the day's midnight reads as its own clock, not a negative one.
  const early = storyData({ ...p, detail: { ...p.detail, moonset: { local: "2026-12-18T23:30:00+05:45", local_time_short: "23:30" }, moonrise: { local: "2026-12-18T23:30:00+05:45" } } }, "2026-12-19");
  assert.equal(early.sunMoon.moonset, "23:30");
  assert.equal(early.sunMoon.moonrise, "23:30");
  // Shaka turns over in BS Chaitra once lunar Chaitra begins.
  assert.equal(storyData({ ...p, bs_date: { ...p.bs_date, year: 2082, month: 12 }, lunar_month: { name: "Chaitra" } }, "2026-03-25").samvat[2], "शक 1948");
  assert.equal(storyData({ ...p, bs_date: { ...p.bs_date, year: 2082, month: 12 }, lunar_month: { name: "Phalgun" } }, "2026-03-10").samvat[2], "शक 1947");
});
