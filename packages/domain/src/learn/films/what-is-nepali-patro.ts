/**
 * नेपाली पात्रो के हो? — the sky as the calendar's only rule.
 *
 * Keyed to the opening reel's narration (77.1 s, spoken in English). The Sun
 * steps into मेष for the new year, the Earth turns for the day, the Moon pulls
 * away for the tithi, and the month ring shows the solar months' uneven lengths.
 */

import { DAY, above, carousel, chase, cues, elongP, film, overEarth, sunLonAt } from "./film-kit";

const T = (k: string) => `learn.chapters.f_patro_${k}`;
const { cut, move } = cues("what-is-nepali-patro");

export const PATRO_FILM = film(
  "what-is-nepali-patro",
  "learn.chapters.part_films_panchanga",
  {
    rashiBelt: true,
    sightline: true,
    orbitalPosition: -0.03,
    ...chase(-10, 20, 0.25, 30),
  },
  [
    /* "the Sun steps into Mesha": its line crosses मेष 0°. */
    move({ orbitalPosition: 0.004, ...chase(0, 20, 0.25, 30) }, 1, 2, "sineInOut"),
    cut(1, { typed: T("new_year") }, 2.5),
    cut(2, { typed: T("sky") }),

    /* "motions you can watch": up over the whole belt. */
    cut(3, { typed: T("motions") }),
    move({ ...above(0, 12, 1.3) }, 3, 4),

    /* "One turn of the Earth gives the day": close on the spinning globe. */
    cut(4, { typed: T("day"), primeMeridian: true, sightline: false }),
    move({ ...overEarth(30, 80, 0.5) }, 4, "13.4"),
    move({ orbitalPosition: 0.004 + 1 / 12 }, 4, 5, "linear"),

    /* "the Sun's path gives the year": overhead, a quarter of the year. */
    cut(5, { typed: T("year"), primeMeridian: false, sightline: true }),
    move({ ...above(60, 12, 1.3) }, 5, "15.6"),
    move({ orbitalPosition: 0.25 }, 5, 6, "linear"),

    /* "the Moon pulling away gives the tithi". */
    cut(6, { typed: T("tithi"), moon: true, moonPhases: true, moonTrail: true, moonHud: true, orbitalPosition: elongP(4, 4) }),
    move({ ...overEarth(sunLonAt(elongP(4, 4)) + 40, 40, 1.25) }, 6, "18.3"),
    move({ orbitalPosition: elongP(4, 4) + 3 * DAY }, 6, 7, "linear"),

    /* "each step into a new rashi is a sankranti". */
    cut(7, { typed: T("sankranti"), moon: false, moonTrail: false, moonHud: false, orbitalPosition: 4 / 12 - 0.012 }),
    move({ ...chase(120, 20, 0.3, 30) }, 7, "21.4"),
    move({ orbitalPosition: 4 / 12 + 0.006 }, "21", 8),

    /* Bikram Sambat. */
    cut(8, { typed: T("bs"), monthRing: true }),
    move({ ...above(130, 12, 1.3) }, 8, "26"),
    cut(9, { typed: T("stars") }),
    move({ orbitalPosition: 0.55 }, 9, 11, "linear"),
    cut(10, { typed: T("thirty") }),
    cut(11, { typed: T("month") }),
    cut(12, { typed: T("lengths"), overlay: "solar-month-lengths" }),
    cut(13, { typed: T("computed") }),

    /* The Moon's clock. */
    cut(14, { typed: T("moon_clock"), overlay: "", monthRing: false, moon: true, moonPhases: true, moonTrail: true, moonHud: true, orbitalPosition: elongP(7, 4) }),
    move({ ...carousel(sunLonAt(elongP(7, 4)) + 60) }, 14, "51.5"),
    move({ orbitalPosition: elongP(8, 4) }, 14, 16, "linear"),
    cut(15, { typed: T("thirty_tithi") }),
    cut(16, { typed: T("short"), overlay: "lunar-solar-gap" }),
    cut(17, { typed: T("adhik"), overlay: "adhik-maas" }),

    /* "The Sun sets the dates. The Moon sets the festivals." */
    cut(18, { typed: T("dates_festivals"), overlay: "", monthRing: true }),
    move({ ...above(sunLonAt(elongP(8, 4)), 12, 1.3) }, 18, "70"),
    move({ orbitalPosition: elongP(9, 4) }, 18, "77", "linear"),
    cut(19, { typed: T("close") }),
  ],
);
