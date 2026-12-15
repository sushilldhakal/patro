/**
 * अयन — the Sun's northward and southward walk, and why मकर सङ्क्रान्ति no
 * longer falls on the solstice.
 *
 * Keyed to the first अयन reel's narration (313.4 s). The tilted axis is shown
 * on the globe through the year; the horizon, the shifting rising points and
 * precession come from the diagrams built for them.
 */

import { above, chase, cues, film, overEarth } from "./film-kit";

const T = (k: string) => `learn.chapters.f_ayana_${k}`;
const { cut, move } = cues("ayana");

/* Orbital positions of the Sun's turning points, from मेष (the scene's year starts at मेष). */
const MAKARA = 270 / 360;
/** The winter solstice today, ~24 days before मकर. */
const SOLSTICE = MAKARA - 24 / 365.25;

export const AYANA_FILM = film(
  "ayana",
  "learn.chapters.part_films_sky",
  {
    rashiBelt: true,
    axis: true,
    sightline: true,
    orbitalPosition: SOLSTICE - 0.01,
    ...chase(250, 30, 0.3, 40),
  },
  [
    cut(1, { typed: T("question") }),
    move({ orbitalPosition: MAKARA + 0.004 }, 1, 2, "linear"),
    cut(2, { typed: T("why") }),
    cut(3, { typed: T("topics") }),
    move({ ...above(270, 40, 1.2), planetOrbit: true }, 3, "20"),

    /* The sky as a sphere; the horizon. */
    cut(4, { typed: T("khagola"), overlay: "circumpolar-sky" }),
    cut(5, { typed: T("horizon") }),
    cut(6, { typed: T("pus6"), overlay: "declination-year" }),
    cut(7, { typed: T("chait6") }),
    cut(8, { typed: T("asar7") }),
    cut(9, { typed: T("ayana_word"), overlay: "" }),
    move({ orbitalPosition: MAKARA + 0.5 }, 9, 10, "linear"),

    /* The tilt that does it. */
    cut(10, { typed: T("tilt"), planetOrbit: false }),
    move({ ...overEarth(200, 70, 0.15) }, 10, "83"),
    cut(11, { typed: T("pole") }),
    move({ ...above(270, 40, 1.0), planetOrbit: true }, 11, "90"),
    move({ orbitalPosition: MAKARA + 1 }, 11, 13, "linear"),
    cut(12, { typed: T("seasons"), overlay: "sun-ray-angle" }),
    cut(13, { typed: T("points"), overlay: "ecliptic-equator-cross" }),
    cut(14, { typed: T("ss_ayana"), overlay: "" }),
    cut(15, { typed: T("ritu"), overlay: "ritu-wheel" }),

    /* Then and now. */
    cut(16, { typed: T("then"), overlay: "" }),
    move({ ...chase(270, 30, 0.3, 40), orbitalPosition: MAKARA + 1.01 }, 16, "131"),
    cut(17, { typed: T("tropics") }),
    cut(18, { typed: T("vedanga") }),
    cut(19, { typed: T("now"), overlay: "two-zero-points" }),
    cut(20, { typed: T("mithuna") }),
    cut(21, { typed: T("precession"), overlay: "equinox-precession" }),

    /* Why: the bulge and the spinning top. */
    cut(22, { typed: T("bulge"), overlay: "" }),
    move({ ...overEarth(120, 120, 0.2) }, 22, "178"),
    cut(23, { typed: T("pull") }),
    cut(24, { typed: T("top"), overlay: "precession-cone" }),
    cut(25, { typed: T("period") }),
    cut(26, { typed: T("pole_star"), overlay: "precession-sky" }),
    cut(27, { typed: T("equinox_moves"), overlay: "ayanamsha-wheel" }),
    cut(28, { typed: T("trepidation") }),

    /* Calendar against seasons. */
    cut(29, { typed: T("patro"), overlay: "" }),
    move({ ...chase(268, 30, 0.3, 40), orbitalPosition: MAKARA + 2 - 0.01 }, 29, "240"),
    move({ orbitalPosition: MAKARA + 2 + 0.004 }, "240", 30),
    cut(30, { typed: T("sidereal_year") }),
    cut(31, { typed: T("tropical_year") }),
    cut(32, { typed: T("twenty_min"), overlay: "year-length-ladder" }),
    cut(33, { typed: T("adds_up") }),
    cut(34, { typed: T("then_now") }),
    cut(35, { typed: T("close"), overlay: "" }),
    move({ ...above(270, 40, 1.2) }, 35, "305"),
    move({ orbitalPosition: MAKARA + 2.4 }, 35, "312", "linear"),
  ],
);
