/**
 * वार — why seven days, and why in this order.
 *
 * Keyed to the वार reel's narration (150 s). The seven grahas are shown as the
 * globes the scene can wear, slowest to fastest; the होरा cycle and the
 * seven-pointed star come from the होरा diagram; the closing sum is the
 * अहर्गण to वि.सं. २०८३ वैशाख १ (1,872,679 days, remainder 4 from शुक्रबार →
 * मंगलबार).
 */

import { above, chase, cues, film, overEarth } from "./film-kit";

const T = (k: string) => `learn.chapters.f_vara_${k}`;
const { cut, move, L } = cues("vara");

/** Close on the scene's globe, whichever planet it is wearing. */
const globe = (u: number) => overEarth(u, 150, 0.35);

/** Seven globe swaps across line `n`, one per name in `names`. */
const sweep = (n: number, span: number, steps: [string, Parameters<typeof cut>[1]][]) =>
  steps.map(([key, state], i) => cut(n, { typed: T(key), ...state }, (i * span) / steps.length));

export const VARA_FILM = film(
  "vara",
  "learn.chapters.part_films_panchanga",
  {
    primeMeridian: true,
    orbitalPosition: 0.02,
    ...globe(30),
  },
  [
    cut(1, { typed: T("seven") }),
    move({ orbitalPosition: 0.02 + 3 / 12 }, 1, 2, "linear"),

    /* "सात ग्रह": each globe in turn. */
    ...sweep(2, L(3) - L(2) - 0.6, [
      ["g_sun", { planet: "earth", ...chase(8, 20, 0.2, 30) }],
      ["g_moon", { moon: true, ...globe(60) }],
      ["g_mars", { moon: false, planet: "mars" }],
      ["g_mercury", { planet: "mercury" }],
      ["g_jupiter", { planet: "jupiter" }],
      ["g_venus", { planet: "venus" }],
      ["g_saturn", { planet: "saturn" }],
    ]),
    cut(3, { typed: T("rahu_ketu"), planet: "earth", moon: true, rashiBelt: true }),
    move({ ...above(60, 12, 1.3) }, 3, "18"),

    /* The day names. */
    cut(4, { typed: T("aaita"), moon: false, rashiBelt: false, ...chase(30, 20, 0.2, 30) }),
    cut(4, { typed: T("soma"), moon: true, ...globe(70) }, 3.2),
    ...sweep(5, L(6) - L(5) - 0.4, [
      ["mangala", { moon: false, planet: "mars" }],
      ["budha", { planet: "mercury" }],
      ["bihi", { planet: "jupiter" }],
      ["shukra", { planet: "venus" }],
      ["shani", { planet: "saturn" }],
    ]),

    /* Slowest to fastest. */
    cut(6, { typed: T("order") }),
    ...sweep(7, 7, [
      ["o_saturn", { planet: "saturn" }],
      ["o_jupiter", { planet: "jupiter" }],
      ["o_mars", { planet: "mars" }],
      ["o_sun", { planet: "earth", ...chase(90, 20, 0.2, 30) }],
      ["o_venus", { planet: "venus", ...globe(100) }],
      ["o_mercury", { planet: "mercury" }],
      ["o_moon", { planet: "earth", moon: true }],
    ]),
    cut(7, { typed: T("periods"), moon: false }, 7.5),

    /* होरा: the diagram carries the cycle and the star. */
    cut(8, { typed: T("hora"), overlay: "hora-weekday-cycle" }),
    cut(9, { typed: T("lord") }),
    cut(10, { typed: T("count") }),
    cut(11, { typed: T("monday") }),
    cut(12, { typed: T("sunrise_hora") }),
    cut(13, { typed: T("three") }),
    cut(14, { typed: T("ss") }),
    cut(15, { typed: T("star") }),

    /* "सूर्योदयदेखि सूर्योदयसम्म": back on the turning Earth. */
    cut(16, { typed: T("sunrise"), overlay: "", ...globe(140) }),
    move({ orbitalPosition: 0.02 + 3 / 12 + 2 * (1 / 12) }, 16, 17, "linear"),
    cut(17, { typed: T("kali") }),
    cut(18, { typed: T("ahargana") }),
    cut(18, { typed: T("tuesday") }, 7),
    move({ ...globe(20) }, 18, "135"),
    move({ orbitalPosition: 0.6 }, 18, "149", "linear"),
    cut(19, { typed: T("close") }),
  ],
);
