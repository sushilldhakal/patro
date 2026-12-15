/**
 * ग्रहको गति — मार्गी, वक्री, the eight speeds, अतिचार, अस्त and उदय.
 *
 * Keyed to the गति reel's narration (194.4 s). The scene draws no other
 * planet's orbit beside the Earth's, so the retrograde loop and the two
 * corrections come from their diagrams; the scene carries the planets as globes
 * and the Earth running round the Sun for "the faster Earth overtakes".
 */

import { above, chase, cues, film, overEarth } from "./film-kit";

const T = (k: string) => `learn.chapters.f_gati_${k}`;
const { cut, move } = cues("gati");

const globe = (u: number) => overEarth(u, 150, 0.35);

export const GATI_FILM = film(
  "gati",
  "learn.chapters.part_films_graha",
  {
    planet: "mars",
    orbitalPosition: 0.1,
    ...globe(40),
  },
  [
    cut(1, { typed: T("not_steady") }),
    cut(2, { typed: T("margi_vakri"), planet: "earth", rashiBelt: true, sightline: true }),
    move({ ...chase(30, 25, 0.3, 30) }, 2, "13"),
    move({ orbitalPosition: 0.15 }, 2, 3, "linear"),

    /* Mars, 2083: the loop. */
    cut(3, { typed: T("mars_stop"), planet: "mars", rashiBelt: false, sightline: false, ...globe(120) }),
    cut(4, { typed: T("opposition"), overlay: "retrograde-loop" }),
    cut(5, { typed: T("mars_direct") }),
    cut(6, { typed: T("overtake"), overlay: "", planet: "earth", planetOrbit: true, rashiBelt: true, sightline: true }),
    move({ ...above(90, 40, 1.2) }, 6, "50"),
    move({ orbitalPosition: 0.45 }, 6, 7, "linear"),
    cut(7, { typed: T("inner"), planet: "venus", planetOrbit: false, rashiBelt: false, sightline: false, ...globe(160) }),
    cut(7, { typed: T("never_always"), planet: "earth", moon: true }, 6),
    cut(8, { typed: T("summary"), moon: false, planet: "mars" }),

    /* Speeds. */
    cut(9, { typed: T("shighra_manda"), overlay: "manda-shighra" }),
    cut(10, { typed: T("eight"), overlay: "" }),
    cut(10, { typed: T("eight_names") }, 1.5),
    cut(11, { typed: T("atichara"), planet: "jupiter", ...globe(200) }),
    cut(11, { typed: T("atichara_ex") }, 5),
    cut(12, { typed: T("summary2") }),

    /* अस्त and उदय: a planet lost in the Sun's glare. */
    cut(13, { typed: T("asta"), planet: "earth", rashiBelt: true, sightline: true, orbitalPosition: 0.5 }),
    move({ ...chase(185, 15, 0.25, 30) }, 13, "131"),
    cut(14, { typed: T("limits"), overlay: "table-graha" }),
    cut(15, { typed: T("venus_ex"), overlay: "", planet: "venus", rashiBelt: false, sightline: false, ...globe(220) }),
    cut(16, { typed: T("muhurta"), planet: "jupiter" }),
    cut(17, { typed: T("app"), planet: "earth", planetOrbit: true, rashiBelt: true }),
    move({ ...above(200, 40, 1.2) }, 17, "185"),
    move({ orbitalPosition: 0.8 }, 17, "194", "linear"),
  ],
);
