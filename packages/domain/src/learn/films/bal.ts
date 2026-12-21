/**
 * षड्बल — the six strengths, and the पात (राहु–केतु).
 *
 * Keyed to the बल reel's narration (216 s). दिग्बल and कालबल are told on the
 * turning Earth (east, the meridian, day and night), चेष्टाबल on Mars and its
 * loop, नैसर्गिक बल on the globes brightest first, and the पात on the Moon's
 * tilted path.
 */

import { above, chase, cues, elongP, film, lunation, moonLatAt, moonLonAt, overEarth, rahuLonAt } from "./film-kit";

const T = (k: string) => `learn.chapters.f_bal_${k}`;
const { cut, move, L } = cues("bal");

const globe = (u: number) => overEarth(u, 150, 0.35);
const sweep = (n: number, span: number, steps: [string, Parameters<typeof cut>[1]][]) =>
  steps.map(([key, state], i) => cut(n, { typed: T(key), ...state }, (i * span) / steps.length));

/* A new moon on a node, for "ग्रहण योग". */
const N_ECL = lunation(4, 0, (p) => Math.abs(moonLatAt(p)) < 0.4);

export const BAL_FILM = film(
  "bal",
  "learn.chapters.part_films_graha",
  {
    planet: "jupiter",
    orbitalPosition: 0.05,
    ...globe(30),
  },
  [
    cut(1, { typed: T("shadbala") }),
    cut(2, { typed: T("sthana"), overlay: "table-rashi" }),

    /* दिग्बल on the turning Earth. */
    cut(3, { typed: T("dig"), overlay: "", planet: "earth", primeMeridian: true, sightline: true }),
    move({ ...overEarth(50, 90, 0.35) }, 3, "22"),
    move({ orbitalPosition: 0.05 + 1 / 12 }, 3, 5, "linear"),
    cut(4, { typed: T("dig_ex") }),
    cut(5, { typed: T("dig_far") }),
    cut(6, { typed: T("summary") }),

    /* कालबल: day and night. */
    cut(7, { typed: T("kala") }),
    move({ orbitalPosition: 0.05 + 2 / 12 }, 7, 9, "linear"),
    cut(8, { typed: T("kala_ex") }),
    cut(9, { typed: T("paksha"), moon: true, moonPhases: true }),
    move({ orbitalPosition: elongP(4, 300) }, 9, 10, "linear"),

    /* चेष्टाबल: Mars retrograde. */
    cut(10, { typed: T("cheshta"), moon: false, sightline: false, primeMeridian: false, planet: "mars", ...globe(120) }),
    cut(10, { overlay: "retrograde-loop" }, 6),
    cut(11, { typed: T("summary2"), overlay: "" }),

    /* नैसर्गिक बल, brightest first. */
    cut(12, { typed: T("naisargika") }),
    ...sweep(12, L(13) - L(12) - 0.4, [
      ["n_sun", { planet: "earth", sightline: true, ...chase(60, 20, 0.2, 30) }],
      ["n_moon", { sightline: false, moon: true, ...globe(90) }],
      ["n_venus", { moon: false, planet: "venus" }],
      ["n_jupiter", { planet: "jupiter" }],
      ["n_mercury", { planet: "mercury" }],
      ["n_mars", { planet: "mars" }],
      ["n_saturn", { planet: "saturn" }],
    ]),
    cut(13, { typed: T("brightness") }),
    cut(14, { typed: T("drik"), planet: "jupiter" }),
    cut(15, { typed: T("rupa"), overlay: "table-graha" }),
    cut(16, { typed: T("summary3"), overlay: "" }),

    /* पात: the Moon's path crossing the ecliptic. */
    cut(17, { typed: T("pata"), planet: "earth", moon: true, moonPhases: true, moonTrail: true, rashiBelt: true, orbitalPosition: elongP(N_ECL - 1, 300) }),
    move({ ...chase(rahuLonAt(elongP(N_ECL - 1, 300)) + 90, 0, 0.05, 55) }, 17, "164"),
    move({ orbitalPosition: elongP(N_ECL, 0) - 0.002 }, 17, 19, "linear"),
    cut(18, { typed: T("grahan_yoga") }),
    cut(19, { typed: T("eclipse"), sightline: true, moonSightline: true }),
    move({ orbitalPosition: elongP(N_ECL, 0) + 0.0015, ...chase(moonLonAt(elongP(N_ECL, 0)), 8, 0.03, 70) }, 19, "186"),
    cut(20, { typed: T("close") }),
    move({ ...above(0, 10, 1.3) }, 20, "200"),
    move({ orbitalPosition: elongP(N_ECL + 3, 0) }, 20, "215", "linear"),
    cut(21, { typed: T("app") }),
  ],
);
