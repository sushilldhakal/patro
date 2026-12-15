/**
 * ग्रहण — why eclipses need राहु and केतु.
 *
 * Keyed to the ग्रहण reel's narration (170.3 s). The scene's Moon rides its
 * real 5.14° tilt about nodes that walk backward in 18.6 years; the misses are
 * new and full moons with the Moon well off the ecliptic, the hits are
 * syzygies the search below finds within a degree of a node — so the shadow
 * the scene draws is the one the narration promises.
 */

import { above, chase, cues, elongP, film, lunation, moonLatAt, moonLonAt, overEarth, rahuLonAt } from "./film-kit";

const T = (k: string) => `learn.chapters.f_grahan_${k}`;
const { cut, move } = cues("grahan");

/* A new moon and a full moon far off the ecliptic; then a solar and a lunar eclipse. */
const N_MISS = lunation(0, 0, (p) => Math.abs(moonLatAt(p)) > 4.5);
const N_SOLAR = lunation(N_MISS + 30, 0, (p) => Math.abs(moonLatAt(p)) < 0.3);
const N_LUNAR = lunation(N_SOLAR + 1, 180, (p) => Math.abs(moonLatAt(p)) < 0.3);

export const GRAHAN_FILM = film(
  "grahan",
  "learn.chapters.part_films_sky",
  {
    moon: true,
    moonPhases: true,
    moonTrail: true,
    moonHud: true,
    orbitalPosition: elongP(N_MISS, 300),
    ...overEarth(moonLonAt(elongP(N_MISS, 300)), 40, 1.25),
  },
  [
    cut(1, { typed: T("why") }),
    move({ orbitalPosition: elongP(N_MISS, 358) }, 1, 2, "linear"),
    cut(2, { typed: T("nodes") }),

    /* The ecliptic, and the Moon's tilted path. */
    cut(3, { typed: T("ecliptic"), rashiBelt: true }),
    move({ ...above(moonLonAt(elongP(N_MISS, 358)), 12, 1.25) }, 3, "17"),
    cut(4, { typed: T("tilt"), rashiBelt: false }),
    move({ ...chase(rahuLonAt(elongP(N_MISS, 358)) + 90, 0, 0.05, 55) }, 4, "24"),
    move({ orbitalPosition: elongP(N_MISS + 1, 180) }, 4, 6, "linear"),
    cut(5, { typed: T("rahu_ketu") }),
    cut(6, { typed: T("opposite") }),
    cut(7, { typed: T("shadow_graha") }),
    cut(8, { typed: T("svarbhanu") }),
    /* Nodes walk backward: a few years in seconds. */
    cut(9, { typed: T("regress") }),
    move({ ...above(0, 10, 1.3) }, 9, "57"),
    move({ orbitalPosition: elongP(N_SOLAR - 2, 180) }, 9, 11, "linear"),
    cut(10, { typed: T("ss_revs") }),

    /* Misses. */
    cut(11, { typed: T("miss_new") }),
    move({ ...chase(moonLonAt(elongP(N_SOLAR - 1, 0)), 8, 0.03, 70) }, 11, "73"),
    move({ orbitalPosition: elongP(N_SOLAR - 1, 0) }, 11, "77", "quadInOut"),
    cut(12, { typed: T("miss_full") }),
    move({ orbitalPosition: elongP(N_SOLAR - 1, 180), ...chase(moonLonAt(elongP(N_SOLAR - 1, 180)) + 180, 10, 0.03, 70) }, 12, "83"),

    /* Hits. */
    cut(13, { typed: T("on_node") }),
    move({ orbitalPosition: elongP(N_SOLAR, 0) - 0.002, ...chase(moonLonAt(elongP(N_SOLAR, 0)), 8, 0.03, 70) }, 13, "92", "quadInOut"),
    cut(14, { typed: T("limits") }),
    move({ orbitalPosition: elongP(N_SOLAR, 0) + 0.0015 }, 14, 15, "linear"),
    cut(15, { typed: T("season"), overlay: "eclipse-season-window" }),
    cut(16, { typed: T("solar"), overlay: "solar-eclipse" }),
    cut(17, { typed: T("annular") }),
    cut(18, { typed: T("lunar"), overlay: "", orbitalPosition: elongP(N_LUNAR, 180) - 0.002 }),
    move({ ...chase(moonLonAt(elongP(N_LUNAR, 180)) + 180, 10, 0.03, 70) }, 18, "128"),
    move({ orbitalPosition: elongP(N_LUNAR, 180) + 0.0015 }, 18, 19, "linear"),
    cut(19, { typed: T("red"), overlay: "lunar-eclipse" }),
    cut(20, { typed: T("saros"), overlay: "" }),
    move({ ...above(0, 10, 1.3) }, 20, "146"),
    move({ orbitalPosition: elongP(N_LUNAR + 3, 180) }, 20, 21, "linear"),
    cut(21, { typed: T("next") }),
    cut(22, { typed: T("close") }),
    move({ orbitalPosition: elongP(N_LUNAR + 5, 180) }, 22, "170", "linear"),
  ],
);
