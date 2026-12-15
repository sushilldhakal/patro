/**
 * The day tour's seventh chapter — the Moon's twenty-seven नक्षत्र.
 *
 * Keyed to the नक्षत्र reel's narration (`public/learn/audio/day/nakshatra.m4a`,
 * 157.8 s): every `at` is the second a line of that take starts. It is shot as
 * a film rather than a diagram — a camera riding just behind the Earth so the
 * Moon is always seen against the नक्षत्र it stands in, crane-ups to the whole
 * belt, and the sums typed on screen as they are spoken. The 27 names are typed
 * one by one as the Moon reaches each.
 */

import { trueAnomaly, MESHA_FROM_PERIHELION } from "../astronomy/sky3d/day-mechanics";
import { chapterState, kf, zoomToDistance, type Chapter, type ChapterSimState } from "./chapter-kit";

/** The scene's toy year (as the tours): a 365-day year spins the globe into a flicker. */
const SOLAR_DAYS = 12;
const E = 0.0167;
const MOON_LAPS = 365.256363 / 27.321661;
/** One sidereal month, as a fraction of the orbit. */
const SIDEREAL = 1 / MOON_LAPS;
const SYNODIC = 1 / (MOON_LAPS - 1);
/** Where the scene's Moon stands at orbital position 0, degrees from मेष (DaySimScene's `MOON_ANCHOR_FROM_MESHA`). */
const MOON_ANCHOR = 189.25;
const NAK = 360 / 27;
const PADA = NAK / 4;
/** The scene angle of मेष 0° — DaySimScene's `beltZeroDeg` at this eccentricity. */
const BELT_ZERO = ((trueAnomaly(MESHA_FROM_PERIHELION, E) * 180) / Math.PI + 180) % 360;

/**
 * Orbital position at which the Moon stands at `u` degrees from मेष, counted
 * on from lap 0 without wrapping (`u = 400` is 40° on the second lap), so a
 * walk forward is always a rising number.
 */
function moonU(u: number): number {
  return (SIDEREAL * (u + 360 - MOON_ANCHOR)) / 360;
}

/**
 * The camera just behind the Earth, looking out past it along longitude `u` —
 * the Moon, and the belt beyond it, in the middle of the frame. `off` swings it
 * round the Earth so the line of sight is seen a little from the side.
 */
function chase(u: number, off = 6, pitch = 0.2, zoom = 60): Partial<ChapterSimState> {
  return {
    cameraTarget: "planet",
    cameraYaw: ((BELT_ZERO + u - 90 + off) * Math.PI) / 180,
    cameraPitch: pitch,
    cameraDistance: zoomToDistance(zoom),
  };
}

/**
 * Over the Earth, the belt tipped toward the camera and turned so longitude `u`
 * sits on the near side, off to the left of centre — a carousel of the 27.
 * Left, not dead front: the front of the ring falls under the caption.
 * Centred on the Earth because the scene draws the Moon's line only then.
 */
function carousel(u: number, zoom = 15, pitch = 0.8): Partial<ChapterSimState> {
  return chase(u, 130, pitch, zoom);
}

const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Low behind the Earth, aimed so the sky at longitude `lon` (latitude `lat`)
 * stands just above the globe.
 *
 * The belt hangs on the ecliptic, tilted 23.4° to the equator the camera's
 * pitch is measured from: रोहिणी rides high, ज्येष्ठा low. So the camera drops
 * by that point's declination (sidereal + ~24° ayanamsha → tropical) and then
 * a little more, which lifts the stars clear of the Earth.
 */
function starView(lon: number, lat = 0, off = 12, zoom = 85): Partial<ChapterSimState> {
  const e = rad(23.44);
  const l = rad(lon + 24);
  const b = rad(lat);
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  return chase(lon, off, -dec - 0.1, zoom);
}

/** `u` moved by whole turns to sit within half a turn of `ref`: the same direction, reached the short way round. */
function near(u: number, ref: number): number {
  return u + 360 * Math.round((ref - u) / 360);
}

/** High over the Sun, the whole belt in frame, turned to keep `u` at the top. */
function above(u: number, zoom = 12, pitch = 1.45): Partial<ChapterSimState> {
  return { ...chase(u, 0, pitch, zoom), cameraTarget: "sun" };
}

/** Orbital position of the `n`th full moon, a little before exact opposition so the readout says पूर्णिमा. */
const fullMoon = (n: number) => SYNODIC * (n + (360 + 175 - MOON_ANCHOR) / 360);
const fullMoonLon = (n: number) => (175 + 360 * fullMoon(n)) % 360;
/* The first full moon in चित्रा whose next one falls in विशाखा — चैत्र, then वैशाख. */
const CHITRA_N = Array.from({ length: 80 }, (_, n) => n).find(
  (n) => fullMoonLon(n) > 175 && fullMoonLon(n) < 186 && fullMoonLon(n + 1) > 200 && fullMoonLon(n + 1) < 213,
)!;

const T = (k: string) => `learn.chapters.nak_t_${k}`;

/** The three spoken runs of names: when each starts and ends, nine names apiece. */
const NAME_RUNS: [number, number][] = [
  [51.5, 57.1],
  [57.6, 63.9],
  [64.3, 71.7],
];
/** The lap the names are walked on, unwrapped. Its camera calls take a turn off, so the shot before swings the short way round. */
const NAMES_U = 4 * 360;

const nameFrames = NAME_RUNS.flatMap(([from, to], run) => {
  const step = (to - from) / 9;
  const end = NAMES_U + (run + 1) * 9 * NAK;
  return [
    kf({ orbitalPosition: moonU(end), ...carousel(end - 360) }, { at: `${to}s`, from: `${from}s`, ease: "linear" }),
    ...Array.from({ length: 9 }, (_, i) => {
      const t = from + i * step;
      return kf({ typed: `learn.chapters.nak_n${run * 9 + i + 1}` }, { at: `${(t + 0.05).toFixed(2)}s`, from: `${t.toFixed(2)}s` });
    }),
  ];
});

/* Positions the film walks through, unwrapped degrees from मेष. */
const U_OPEN = 330;
const U_LAP = U_OPEN + 42;
const U_ASHVINI = 3 * 360;
const U_MESHA = 4 * 360;
const U_ABHIJIT = NAMES_U + 21 * NAK - 4;
const U_DAY = 8 * 360 + 3 * NAK;
/* रेवती, so the next beat steps straight on into अश्विनी's four पद. */
const U_TODAY = 9 * 360 - NAK;
const U_BIRTH = 9 * 360;
const P_SPIN = moonU(U_ABHIJIT + 360);
const P_SUN = moonU(U_DAY + 2 * NAK);
const SUN_LON = (P_SUN * 360) % 360;
/* The sun shot ends looking along SUN_LON + NAK, 30° to the side; the carousel sits 180° round from its u. */
const TODAY_CAM = near(U_TODAY, SUN_LON + 720 + NAK - 30 - 180);
const U_CHITRA = 11 * 360 + fullMoonLon(CHITRA_N);
const U_VISHAKHA = 11 * 360 + fullMoonLon(CHITRA_N + 1);

const nakshatra: Chapter = {
  id: "nakshatra",
  titleKey: "learn.chapters.nakshatra",
  partKey: "learn.chapters.part_day",
  defaults: chapterState({
    solarDaysPerYear: SOLAR_DAYS,
    eccentricity: E,
    tiltDeg: 23.439,
    planetOrbit: false,
    trueSun: true,
    primeMeridian: false,
    solarClock: false,
    meanClock: false,
    moon: true,
    moonPhases: true,
    moonTrail: true,
    moonSightline: true,
    nakshatraBelt: true,
    nakshatraStars: true,
    orbitalPosition: moonU(U_OPEN),
    ...chase(U_OPEN),
  }),
  frames: [
    /* ── "हरेक रात चन्द्र … नयाँ घरमा": riding behind the Earth, the Moon steps from house to house. ── */
    kf({ orbitalPosition: moonU(U_LAP), ...chase(U_LAP) }, { at: "7.6s", from: "0.3s", ease: "linear" }),
    kf({ typed: T("title") }, { at: "4.7s", from: "4.6s" }),

    /* ── "एक फन्को … सत्ताइस दिन": crane up over the Earth for one whole lap. ── */
    kf({ typed: T("month") }, { at: "8s", from: "7.9s" }),
    kf({ ...chase(U_LAP + 120, 0, 1.2, 30) }, { at: "11s", from: "7.9s", ease: "quadInOut" }),
    kf({ orbitalPosition: moonU(U_LAP + 360) }, { at: "17s", from: "8s", ease: "linear" }),
    kf({ ...chase(U_LAP + 330, 0, 1.25, 30) }, { at: "16.5s", from: "11s", ease: "linear" }),
    kf({ typed: T("bas") }, { at: "12.4s", from: "12.3s" }),

    /* ── "योगतारा": the Moon steps aside and every star group lights; the camera drifts low along the real stars. ── */
    kf({ typed: T("yoga"), moon: false, moonTrail: false, moonSightline: false, trueSun: false }, { at: "17.2s", from: "17.1s" }),
    kf({ ...starView(U_LAP + 365, 5, 12, 90) }, { at: "19.5s", from: "16.6s", ease: "quadInOut" }),
    kf({ ...starView(U_LAP + 400, 5, 14, 90) }, { at: "22s", from: "19.5s", ease: "linear" }),

    /* ── "रोहिणी, चित्रा र ज्येष्ठा": one bright star after another, each figure lit as the camera finds it. ── */
    kf({ typed: T("three") }, { at: "22.2s", from: "22.1s" }),
    ...([
      [3, 46, -5.5, 22.1],
      [13, 180, -2, 23.9],
      [17, 226, -4.6, 25.6],
    ] as const).flatMap(([group, lon, lat, t]) => [
      kf({ starGroup: group }, { at: `${t + 0.05}s`, from: `${t}s` }),
      kf({ ...starView(near(lon, U_LAP + 400), lat) }, { at: `${t + 1.1}s`, from: `${t}s`, ease: "quadInOut" }),
    ]),
    kf({ starGroup: -1, moon: true, moonTrail: true, moonSightline: true, trueSun: true }, { at: "27.5s", from: "27.4s" }),

    /* ── "तीन सय साठी अंश": straight overhead, the Moon sweeps the whole circle round to अश्विनी. ── */
    kf({ typed: T("360") }, { at: "27.6s", from: "27.5s" }),
    kf({ ...above(U_ASHVINI, 15) }, { at: "29.5s", from: "27.5s", ease: "quadInOut" }),
    kf({ orbitalPosition: moonU(U_ASHVINI) }, { at: "30s", from: "27.6s", ease: "quadInOut" }),

    /* ── "तेह्र अंश बीस कला", "चार पद": down onto अश्विनी, one नक्षत्र, then a पद at a time. ── */
    kf({ typed: T("div") }, { at: "30.1s", from: "30s" }),
    kf({ ...chase(U_ASHVINI, 6, 0.3, 48) }, { at: "32s", from: "30s", ease: "quadInOut" }),
    kf({ orbitalPosition: moonU(U_ASHVINI + NAK), ...chase(U_ASHVINI + NAK, 6, 0.3, 48) }, { at: "33.8s", from: "32s", ease: "quadInOut" }),
    kf({ typed: T("pada") }, { at: "34.5s", from: "34.4s" }),
    ...[1, 2, 3, 4].map((k) =>
      kf(
        { orbitalPosition: moonU(U_ASHVINI + NAK + k * PADA), ...chase(U_ASHVINI + NAK + k * PADA, 6, 0.3, 48) },
        { at: `${(34.4 + k * 1.1).toFixed(1)}s`, from: `${(33.6 + k * 1.1).toFixed(1)}s`, ease: "quadInOut" },
      ),
    ),

    /* ── "एक सय आठ पद", "नौ पद … सवा दुई नक्षत्र": overhead again, the राशि ring laid over the नक्षत्र ring. ── */
    kf({ typed: T("108") }, { at: "39.4s", from: "39.3s" }),
    kf({ ...above(U_ASHVINI + 2 * NAK, 15) }, { at: "41.5s", from: "39.3s", ease: "quadInOut" }),
    kf({ typed: T("rashi") }, { at: "42.7s", from: "42.6s" }),
    kf({ rashiBelt: true }, { at: "43.6s", from: "42.6s" }),
    kf({ orbitalPosition: moonU(U_MESHA) }, { at: "46.2s", from: "43s", ease: "quadInOut" }),
    kf({ ...carousel(U_MESHA + 4 - 360) }, { at: "46.2s", from: "43s", ease: "quadInOut" }),
    /* "अश्विनी, भरणी र कृत्तिकाको पहिलो पद … मेष" */
    kf({ typed: T("mesha") }, { at: "46.4s", from: "46.3s" }),
    /* The Moon waits on अश्विनी's edge; the camera pans across मेष's nine पद instead. */
    kf({ ...carousel(U_MESHA + 26 - 360) }, { at: "50.4s", from: "46.4s", ease: "linear" }),
    kf({ still: "illustrations/aries.png", stillKey: "learn.chapters.still_mesha" }, { at: "46.6s", from: "46.5s" }),
    kf({ still: "" }, { at: "50.6s", from: "50.5s" }),

    /* ── The twenty-seven names: the chase rides the Moon all the way round, each name typed as it arrives. ── */
    kf({ rashiBelt: false }, { at: "50.6s", from: "50.5s" }),
    kf({ orbitalPosition: moonU(NAMES_U), ...carousel(NAMES_U - 360) }, { at: "51.5s", from: "50.5s", ease: "quadInOut" }),
    ...nameFrames,

    /* ── "अभिजित्": back to the seam between उत्तराषाढा and श्रवण. ── */
    kf({ typed: T("abhijit") }, { at: "72.3s", from: "72.2s" }),
    /* Forward a lap less 84°, never back: the Moon only ever runs one way. */
    kf({ orbitalPosition: moonU(U_ABHIJIT + 360), ...carousel(U_ABHIJIT - 360) }, { at: "74.6s", from: "72.2s", ease: "quadInOut" }),

    /* ── "किन स्थिर?": far out over the whole system, the view slowly wheeling. ── */
    kf({ typed: T("why"), moonSightline: false, moonPhases: false, planetOrbit: true }, { at: "78.3s", from: "78.2s" }),
    kf({ ...above(U_ABHIJIT + 40, 13, 0.9) }, { at: "81.2s", from: "78.2s", ease: "quadInOut" }),
    kf({ ...above(U_ABHIJIT + 120, 13, 0.95) }, { at: "91.5s", from: "81.2s", ease: "sineInOut" }),
    kf({ typed: T("far") }, { at: "81.7s", from: "81.6s" }),
    kf({ typed: T("shape") }, { at: "87.3s", from: "87.2s" }),

    /* "पृथ्वी घुम्दा पूरै आकाश सँगै घुम्छ" — close on the turning globe, the belt holding still behind it. */
    kf(
      { typed: T("turn"), moon: false, moonTrail: false, planetOrbit: false, axis: true, primeMeridian: true },
      { at: "92.1s", from: "92s" },
    ),
    kf({ ...chase(U_ABHIJIT, 35, 0.22, 95) }, { at: "93.5s", from: "91.5s", ease: "quadInOut" }),
    kf({ orbitalPosition: P_SPIN + 2 / (SOLAR_DAYS + 1) }, { at: "96.3s", from: "92s", ease: "linear" }),

    /* "वसन्त सम्पात … बहत्तर वर्षमा एक अंश", "निरयन" */
    kf({ typed: T("equinox"), overlay: "equinox-precession" }, { at: "96.5s", from: "96.4s" }),
    /* "निरयन": the panel goes, and the belt is seen again — still where it was. */
    kf({ typed: T("nirayana"), overlay: "", axis: false, primeMeridian: false }, { at: "101.3s", from: "101.2s" }),
    kf({ ...carousel(U_DAY - 40) }, { at: "103.5s", from: "101.2s", ease: "quadInOut" }),

    /* ── "दिनमा करिब तेह्र अंश": one नक्षत्र in a day; then a slower one, then a quicker. ── */
    kf(
      { moonPhases: true, typed: T("day") },
      { at: "107.5s", from: "107.4s" },
    ),
    kf({ moon: true, moonTrail: true, moonSightline: true }, { at: "108.5s", from: "108.4s" }),
    kf({ orbitalPosition: moonU(U_DAY), ...chase(U_DAY) }, { at: "108.4s", from: "107.4s", ease: "quadInOut" }),
    kf({ orbitalPosition: moonU(U_DAY + NAK), ...chase(U_DAY + NAK) }, { at: "113.4s", from: "108.4s", ease: "linear" }),
    kf({ typed: T("hours") }, { at: "113.8s", from: "113.7s" }),
    kf({ orbitalPosition: moonU(U_DAY + 2 * NAK), ...chase(U_DAY + 2 * NAK) }, { at: "118.4s", from: "113.7s", ease: "quadInOut" }),

    /* ── "सूर्यलाई … साढे तेह्र दिन": the Moon steps aside; the camera turns to the Sun's line. ── */
    kf({ moon: false, moonTrail: false, moonSightline: false, sightline: true, typed: T("sun") }, { at: "118.9s", from: "118.8s" }),
    kf({ ...chase(SUN_LON + 720, -30, 0.5, 30) }, { at: "120s", from: "118.8s", ease: "quadInOut" }),
    kf({ orbitalPosition: P_SUN + 1 / 27, ...chase(SUN_LON + 720 + NAK, -30, 0.5, 30) }, { at: "122.8s", from: "120s", ease: "linear" }),

    /* ── "पञ्चाङ्गमा लेखिने नक्षत्र चन्द्रको": the Moon's नक्षत्र, with its tithi. ── */
    kf(
      { sightline: false, typed: T("panchanga") },
      { at: "123.9s", from: "123.8s" },
    ),
    kf({ moon: true, moonTrail: true, moonSightline: true, moonHud: true }, { at: "125.1s", from: "125s" }),
    kf({ orbitalPosition: moonU(U_TODAY), ...carousel(TODAY_CAM) }, { at: "125s", from: "123.8s", ease: "quadInOut" }),
    kf({ typed: T("today") }, { at: "127.1s", from: "127s" }),
    kf({ orbitalPosition: moonU(U_TODAY + NAK), ...carousel(TODAY_CAM + NAK) }, { at: "132.6s", from: "127s", ease: "linear" }),

    /* "जन्म नक्षत्र … पदले नामको पहिलो अक्षर" — अश्विनी's four पद, four syllables. */
    kf({ typed: T("birth") }, { at: "133.1s", from: "133s" }),
    ...[1, 2, 3, 4].map((k) =>
      kf(
        { orbitalPosition: moonU(U_BIRTH + k * PADA), ...carousel(TODAY_CAM + NAK + k * PADA) },
        { at: `${(134.2 + k * 1.2).toFixed(1)}s`, from: `${(133.4 + k * 1.2).toFixed(1)}s`, ease: "quadInOut" },
      ),
    ),

    /* ── "चित्राबाट चैत्र, विशाखाबाट वैशाख": two full moons, the Sun's line opposite. The Moon is
       hidden while the orbit runs on to them, which is a year and more of travel. ── */
    kf({ moon: false, moonTrail: false, moonSightline: false }, { at: "139.4s", from: "139.3s" }),
    kf({ orbitalPosition: fullMoon(CHITRA_N), ...carousel(U_CHITRA) }, { at: "141.3s", from: "139.3s", ease: "quadInOut" }),
    kf({ moon: true, moonSightline: true, sightline: true, typed: T("chaitra") }, { at: "141.4s", from: "141.3s" }),
    kf({ moon: false, moonSightline: false }, { at: "142.6s", from: "142.5s" }),
    kf({ orbitalPosition: fullMoon(CHITRA_N + 1), ...carousel(U_VISHAKHA) }, { at: "143.4s", from: "142.5s", ease: "quadInOut" }),
    kf({ moon: true, moonSightline: true, typed: T("vaishakh") }, { at: "143.5s", from: "143.4s" }),

    /* ── "सत्ताइस नक्षत्र, चन्द्रका सत्ताइस बास": crane up over the whole belt as the Moon runs a last lap. ── */
    kf({ sightline: false, moonHud: false, moonTrail: true, typed: T("close") }, { at: "146.7s", from: "146.6s" }),
    kf({ ...above(U_VISHAKHA + 90, 15, 1.2) }, { at: "151s", from: "146.6s", ease: "quadInOut" }),
    kf({ orbitalPosition: fullMoon(CHITRA_N + 1) + SIDEREAL }, { at: "157s", from: "146.6s", ease: "linear" }),
    kf({ handsOff: true }, { at: "157.8s", from: "157.7s" }),
  ],
};

export const NAKSHATRA_CHAPTER: Chapter = nakshatra;
