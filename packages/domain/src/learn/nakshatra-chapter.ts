/**
 * The day tour's seventh chapter — the Moon's twenty-seven नक्षत्र.
 *
 * Keyed to the नक्षत्र reel's narration (`public/learn/audio/day/nakshatra.m4a`,
 * 157.8 s), beat for beat: every `at` below is the second a line of that take
 * starts. The Moon walks Ashvini to Revati while the twenty-seven names are
 * read, and stands at the Chitra and Vishakha full moons on the line about the
 * month names, so the picture says what the voice says.
 */

import { cam, chapterState, kf, type Chapter } from "./chapter-kit";

/** The scene's toy year (as the tours): a 365-day year spins the globe into a flicker. */
const SOLAR_DAYS = 12;
const MOON_LAPS = 365.256363 / 27.321661;
/** One sidereal month, as a fraction of the orbit. */
const SIDEREAL = 1 / MOON_LAPS;
const SYNODIC = 1 / (MOON_LAPS - 1);
/** Where the scene's Moon stands at orbital position 0, degrees from मेष (DaySimScene's `MOON_ANCHOR_FROM_MESHA`). */
const MOON_ANCHOR = 189.25;
const NAK = 360 / 27;

/** Orbital position at which the Moon stands at `deg` from मेष on lap `lap` (lap 0 starts at its first अश्विनी). */
function moonAt(deg: number, lap = 0): number {
  return SIDEREAL * (lap + (deg + 360 - MOON_ANCHOR) / 360);
}

/** Orbital position of the `n`th full moon (Sun–Moon gap 180°), and where the Moon then stands. */
/* 175°, not 180°: a little before the exact opposition, so the tithi readout says पूर्णिमा, not प्रतिपदा. */
const fullMoon = (n: number) => SYNODIC * (n + (360 + 175 - MOON_ANCHOR) / 360);
const fullMoonLon = (n: number) => (175 + 360 * fullMoon(n)) % 360;
/* The first full moon in चित्रा whose next one falls in विशाखा — चैत्र, then वैशाख. */
const CHITRA_N = Array.from({ length: 80 }, (_, n) => n).find(
  (n) => fullMoonLon(n) > 175 && fullMoonLon(n) < 186 && fullMoonLon(n + 1) > 200 && fullMoonLon(n + 1) < 213,
)!;
const FULL_CHITRA = fullMoon(CHITRA_N);
const FULL_VISHAKHA = fullMoon(CHITRA_N + 1);

const MOON_SKY = cam(0, 24, 20, 13);
const TOP = cam(0, 40, 0.1, 11);

const nakshatra: Chapter = {
  id: "nakshatra",
  titleKey: "learn.chapters.nakshatra",
  partKey: "learn.chapters.part_day",
  defaults: chapterState({
    solarDaysPerYear: SOLAR_DAYS,
    eccentricity: 0.0167,
    tiltDeg: 23.439,
    cameraTarget: "planet",
    planetOrbit: false,
    trueSun: true,
    primeMeridian: false,
    solarClock: false,
    meanClock: false,
    moon: true,
    orbitalPosition: moonAt(300),
    ...MOON_SKY,
  }),
  frames: [
    /* "हरेक रात चन्द्र … नयाँ घरमा" — the Moon steps on, leaving its trail. */
    kf({ moonTrail: true }, { at: "1.5s", duration: "1s" }),
    kf({ orbitalPosition: moonAt(340) }, { at: "7.5s", from: "1s", ease: "linear" }),
    /* "यस्ता सत्ताइस घर" */
    kf({ nakshatraBelt: true }, { at: "5s", duration: "1s" }),
    /* "एक फन्को … करिब सत्ताइस दिन" — one full lap of the stars. */
    kf({ orbitalPosition: moonAt(340, 1) }, { at: "17s", from: "8s", ease: "quadInOut" }),
    /* "हरेक रातको एउटा बास" */
    kf({ moonSightline: true }, { at: "13s", duration: "1s" }),
    /* "योगतारा" — then the ones anyone can see. */
    kf({ still: "illustrations/mRgashIrSha.png", stillKey: "learn.chapters.still_mrigashira" }, { at: "17.5s", duration: 1 }),
    kf({ still: "illustrations/taurus.png", stillKey: "learn.chapters.still_rohini" }, { at: "22.2s", duration: 1 }),
    kf({ still: "" }, { at: "27.4s", duration: 1 }),

    /* ── 360° ÷ 27: from above, the Moon parked on अश्विनी's first edge. ── */
    kf({ ...TOP }, { at: "30s", from: "27.5s", ease: "quadInOut" }),
    kf({ orbitalPosition: moonAt(0, 2) }, { at: "31s", from: "27.5s", ease: "quadInOut" }),
    /* "एउटा नक्षत्र तेह्र अंश बीस कला" — one step of the belt. */
    kf({ orbitalPosition: moonAt(NAK, 2) }, { at: "34s", from: "31s", ease: "quadInOut" }),
    /* "चार पद" — a pada at a time across the next one. */
    kf({ orbitalPosition: moonAt(NAK + NAK / 4, 2) }, { at: "35.5s", from: "34.4s", ease: "quadInOut" }),
    kf({ orbitalPosition: moonAt(NAK + NAK / 2, 2) }, { at: "36.6s", from: "35.6s", ease: "quadInOut" }),
    kf({ orbitalPosition: moonAt(NAK + (3 * NAK) / 4, 2) }, { at: "37.7s", from: "36.7s", ease: "quadInOut" }),
    kf({ orbitalPosition: moonAt(2 * NAK, 2) }, { at: "38.8s", from: "37.8s", ease: "quadInOut" }),
    kf({ overlay: "table-nakshatra" }, { at: "39.3s", duration: 1 }),
    kf({ overlay: "" }, { at: "42.5s", duration: 1 }),
    /* "एउटा राशिमा नौ पद" — the राशि ring over the नक्षत्र ring. */
    kf({ rashiBelt: true }, { at: "43s", duration: "1s" }),
    kf({ orbitalPosition: moonAt(0, 3) }, { at: "46.3s", from: "44s", ease: "quadInOut" }),
    /* "अश्विनी, भरणी र कृत्तिकाको पहिलो पद … मेष" */
    kf({ orbitalPosition: moonAt(30, 3) }, { at: "50.4s", from: "46.4s", ease: "linear" }),
    kf({ still: "illustrations/aries.png", stillKey: "learn.chapters.still_mesha" }, { at: "47s", duration: 1 }),
    kf({ still: "" }, { at: "51s", duration: 1 }),

    /* ── The twenty-seven names: the sightline sweeps them as they are read. ── */
    kf({ orbitalPosition: moonAt(0, 4), rashiBelt: false, ...MOON_SKY }, { at: "51.4s", from: "50.5s", ease: "quadInOut" }),
    kf({ orbitalPosition: moonAt(9 * NAK, 4) }, { at: "57.1s", from: "51.5s", ease: "linear" }),
    kf({ orbitalPosition: moonAt(18 * NAK, 4) }, { at: "63.9s", from: "57.6s", ease: "linear" }),
    kf({ orbitalPosition: moonAt(0, 5) }, { at: "71.7s", from: "64.3s", ease: "linear" }),
    /* "उत्तराषाढा र श्रवणबीच अभिजित्" — back to that seam. */
    kf({ orbitalPosition: moonAt(21 * NAK, 4) }, { at: "74.5s", from: "72.2s", ease: "quadInOut" }),
    kf({ still: "illustrations/shravaNa.png", stillKey: "learn.chapters.still_shravana" }, { at: "73s", duration: 1 }),
    kf({ still: "" }, { at: "78s", duration: 1 }),

    /* ── Why they stay put: wide, then close on the turning Earth. ── */
    kf({ moonSightline: false, moonTrail: false, ...cam(0, 30, 34, 8) }, { at: "81s", from: "78.2s", ease: "quadInOut" }),
    kf({ ...cam(6, 24, 16, 40), moon: false, primeMeridian: true }, { at: "93s", from: "91s", ease: "quadInOut" }),
    /* "पृथ्वी घुम्दा पूरै आकाश सँगै घुम्छ" — two turns of the globe under the fixed belt. */
    kf({ orbitalPosition: moonAt(21 * NAK, 4) + 2 / (SOLAR_DAYS + 1) }, { at: "96s", from: "92s", ease: "linear" }),
    /* "वसन्त सम्पात … बहत्तर वर्षमा एक अंश", "निरयन" */
    kf({ overlay: "ayanamsha-wheel" }, { at: "96.6s", duration: 1 }),
    kf({ overlay: "" }, { at: "106.8s", duration: 1 }),

    /* ── How long a नक्षत्र lasts. ── */
    kf(
      { moon: true, moonSightline: true, primeMeridian: false, orbitalPosition: moonAt(3 * NAK, 6), ...MOON_SKY },
      { at: "108s", from: "106.9s", ease: "quadInOut" },
    ),
    /* "दिनमा करिब तेह्र अंश" — exactly one नक्षत्र. */
    kf({ orbitalPosition: moonAt(4 * NAK, 6) }, { at: "113.2s", from: "108.5s", ease: "linear" }),
    kf({ orbitalPosition: moonAt(5 * NAK, 6) }, { at: "118.3s", from: "113.7s", ease: "quadInOut" }),
    /* "सूर्यलाई … साढे तेह्र दिन" — the Moon steps aside; the Sun's line walks one नक्षत्र. */
    kf({ moon: false, moonSightline: false, sightline: true }, { at: "119.3s", duration: 1 }),
    kf({ orbitalPosition: moonAt(5 * NAK, 6) + 1 / 27 }, { at: "122.8s", from: "119.3s", ease: "linear" }),

    /* ── In the पञ्चाङ्ग. ── */
    kf(
      { moon: true, moonSightline: true, sightline: false, moonHud: true, orbitalPosition: moonAt(7 * NAK, 8) },
      { at: "124.3s", from: "123.3s", ease: "quadInOut" },
    ),
    kf({ orbitalPosition: moonAt(8 * NAK, 8) }, { at: "132.5s", from: "127s", ease: "linear" }),
    /* "जन्म नक्षत्र … पदले नामको पहिलो अक्षर" */
    kf({ overlay: "table-nakshatra" }, { at: "133.5s", duration: 1 }),
    kf({ overlay: "" }, { at: "139.2s", duration: 1 }),
    /* "पूर्णिमाको नक्षत्र … चित्राबाट चैत्र, विशाखाबाट वैशाख" */
    /* Two years of travel to reach that full moon: the Moon and its trail are hidden while the orbit runs. */
    kf({ moon: false, moonSightline: false, moonHud: false }, { at: "139.4s", from: "139.3s" }),
    kf({ sightline: true, orbitalPosition: FULL_CHITRA }, { at: "141.5s", from: "139.3s", ease: "quadInOut" }),
    kf({ moon: true, moonSightline: true, moonHud: true }, { at: "141.6s", from: "141.5s" }),
    kf({ orbitalPosition: FULL_VISHAKHA }, { at: "144.5s", from: "142.5s", ease: "quadInOut" }),

    /* "सत्ताइस नक्षत्र, चन्द्रका सत्ताइस बास" — pull back over the whole belt. */
    kf({ sightline: false, moonHud: false, moonTrail: true, ...cam(0, 34, 22, 10) }, { at: "150s", from: "146.6s", ease: "quadInOut" }),
    kf({ orbitalPosition: FULL_VISHAKHA + SIDEREAL }, { at: "157s", from: "146.6s", ease: "linear" }),
    kf({ handsOff: true }, { at: "157.8s", from: "157s" }),
  ],
};

export const NAKSHATRA_CHAPTER: Chapter = nakshatra;
