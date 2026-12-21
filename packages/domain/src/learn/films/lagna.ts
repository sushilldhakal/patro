/**
 * लग्न — the rashi rising in the east.
 *
 * Keyed to the लग्न reel's narration (166.6 s). The Earth turns before the
 * belt; the sidereal and solar arcs show the four minutes a day; the uneven
 * rising times are the tilt of the belt against the equator.
 */

import { above, chase, cues, film, overEarth } from "./film-kit";

const T = (k: string) => `learn.chapters.f_lagna_${k}`;
const { cut, move } = cues("lagna");

/** One day of the scene's toy year. */
const D = 1 / 12;

export const LAGNA_FILM = film(
  "lagna",
  "learn.chapters.part_films_sky",
  {
    rashiBelt: true,
    primeMeridian: true,
    orbitalPosition: 0.02,
    ...chase(40, 40, 0.3, 40),
  },
  [
    cut(1, { typed: T("first_house") }),
    /* "पूर्वी क्षितिजमा राशिहरू उदाउँछन्": the globe turns. */
    cut(2, { typed: T("rising") }),
    move({ ...overEarth(60, 110, 0.4) }, 2, "8"),
    move({ orbitalPosition: 0.02 + 2 * D }, 2, 5, "linear"),
    cut(3, { typed: T("lagna") }),
    cut(4, { typed: T("sunrise"), sightline: true }),
    cut(5, { typed: T("twelve") }),
    move({ orbitalPosition: 0.02 + 3 * D }, 5, 6, "linear"),

    /* Sidereal day. */
    cut(6, { typed: T("sidereal"), siderealArc: true, solarArc: true, degrees: true }),
    move({ ...above(30, 22, 1.3) }, 6, "29"),
    move({ orbitalPosition: 0.02 + 4 * D }, 6, 7, "linear"),

    /* Tilt: unequal rising. */
    cut(7, { typed: T("tilt"), siderealArc: false, solarArc: false, degrees: false, axis: true, overlay: "ecliptic-equator-cross" }),
    cut(8, { typed: T("lanka") }),
    cut(9, { typed: T("ktm_fast"), overlay: "" }),
    move({ ...chase(120, 60, 0.6, 30) }, 9, "54"),
    cut(10, { typed: T("ktm_slow") }),
    cut(11, { typed: T("palabha") }),
    cut(12, { typed: T("shanku"), overlay: "sun-ray-angle" }),
    cut(13, { typed: T("charakhanda") }),
    cut(14, { typed: T("sum") }),
    cut(15, { typed: T("modern"), overlay: "" }),
    move({ orbitalPosition: 0.02 + 6 * D, ...overEarth(140, 110, 0.4) }, 15, 16, "linear"),

    /* Longitude. */
    cut(16, { typed: T("longitude") }),
    cut(17, { typed: T("mechi") }),
    cut(18, { typed: T("two_towns") }),
    move({ orbitalPosition: 0.02 + 7 * D }, 16, 19, "linear"),

    /* Method. */
    cut(19, { typed: T("three_things"), axis: false }),
    cut(20, { typed: T("method") }),
    move({ ...above(140, 14, 1.3) }, 20, "140"),
    move({ orbitalPosition: 0.02 + 8 * D }, 20, 21, "linear"),
    cut(21, { typed: T("house") }),
    cut(22, { typed: T("exact") }),
    move({ orbitalPosition: 0.02 + 10 * D, ...overEarth(200, 110, 0.4) }, 22, "165", "linear"),
  ],
);
