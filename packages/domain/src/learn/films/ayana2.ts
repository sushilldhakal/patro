/**
 * अयन भाग २ — the orbit itself changing, and the ice ages.
 *
 * Keyed to the second अयन reel's narration (141.1 s). The scene's eccentricity
 * and tilt are both live, so the orbit is stretched to three times today's and
 * the axis rocked between 22.1° and 24.5° while the narration says so.
 */

import { above, chase, cues, film, overEarth } from "./film-kit";

const T = (k: string) => `learn.chapters.f_ayana2_${k}`;
const { cut, move } = cues("ayana2");

/** Perihelion, as the scene's year runs from मेष: ~पुस १९, about 101 days before मेष. */
const PERI = 1 - 101 / 365.25;

export const AYANA2_FILM = film(
  "ayana2",
  "learn.chapters.part_films_sky",
  {
    planetOrbit: true,
    axis: true,
    sightline: true,
    orbitalPosition: PERI - 0.25,
    ...above(0, 40, 1.2),
  },
  [
    cut(1, { typed: T("part2") }),
    move({ orbitalPosition: PERI }, 1, 3, "linear"),
    cut(2, { typed: T("ellipse") }),
    cut(3, { typed: T("apsides"), overlay: "apsides-seasons" }),
    cut(4, { typed: T("tilt_not_distance") }),
    cut(5, { typed: T("planets_pull"), overlay: "" }),
    move({ orbitalPosition: PERI + 0.5 }, 5, 7, "linear"),
    cut(6, { typed: T("peri_shift") }),

    /* Eccentricity breathes. */
    cut(7, { typed: T("ecc") }),
    move({ eccentricity: 0.05 }, 7, "60"),
    move({ eccentricity: 0.002 }, "60", "63.5"),
    move({ eccentricity: 0.0167 }, "63.5", 8),

    /* Tilt rocks. */
    cut(8, { typed: T("obliquity"), planetOrbit: false }),
    move({ ...overEarth(90, 90, 0.1) }, 8, "68"),
    move({ tiltDeg: 24.5 }, "68", "71"),
    move({ tiltDeg: 22.1 }, "71", "74.5"),
    move({ tiltDeg: 23.44 }, "74.5", 9),
    cut(9, { typed: T("ss_24") }),
    cut(10, { typed: T("three_cycles"), planetOrbit: true }),
    move({ ...above(0, 40, 1.2) }, 10, "86"),

    /* Ice. */
    cut(11, { typed: T("snow"), overlay: "sun-ray-angle" }),
    cut(12, { typed: T("lgm") }),
    cut(13, { typed: T("thaw"), overlay: "" }),
    move({ ...chase(260, 40, 0.3, 40) }, 13, "110"),
    move({ orbitalPosition: PERI + 1 }, 13, 15, "linear"),
    cut(14, { typed: T("hundred_k") }),
    cut(15, { typed: T("one_sky") }),
    cut(16, { typed: T("close") }),
    move({ ...above(0, 40, 1.2) }, 16, "140"),
  ],
);
