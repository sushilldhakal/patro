/**
 * करण — half a tithi: sixty a month, eleven names.
 *
 * Keyed to the करण reel's narration (103.9 s). The worked example stops the
 * sky at 117° (चन्द्र १४७°, सूर्य ३०°) → the twentieth करण, गर; the four fixed
 * करण are walked one by one round अमावस्या.
 */

import { DAY, above, carousel, chase, cues, elongP, film, lunation, moonLonAt, overEarth, sunLonAt, within } from "./film-kit";

const T = (k: string) => `learn.chapters.f_karana_${k}`;
const { cut, move } = cues("karana");

const N_EX = lunation(3, 117, (p) => within(sunLonAt(p), 30, 15));
const P_EX = elongP(N_EX, 117);
const N_FIX = N_EX + 1;

export const KARANA_FILM = film(
  "karana",
  "learn.chapters.part_films_panchanga",
  {
    moon: true,
    moonPhases: true,
    moonTrail: true,
    moonHud: true,
    rashiBelt: true,
    orbitalPosition: elongP(1, 2),
    ...overEarth(0, 40, 1.3),
  },
  [
    /* "तिथिको आधा": the Moon creeps through one tithi, six degrees at a time. */
    cut(1, { typed: T("half") }),
    move({ orbitalPosition: elongP(1, 11) }, 1, 3, "linear"),
    cut(2, { typed: T("sixty") }),
    cut(3, { typed: T("tithi_rule"), sightline: true, moonSightline: true }),
    move({ ...chase(sunLonAt(elongP(1, 11)) + 30, 50, 0.5, 26) }, 3, "11"),
    cut(4, { typed: T("karana_rule") }),
    cut(5, { typed: T("formula") }),
    cut(6, { typed: T("negative") }),

    /* Example. */
    cut(7, { typed: T("ex"), orbitalPosition: P_EX }),
    move({ ...chase(moonLonAt(P_EX) - 60, 60, 0.6, 24) }, 7, "28"),
    cut(8, { typed: T("ex_sum") }),
    cut(9, { typed: T("ex_name") }),

    /* The eleven names. */
    cut(10, { typed: T("eleven"), overlay: "table-karana" }),
    cut(11, { typed: T("chara") }),
    cut(12, { typed: T("eight_times") }),
    cut(13, { typed: T("sthira") }),

    /* Round the month: किंस्तुघ्न at the start, the other three at its end. */
    cut(14, { typed: T("kimstughna"), overlay: "", orbitalPosition: elongP(N_FIX, 3) }),
    move({ ...overEarth(sunLonAt(elongP(N_FIX, 3)), 40, 1.3) }, 14, "64"),
    cut(15, { typed: T("cycle") }),
    move({ orbitalPosition: elongP(N_FIX, 340) }, 15, 16, "linear"),
    cut(16, { typed: T("shakuni"), orbitalPosition: elongP(N_FIX, 345) }),
    cut(16, { typed: T("chatushpada"), orbitalPosition: elongP(N_FIX, 351) }, 2.4),
    cut(16, { typed: T("naga"), orbitalPosition: elongP(N_FIX, 357) }, 4.8),
    cut(17, { typed: T("near_aunsi"), orbitalPosition: elongP(N_FIX + 1, 3) }),

    /* Back to the example: the 20th करण is गर. */
    cut(18, { typed: T("ex_gara"), orbitalPosition: elongP(N_FIX + 1, 117) }),
    move({ ...carousel(moonLonAt(elongP(N_FIX + 1, 117))) }, 18, "87"),
    cut(19, { typed: T("hours") }),
    move({ orbitalPosition: elongP(N_FIX + 1, 117) + 2 * DAY }, 19, 20, "linear"),
    cut(20, { typed: T("close") }),
    move({ ...above(moonLonAt(elongP(N_FIX + 1, 117)), 12, 1.3) }, 20, "103"),
  ],
);
