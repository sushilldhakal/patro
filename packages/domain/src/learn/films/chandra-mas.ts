/**
 * चान्द्र मास — the Moon's month, how it is named, and when it is अधिक or क्षय.
 *
 * Keyed to the चान्द्र मास reel's narration (304.8 s). The naming beat stops on
 * three new moons in a row with the Sun in मीन, मेष, वृष (चैत, वैशाख, जेठ); the
 * अधिक beat runs a lunation the scene's own Sun never leaves वृष — no
 * sankranti, an अधिक जेठ — found by the scene's true Sun, so the readout agrees.
 */

import {
  DAY,
  above,
  carousel,
  chase,
  cues,
  elongP,
  film,
  lunation,
  overEarth,
  sankrantisIn,
  sunLonAt,
  sunRashiAt,
  trueSunLonAt,
} from "./film-kit";

const T = (k: string) => `learn.chapters.f_cmas_${k}`;
const { cut, move } = cues("chandra-mas");

/* Three new moons with the Sun in मीन, मेष and वृष. */
const N_NAME = lunation(3, 1, (p, n) => sunRashiAt(p) === 11 && sunRashiAt(elongP(n + 1, 1)) === 0 && sunRashiAt(elongP(n + 2, 1)) === 1);
/* A lunation with no sankranti while the Sun is in वृष: अधिक जेठ, then निज जेठ. */
const N_ADHIK = lunation(N_NAME + 3, 0, (p, n) => sunRashiAt(p) === 1 && sankrantisIn(n) === 0);
const N_LATE = N_ADHIK + 4;

const sunAt = (n: number, e: number) => trueSunLonAt(elongP(n, e));

export const CHANDRA_MAS_FILM = film(
  "chandra-mas",
  "learn.chapters.part_films_month",
  {
    moon: true,
    moonPhases: true,
    moonTrail: true,
    moonHud: true,
    rashiBelt: true,
    sightline: true,
    orbitalPosition: elongP(0, 330),
    ...overEarth(sunLonAt(elongP(0, 330)), 40, 1.3),
  },
  [
    cut(1, { typed: T("intro") }),
    move({ orbitalPosition: elongP(1, 1) }, 1, 2, "linear"),
    /* "औंसीमा सूर्यसँगै": behind the Earth, both in one line. */
    cut(2, { typed: T("amavasya"), moonSightline: true }),
    move({ ...chase(sunAt(1, 1) + 10, 30, 0.35, 30) }, 2, "8.5"),
    move({ orbitalPosition: elongP(2, 1) }, "8", 4, "linear"),
    cut(3, { typed: T("tithi") }),
    move({ ...above(sunAt(1, 120), 12, 1.3) }, 3, "15"),

    /* Lengths. */
    cut(4, { typed: T("lengths"), overlay: "ss-month-bars" }),
    cut(5, { typed: T("year_gap"), overlay: "lunar-solar-gap" }),
    cut(6, { typed: T("eleven") }),
    cut(7, { typed: T("rows"), overlay: "solar-month-lengths" }),
    cut(8, { typed: T("dots") }),
    cut(9, { typed: T("span") }),
    cut(10, { typed: T("two_new") }),

    /* Naming: the Sun's rashi at the new moon. */
    cut(11, { typed: T("name_q"), overlay: "", monthRing: true, moonSightline: true, orbitalPosition: elongP(N_NAME - 1, 340) }),
    move({ ...carousel(sunAt(N_NAME, 1)) }, 11, "72"),
    cut(12, { typed: T("kalatattva") }),
    cut(13, { typed: T("rule") }),
    move({ orbitalPosition: elongP(N_NAME, 1) }, 12, 14, "linear"),
    cut(14, { typed: T("chaitra") }),
    move({ orbitalPosition: elongP(N_NAME + 1, 1), ...carousel(sunAt(N_NAME + 1, 1)) }, 14, "83.8"),
    cut(14, { typed: T("vaishakha") }, 2.2),
    move({ orbitalPosition: elongP(N_NAME + 2, 1), ...carousel(sunAt(N_NAME + 2, 1)) }, "84.4", "86.2"),
    cut(14, { typed: T("jestha") }, 4.4),

    /* अधिक: two new moons with the Sun in वृष. */
    cut(15, { typed: T("two_in_one"), orbitalPosition: elongP(N_ADHIK, 1) }),
    move({ ...carousel(sunAt(N_ADHIK, 1) + 15) }, 15, "90"),
    move({ orbitalPosition: elongP(N_ADHIK + 1, 1) }, "89", 17, "linear"),
    cut(16, { typed: T("no_sankranti") }),
    cut(17, { typed: T("adhik_nija") }),
    cut(18, { typed: T("y2083") }),
    move({ orbitalPosition: elongP(N_ADHIK + 2, 1) }, 18, 19, "linear"),
    cut(19, { typed: T("brahma") }),
    cut(20, { typed: T("brahma_rule") }),
    cut(21, { typed: T("brahma_vaishakha") }),
    cut(22, { typed: T("every"), overlay: "adhik-maas" }),
    cut(23, { typed: T("ss_count") }),
    cut(24, { typed: T("which") }),
    cut(25, { typed: T("summer") }),

    /* The ellipse: the Earth's whole orbit from above. */
    cut(26, { typed: T("ellipse"), overlay: "", planetOrbit: true, moonSightline: false, monthRing: true }),
    move({ ...above(sunAt(N_ADHIK + 2, 1), 40, 1.25) }, 26, "153"),
    move({ orbitalPosition: elongP(N_LATE, 1) }, 26, 30, "linear"),
    cut(27, { typed: T("apsides") }),
    cut(28, { typed: T("fast") }),
    cut(29, { typed: T("winter") }),
    cut(30, { typed: T("kshaya") }),
    cut(31, { typed: T("rare") }),
    cut(32, { typed: T("y2039") }),
    cut(33, { typed: T("y2085") }),

    /* What a panchanga does with a क्षय month. */
    cut(34, { typed: T("handled"), overlay: "paksha-strip", planetOrbit: false }),
    cut(35, { typed: T("halves") }),
    cut(36, { typed: T("dropped") }),

    /* अमान्त · पूर्णिमान्त: a month run full moon to full moon. */
    cut(37, { typed: T("two_ways"), overlay: "", monthRing: false, orbitalPosition: elongP(N_LATE, 178) }),
    move({ ...overEarth(sunAt(N_LATE, 178) + 90, 40, 1.3) }, 37, "221"),
    cut(38, { typed: T("amanta_purnimanta") }),
    move({ orbitalPosition: elongP(N_LATE + 1, 178) }, 38, 41, "linear"),
    cut(39, { typed: T("krishna_next") }),
    cut(40, { typed: T("mangsir") }),
    cut(41, { typed: T("from_amanta") }),
    cut(42, { typed: T("nija_split") }),
    cut(43, { typed: T("nija_krishna") }),
    cut(44, { typed: T("order") }),
    move({ orbitalPosition: elongP(N_LATE + 2, 178) }, 42, 45, "linear"),

    /* Tithis too. */
    cut(45, { typed: T("tithi_too") }),
    cut(46, { typed: T("sunrise"), overlay: "sunrise-samples-tithi" }),
    cut(47, { typed: T("vriddhi"), overlay: "sunrise-vriddhi" }),
    cut(48, { typed: T("kshaya_tithi"), overlay: "sunrise-kshaya" }),

    /* Close. */
    cut(49, { typed: T("close"), overlay: "", monthRing: true }),
    move({ ...above(sunAt(N_LATE + 2, 178), 10, 1.3) }, 49, "298"),
    move({ orbitalPosition: elongP(N_LATE + 4, 178) + 3 * DAY }, 49, "304", "linear"),
  ],
);
