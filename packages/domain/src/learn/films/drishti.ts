/**
 * दृष्टि — which houses a graha looks at.
 *
 * Keyed to the दृष्टि reel's narration (217.3 s). The aspect every graha shares,
 * the seventh, is the one the scene can draw for real: a पूर्णिमा with the Sun
 * in मेष and the Moon across the sky in तुला, each looking straight at the
 * other. The special aspects of मङ्गल, गुरु and शनि are typed sign by sign over
 * their globes.
 */

import { above, carousel, chase, cues, elongP, film, lunation, moonLonAt, overEarth, sunLonAt, within } from "./film-kit";

const T = (k: string) => `learn.chapters.f_drishti_${k}`;
const { cut, move, L } = cues("drishti");

const globe = (u: number) => overEarth(u, 150, 0.35);
const sweep = (n: number, span: number, steps: [string, Parameters<typeof cut>[1]][]) =>
  steps.map(([key, state], i) => cut(n, { typed: T(key), ...state }, (i * span) / steps.length));

/* A full moon with the Sun in मेष; then a Moon in कर्कट. */
const N_FULL = lunation(1, 180, (p) => within(sunLonAt(p), 15, 12));
const P_FULL = elongP(N_FULL, 180);
const N_KARKA = lunation(N_FULL + 1, 120, (p) => within(moonLonAt(p), 105, 12));
const P_KARKA = elongP(N_KARKA, 120);
const N_FULL2 = lunation(N_KARKA + 1, 180, (p) => within(sunLonAt(p), 15, 12));
const P_FULL2 = elongP(N_FULL2, 180);

export const DRISHTI_FILM = film(
  "drishti",
  "learn.chapters.part_films_graha",
  {
    rashiBelt: true,
    sightline: true,
    moon: true,
    moonPhases: true,
    moonSightline: true,
    orbitalPosition: P_FULL - 0.02,
    ...above(sunLonAt(P_FULL), 12, 1.25),
  },
  [
    cut(1, { typed: T("define") }),
    move({ orbitalPosition: P_FULL }, 1, 2, "quadInOut"),
    /* The seventh: Sun in मेष, Moon in तुला. */
    cut(2, { typed: T("seventh") }),
    move({ ...carousel(sunLonAt(P_FULL) + 90) }, 2, "16"),
    cut(3, { typed: T("moon_karka"), orbitalPosition: P_KARKA }),
    move({ ...chase(moonLonAt(P_KARKA), 30, 0.3, 30) }, 3, "26"),
    cut(4, { typed: T("by_sign"), orbitalPosition: P_FULL2 }),
    move({ ...carousel(sunLonAt(P_FULL2) + 90) }, 4, "36.5"),
    cut(5, { typed: T("rise_set"), primeMeridian: true }),
    move({ ...overEarth(sunLonAt(P_FULL2) + 90, 80, 0.3) }, 5, "46"),
    move({ orbitalPosition: P_FULL2 + 1 / 12 }, 5, 6, "linear"),
    cut(6, { typed: T("sun_mars"), primeMeridian: false, ...above(sunLonAt(P_FULL2), 12, 1.25) }),
    cut(7, { typed: T("summary") }),

    /* Special aspects. */
    cut(8, { typed: T("special"), moon: false, moonSightline: false, sightline: false, rashiBelt: false, planet: "mars", ...globe(60) }),
    ...sweep(9, L(10) - L(9) - 0.6, [
      ["mars_ex", { planet: "mars" }],
      ["jupiter_ex", { planet: "jupiter" }],
      ["saturn_ex", { planet: "saturn" }],
    ]),
    cut(10, { typed: T("now_saturn"), planet: "saturn" }),
    cut(11, { typed: T("now_jupiter"), planet: "jupiter" }),
    cut(11, { typed: T("dhanu_both") }, 6),
    cut(12, { typed: T("summary2") }),

    /* Partial aspects. */
    cut(13, { typed: T("partial") }),
    cut(14, { typed: T("full_special") }),
    cut(14, { typed: T("rahu") }, 6.5),
    cut(15, { typed: T("mutual"), planet: "jupiter" }),
    cut(16, { typed: T("jaimini"), planet: "earth", rashiBelt: true }),
    move({ ...above(0, 12, 1.25) }, 16, "180"),
    cut(17, { typed: T("close") }),
    move({ orbitalPosition: P_FULL2 + 0.4 }, 16, "216", "linear"),
    cut(18, { typed: T("app") }),
  ],
);
