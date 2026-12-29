/**
 * राशि र ग्रहको बल — exaltation, own signs, मूलत्रिकोण and friendship.
 *
 * Keyed to the राशि reel's narration (211.7 s). The scene carries only the Sun
 * among the grahas, so the Sun is walked to मेष 10° and तुला 10° for its
 * परमोच्च and परम नीच, and each other graha appears as the globe the scene can
 * wear while its exaltation is typed; the tables carry the rest.
 */

import { above, carousel, chase, cues, film, overEarth } from "./film-kit";

const T = (k: string) => `learn.chapters.f_rashi_${k}`;
const { cut, move, L } = cues("rashi");

const globe = (u: number) => overEarth(u, 150, 0.35);
const sweep = (n: number, span: number, steps: [string, Parameters<typeof cut>[1]][]) =>
  steps.map(([key, state], i) => cut(n, { typed: T(key), ...state }, (i * span) / steps.length));

export const RASHI_FILM = film(
  "rashi",
  "learn.chapters.part_films_sky",
  {
    rashiBelt: true,
    sightline: true,
    orbitalPosition: -0.04,
    ...above(0, 12, 1.25),
  },
  [
    cut(1, { typed: T("uccha_nicha") }),
    move({ ...carousel(10) }, 1, "6"),
    /* The Sun to मेष 10°, then round to तुला 10°. */
    cut(2, { typed: T("sun_uccha") }),
    move({ orbitalPosition: 10 / 360, ...chase(10, 25, 0.3, 30) }, 2, "18"),
    cut(2, { typed: T("sun_nicha") }, 6.5),
    move({ orbitalPosition: 190 / 360, ...chase(190, 25, 0.3, 30) }, "19", 3),

    /* The others' exaltations. */
    ...sweep(3, L(4) - L(3) - 1, [
      ["u_moon", { sightline: false, moon: true, ...globe(200) }],
      ["u_mars", { moon: false, planet: "mars" }],
      ["u_mercury", { planet: "mercury" }],
      ["u_jupiter", { planet: "jupiter" }],
      ["u_venus", { planet: "venus" }],
      ["u_saturn", { planet: "saturn" }],
    ]),
    cut(4, { typed: T("ex_jupiter"), planet: "jupiter" }),
    cut(4, { typed: T("ex_saturn"), planet: "saturn" }, 6),
    cut(5, { typed: T("opposite"), planet: "earth", overlay: "table-rashi" }),

    /* Own signs. */
    cut(6, { typed: T("own") }),
    cut(7, { typed: T("own_pairs") }),
    cut(8, { typed: T("own_order"), overlay: "", ...above(120, 12, 1.25) }),
    cut(9, { typed: T("moolatrikona"), overlay: "table-graha" }),
    cut(10, { typed: T("table") }),

    /* Friendship. */
    cut(11, { typed: T("friends_rule") }),
    cut(12, { typed: T("sun_friends") }),
    cut(13, { typed: T("kshetri") }),
    cut(14, { typed: T("tatkalika") }),
    cut(15, { typed: T("ladder") }),
    cut(16, { typed: T("summary"), overlay: "" }),
    move({ orbitalPosition: 0.6, ...carousel(200) }, 16, 17, "linear"),
    cut(17, { typed: T("app") }),
    move({ ...above(220, 12, 1.25) }, 17, "211"),
  ],
);
