import { test } from "node:test";
import assert from "node:assert/strict";
import type { PanchangaDay } from "@vedic-patro/api-client";
import { buildDayTimePicks, clockMinutes } from "../src/events/day-time-picks";

const seg = (start: string, end?: string, until_full_night = false) => ({
  start_local_time_short: start,
  end_local_time_short: end,
  until_full_night,
});

// 5 Nov 2026 as the user's pasted panchanga: sunrise 6:17.
const day = {
  sun: { sunrise: "06:17" },
  muhurta: {
    auspicious_timings: [
      { key: "abhijit", name_ne: "अभिजित् मुहूर्त", name_en: "Abhijit", segments: [seg("11:25", "12:09")] },
      { key: "nishita", name_ne: "निशिता मुहूर्त", name_en: "Nishita", segments: [seg("23:21", "24:13")] },
      { key: "brahma", name_ne: "ब्रह्म मुहूर्त", name_en: "Brahma", segments: [seg("04:32", "05:25")] },
    ],
    inauspicious_timings: [
      { key: "rahu_kalam", name_ne: "राहु काल", name_en: "Rahu Kaal", segments: [seg("13:09", "14:32")] },
      { key: "baana", name_ne: "बाण", name_en: "Baana", segments: [seg("21:23", "06:17")] },
      { key: "yoga_visha", name_ne: "योग विष", name_en: "Yoga Visha", segments: [seg("05:24", undefined, true)] },
    ],
  },
  udaya_lagna: [
    { name: "Makara", name_ne: "मकर", start_local_time_short: "11:37", end_local_time_short: "13:20", pushkara_navamsha: [{ local_time_short: "12:02" }, { local_time_short: "12:25" }] },
    { name: "Simha", name_ne: "सिंह", start_local_time_short: "00:28", end_local_time_short: "02:44", pushkara_navamsha: [{ local_time_short: "01:52" }] },
    { name: "Dhanu", name_ne: "धनु", start_local_time_short: "09:33", end_local_time_short: "11:37" },
  ],
} satisfies PanchangaDay;

test("clock strings read as minutes, 12-hour and past midnight too", () => {
  assert.equal(clockMinutes("13:09"), 789);
  assert.equal(clockMinutes("1:09 PM"), 789);
  assert.equal(clockMinutes("12:05 AM"), 5);
  assert.equal(clockMinutes("24:13"), 1453);
  assert.equal(clockMinutes("—"), null);
});

test("shubh windows in day order; before sunrise and past 24:00 fall on the next date", () => {
  const { shubh } = buildDayTimePicks(day, "2026-11-05");
  assert.deepEqual(
    shubh.map((p) => [p.key, p.startDate, p.startTime, p.endDate, p.endTime]),
    [
      ["abhijit", "2026-11-05", "11:25", "2026-11-05", "12:09"],
      ["nishita", "2026-11-05", "23:21", "2026-11-06", "00:13"],
      ["brahma", "2026-11-06", "04:32", "2026-11-06", "05:25"],
    ],
  );
});

test("ashubh windows: an end before the start, and one running to sunrise", () => {
  const { ashubh } = buildDayTimePicks(day, "2026-11-05");
  const baana = ashubh.find((p) => p.key === "baana")!;
  assert.deepEqual([baana.startDate, baana.startTime, baana.endDate, baana.endTime], ["2026-11-05", "21:23", "2026-11-06", "06:17"]);
  const visha = ashubh.find((p) => p.key === "yoga_visha")!;
  assert.deepEqual([visha.startDate, visha.startTime, visha.endDate, visha.endTime], ["2026-11-06", "05:24", "2026-11-06", "06:17"]);
});

test("pushkara: one pick per moment, a ninth of the lagna long, lagnas with none left out", () => {
  const { pushkara } = buildDayTimePicks(day, "2026-11-05");
  assert.deepEqual(
    pushkara.map((p) => [p.nameNe, p.startDate, p.startTime, p.endTime]),
    [
      ["मकर", "2026-11-05", "12:02", "12:13"],
      ["मकर", "2026-11-05", "12:25", "12:36"],
      ["सिंह", "2026-11-06", "01:52", "02:07"],
    ],
  );
});

test("a window starting a minute before the rounded sunrise stays on the day, not the next morning", () => {
  // 6 Nov 2026, Kathmandu: sunrise reads 06:18, the day's बाण starts 06:17.
  const p = {
    sun: { sunrise: "06:18" },
    muhurta: {
      auspicious_timings: [{ key: "brahma_muhurta", name_ne: "ब्रह्म मुहूर्त", name_en: "Brahma", segments: [seg("04:33", "05:25")] }],
      inauspicious_timings: [
        { key: "baana", name_ne: "बाण", name_en: "Baana", segments: [seg("06:17", "21:18")] },
        { key: "visha_yoga", name_ne: "योग विष", name_en: "Visha Yoga", segments: [seg("06:17", "07:19")] },
      ],
    },
  } satisfies PanchangaDay;
  const picks = buildDayTimePicks(p, "2026-11-06");
  assert.deepEqual(
    picks.ashubh.map((x) => [x.key, x.startDate, x.startTime, x.endDate, x.endTime]),
    [
      ["baana", "2026-11-06", "06:17", "2026-11-06", "21:18"],
      ["visha_yoga", "2026-11-06", "06:17", "2026-11-06", "07:19"],
    ],
  );
  assert.equal(picks.shubh[0]!.startDate, "2026-11-07");
});

test("a window that starts minutes before the next sunrise stays on the next morning (Melbourne, 18 Dec 2026)", () => {
  const melbourne = {
    sun: { sunrise: "05:55" },
    muhurta: {
      inauspicious_timings: [
        {
          key: "visha_tithi",
          name_ne: "तिथि विष",
          name_en: "Tithi Visha",
          segments: [
            { start_local_time: "2026-12-18T05:55:16+11:00", start_local_time_short: "05:55", end_local_time_short: "06:59" },
            { start_local_time: "2026-12-19T05:53:12.9+11:00", start_local_time_short: "05:53", until_full_night: true },
          ],
        },
      ],
    },
  } satisfies PanchangaDay;
  const visha = buildDayTimePicks(melbourne, "2026-12-18").ashubh.map((p) => [p.startDate, p.startTime, p.endDate, p.endTime]);
  assert.deepEqual(visha, [
    ["2026-12-18", "05:55", "2026-12-18", "06:59"],
    ["2026-12-19", "05:53", "2026-12-19", "05:55"],
  ]);
});
