/**
 * तिथि — the Moon's lead over the Sun, cut into thirty twelve-degree steps.
 *
 * Keyed to the तिथि reel's narration (193.4 s). The phases run a whole month in
 * the opening seconds; the two worked examples stop the sky at the very
 * elongations spoken (११४° → शुक्ल दशमी, ४०° → शुक्ल चतुर्थी) so the readout
 * agrees with the sum; the closing पूर्णिमान्त month ends on a full moon in
 * चित्रा, named चैत्र.
 */

import {
  DAY,
  NAK,
  SIDEREAL,
  above,
  carousel,
  chase,
  cues,
  elongP,
  film,
  lunation,
  moonLonAt,
  near,
  overEarth,
  sunLonAt,
  within,
} from "./film-kit";

const T = (k: string) => `learn.chapters.f_tithi_${k}`;
const { cut, move } = cues("tithi");

/* The lunations the film walks through, always forward. */
const N_EX1 = lunation(4, 114, (p) => within(sunLonAt(p), 30, 15));
const N_EX2 = lunation(N_EX1 + 1, 40, (p) => within(sunLonAt(p), 340, 15));
const N_PAKSHA = N_EX2 + 1;
/* A पूर्णिमान्त month whose closing full moon stands in चित्रा. */
const N_CHAITRA = lunation(N_PAKSHA + 4, 179, (p) => within(moonLonAt(p), 180, 6));

const P_EX1 = elongP(N_EX1, 114);
const P_EX2 = elongP(N_EX2, 40);
const P_LAP = elongP(N_PAKSHA + 1, 178) + 2 * DAY;
const U_LAP = moonLonAt(P_LAP);

export const TITHI_FILM = film(
  "tithi",
  "learn.chapters.part_films_panchanga",
  {
    moon: true,
    moonPhases: true,
    moonTrail: true,
    moonHud: true,
    rashiBelt: true,
    orbitalPosition: elongP(0, 6),
    ...overEarth(0, 40, 1.3),
  },
  [
    /* "आकार हरेक रात बदलिन्छ": a whole month of phases from above the Earth. */
    move({ orbitalPosition: elongP(1, 6) }, 1, "8.9", "linear"),
    cut(2, { typed: T("title") }),

    /* "दुवै पूर्वतिर सर्छन्": down behind the Earth, both lines out to the belt; a few slow days. */
    cut(3, { typed: T("east"), sightline: true, moonSightline: true }),
    move({ ...chase(sunLonAt(elongP(1, 6)) + 40, 40, 0.5, 26) }, 3, "11"),
    move({ orbitalPosition: elongP(1, 6) + 4 * DAY }, 3, 6, "linear"),
    cut(4, { typed: T("speeds") }),
    cut(5, { typed: T("gain") }),
    cut(6, { typed: T("formula") }),

    /* "तीस तिथि": overhead, a whole month in eight seconds, the readout naming each step. */
    cut(7, { typed: T("thirty") }),
    move({ ...above(sunLonAt(elongP(2, 6)), 12, 1.3) }, 7, "29.5"),
    move({ orbitalPosition: elongP(3, 0) }, 7, 8, "linear"),

    /* Example one: चन्द्र १४४°, सूर्य ३०°. */
    cut(8, { typed: T("ex1"), orbitalPosition: P_EX1 }),
    move({ ...chase(moonLonAt(P_EX1) - 60, 60, 0.6, 24) }, 8, "37.5"),
    cut(9, { typed: T("ex1_sum") }),
    cut(10, { typed: T("ex1_name") }),

    /* Example two: चन्द्र २०°, सूर्य ३४०° — round the seam. */
    cut(11, { typed: T("neg") }),
    move({ orbitalPosition: P_EX2 }, 11, "53.5"),
    move({ ...chase(near(sunLonAt(P_EX2) + 20, moonLonAt(P_EX1) - 60), 60, 0.6, 24) }, 11, "53.5"),
    cut(12, { typed: T("ex2") }),
    cut(13, { typed: T("ex2_fix") }),
    cut(13, { typed: T("ex2_name") }, 5),

    /* The two पक्ष: half a turn each, from overhead. */
    cut(14, { typed: T("shukla"), orbitalPosition: elongP(N_PAKSHA, 2) }),
    move({ ...above(sunLonAt(elongP(N_PAKSHA, 2)), 12, 1.35) }, 14, "74.5"),
    move({ orbitalPosition: elongP(N_PAKSHA, 179) }, "74", 15, "linear"),
    cut(15, { typed: T("krishna") }),
    move({ orbitalPosition: elongP(N_PAKSHA, 358) }, 15, 16, "linear"),

    /* "औंसीमा एउटै, पूर्णिमामा विपरीत": stop on each. */
    cut(16, { typed: T("conj"), orbitalPosition: elongP(N_PAKSHA + 1, 2) }),
    cut(16, { orbitalPosition: elongP(N_PAKSHA + 1, 178) }, 3),
    cut(17, { typed: T("speed") }),
    cut(18, { typed: T("hours") }),

    /* "सूर्योदयको तिथि". */
    cut(19, { typed: T("sunrise"), overlay: "sunrise-samples-tithi" }),

    /* "सत्ताइस दशमलव तीन दिन": one lap against the stars, then the extra two days to catch the Sun. */
    cut(20, { typed: T("sidereal"), overlay: "", nakshatraBelt: true, rashiBelt: false, orbitalPosition: P_LAP }),
    move({ ...carousel(U_LAP) }, 20, "106.5"),
    move({ orbitalPosition: P_LAP + SIDEREAL }, "106", 21, "linear"),
    cut(21, { typed: T("sun_moved") }),
    cut(22, { typed: T("catch_up") }),
    move({ orbitalPosition: elongP(N_PAKSHA + 2, 178) + 2 * DAY }, 22, 23, "quadInOut"),
    cut(23, { typed: T("synodic") }),
    cut(24, { typed: T("month") }),

    /* "गति घटबढ": the whole orbit, Earth running round the Sun. */
    cut(25, { typed: T("ellipse"), planetOrbit: true, nakshatraBelt: false, moonSightline: false, sightline: false }),
    move({ ...above(U_LAP + 60, 40, 1.2) }, 25, "134"),
    move({ orbitalPosition: elongP(N_PAKSHA + 3, 178) }, 25, 27, "linear"),
    cut(26, { typed: T("range") }),
    cut(27, { typed: T("adhik"), overlay: "adhik-maas" }),

    /* "अमान्त · पूर्णिमान्त": a पूर्णिमान्त month, full moon to full moon, closing in चित्रा. */
    cut(28, { typed: T("systems"), overlay: "", planetOrbit: false, orbitalPosition: elongP(N_CHAITRA - 1, 181) }),
    move({ ...overEarth(moonLonAt(elongP(N_CHAITRA - 1, 181)), 40, 1.3) }, 28, "156"),
    cut(30, { typed: T("purnimanta") }),
    move({ orbitalPosition: elongP(N_CHAITRA, 179) }, 30, 32, "linear"),
    cut(31, { typed: T("run") }),
    cut(32, { typed: T("chaitra"), nakshatraBelt: true, nakshatraStars: true, moonSightline: true }),
    move({ ...carousel(moonLonAt(elongP(N_CHAITRA, 179)) + NAK) }, 32, "174"),

    /* Close: the month runs on overhead. */
    cut(33, { typed: T("close") }),
    move({ ...above(moonLonAt(elongP(N_CHAITRA, 179)), 12, 1.3) }, 33, "183"),
    move({ orbitalPosition: elongP(N_CHAITRA + 1, 179) }, 33, "193", "linear"),
    cut(34, { typed: T("next") }),
  ],
);
