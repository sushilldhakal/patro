/**
 * युति — grahas together in one sign, ग्रहयुद्ध, परिवर्तन.
 *
 * Keyed to the युति reel's narration (183.7 s). The one meeting the scene can
 * really draw is the Sun–Moon युति, अमावस्या; the rest is the planets' globes
 * and the typed examples.
 */

import { above, carousel, chase, cues, elongP, film, overEarth, sunLonAt } from "./film-kit";

const T = (k: string) => `learn.chapters.f_yuti_${k}`;
const { cut, move } = cues("yuti");

const globe = (u: number) => overEarth(u, 150, 0.35);
const P_NEW = elongP(3, 0);

export const YUTI_FILM = film(
  "yuti",
  "learn.chapters.part_films_graha",
  {
    rashiBelt: true,
    sightline: true,
    moon: true,
    moonPhases: true,
    moonSightline: true,
    orbitalPosition: elongP(2, 330),
    ...carousel(sunLonAt(elongP(2, 330))),
  },
  [
    cut(1, { typed: T("define") }),
    move({ orbitalPosition: elongP(3, 0) - 0.003 }, 1, 2, "linear"),
    /* Lines of sight meeting, whatever the distance. */
    cut(2, { typed: T("line_of_sight") }),
    move({ ...chase(sunLonAt(P_NEW), 50, 0.3, 24) }, 2, "15"),
    cut(3, { typed: T("mars_jupiter"), moon: false, moonSightline: false, sightline: false, rashiBelt: false, planet: "mars", ...globe(60) }),
    cut(3, { planet: "jupiter" }, 6),
    cut(4, { typed: T("closer") }),
    cut(5, { typed: T("summary") }),

    /* Yogas. */
    cut(6, { typed: T("budhaditya"), planet: "mercury" }),
    cut(7, { typed: T("gajakesari"), planet: "jupiter", moon: true }),
    cut(8, { typed: T("asta_amavasya"), planet: "earth", sightline: true, moonSightline: true, rashiBelt: true, orbitalPosition: P_NEW }),
    move({ ...chase(sunLonAt(P_NEW), 40, 0.3, 26) }, 8, "72"),
    cut(9, { typed: T("yuddha"), moon: false, sightline: false, moonSightline: false, rashiBelt: false, planet: "mars", ...globe(100) }),
    cut(10, { typed: T("victor"), planet: "jupiter" }),
    cut(11, { typed: T("summary2"), overlay: "table-graha" }),

    /* परिवर्तन. */
    cut(12, { typed: T("parivartana"), overlay: "", planet: "mars" }),
    cut(12, { planet: "venus" }, 5.5),
    cut(13, { typed: T("swap") }),
    cut(14, { typed: T("four") }),
    cut(15, { typed: T("great"), planet: "saturn" }),
    cut(15, { planet: "jupiter" }, 5),
    cut(16, { typed: T("close"), planet: "earth", planetOrbit: true, rashiBelt: true }),
    move({ ...above(sunLonAt(P_NEW), 40, 1.2) }, 16, "162"),
    move({ orbitalPosition: P_NEW + 0.3 }, 16, "183", "linear"),
    cut(17, { typed: T("app") }),
  ],
);
