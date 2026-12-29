/**
 * योग — the Sun and Moon added, not subtracted.
 *
 * Keyed to the योग reel's narration (102.6 s). The belt shown is the नक्षत्र
 * belt, because a योग is the same 13°20′ step; the worked example stops the sky
 * at सूर्य ३००°, चन्द्र ११०° → ५०° → सौभाग्य.
 */

import { DAY, above, carousel, chase, cues, elongP, film, lunation, moonLonAt, overEarth, sunLonAt, within } from "./film-kit";

const T = (k: string) => `learn.chapters.f_yoga_${k}`;
const { cut, move } = cues("yoga");

/* Moon 110° with the Sun at 300°: 170° ahead of it. */
const N_EX = lunation(2, 170, (p) => within(sunLonAt(p), 300, 4));
const P_EX = elongP(N_EX, 170);

export const YOGA_FILM = film(
  "yoga",
  "learn.chapters.part_films_panchanga",
  {
    moon: true,
    moonPhases: true,
    moonTrail: true,
    nakshatraBelt: true,
    orbitalPosition: elongP(1, 40),
    ...overEarth(0, 40, 1.3),
  },
  [
    cut(1, { typed: T("limb") }),
    /* "तिथिमा फरक, योगमा जोड": both lines out to the belt. */
    cut(2, { typed: T("sum"), sightline: true, moonSightline: true }),
    move({ ...carousel(sunLonAt(elongP(1, 40)) + 40) }, 2, "7"),
    cut(3, { typed: T("parts") }),
    move({ ...above(sunLonAt(elongP(1, 40)), 12, 1.3) }, 3, "13"),
    cut(4, { typed: T("formula") }),
    cut(5, { typed: T("wrap") }),

    /* Example: Sun 300°, Moon 110°. */
    cut(6, { typed: T("ex"), orbitalPosition: P_EX }),
    move({ ...overEarth(205, 32, 1.35) }, 6, "29.5"),
    cut(7, { typed: T("ex_sum") }),
    cut(8, { typed: T("ex_name") }),

    /* The 27 names. */
    cut(9, { typed: T("names"), overlay: "table-yoga" }),
    cut(10, { typed: T("ashubha") }),
    cut(11, { typed: T("shubha") }),
    cut(12, { typed: T("tyajya") }),

    /* "जोड दिनमा चौध अंश": a few days run with both lines out. */
    cut(13, { typed: T("speed"), overlay: "", orbitalPosition: P_EX + DAY }),
    move({ ...chase(moonLonAt(P_EX + DAY) + 30, 40, 0.5, 24) }, 13, "67.5"),
    move({ orbitalPosition: P_EX + 4 * DAY }, 13, 15, "linear"),
    cut(14, { typed: T("hours") }),
    cut(15, { typed: T("cycle") }),

    /* A whole month overhead: every yoga comes round. */
    cut(16, { typed: T("month") }),
    move({ ...above(sunLonAt(P_EX), 12, 1.3) }, 16, "83"),
    move({ orbitalPosition: elongP(N_EX + 1, 170) }, 16, 18, "linear"),
    cut(17, { typed: T("not_fixed") }),
    cut(18, { typed: T("close") }),
  ],
);
