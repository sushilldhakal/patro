/**
 * सौर मास — the Sun's month: a sankranti to the next.
 *
 * Keyed to the सौर मास reel's narration (129.4 s). The belt is built up from
 * the 27 नक्षत्र to the 12 राशि (अश्विनी, भरणी and कृत्तिका's first पद lit as
 * मेष), the Sun is walked across three sankrantis, a full moon in विशाखा names
 * वैशाख, and the ellipse is shown for the uneven month lengths.
 */

import { above, carousel, chase, cues, elongP, film, lunation, moonLonAt, NAK, starView, within } from "./film-kit";

const T = (k: string) => `learn.chapters.f_smas_${k}`;
const { cut, move } = cues("saur-mas");

/* A full moon in विशाखा (200°–213°20′). */
const N_VISHAKHA = lunation(2, 179, (p) => within(moonLonAt(p), 200 + NAK / 2, 5));
const P_VISHAKHA = elongP(N_VISHAKHA, 179);

export const SAUR_MAS_FILM = film(
  "saur-mas",
  "learn.chapters.part_films_month",
  {
    rashiBelt: false,
    nakshatraBelt: false,
    orbitalPosition: -0.1,
    ...above(0, 12, 1.25),
  },
  [
    cut(1, { typed: T("ecliptic"), rashiBelt: true }),
    move({ orbitalPosition: -0.02 }, 1, 3, "linear"),
    /* 27 नक्षत्र. */
    cut(2, { typed: T("nak"), rashiBelt: false, nakshatraBelt: true, nakshatraStars: true }),
    move({ ...carousel(20) }, 2, "8"),
    cut(3, { typed: T("rashi"), rashiBelt: true }),
    /* मेष = अश्विनी + भरणी + कृत्तिका १. */
    move({ ...starView(6, 9) }, "15.6", 4),
    cut(4, { typed: T("mesha"), starGroup: 0 }),
    cut(4, { starGroup: 1, ...starView(20, 11) }, 1.7),
    cut(4, { starGroup: 2, ...starView(32, 4) }, 3.4),

    /* The Sun walks: sankrantis. */
    cut(5, { typed: T("sun_moves"), starGroup: -1, nakshatraStars: false, nakshatraBelt: false, sightline: true }),
    move({ ...chase(-5, 25, 0.3, 30) }, 5, "24.5"),
    move({ orbitalPosition: 0.005, ...chase(2, 25, 0.3, 30) }, "25", 6),
    cut(6, { typed: T("sankranti") }),
    cut(7, { typed: T("months"), monthRing: true }),
    move({ ...above(45, 12, 1.25) }, 7, "34"),
    move({ orbitalPosition: 2 / 12 + 0.01 }, 7, 8, "linear"),
    cut(8, { typed: T("one_month") }),

    /* Names from the full moon: विशाखा → वैशाख. */
    cut(9, { typed: T("name_moon"), moon: true, moonPhases: true, moonHud: true, nakshatraBelt: true, nakshatraStars: true, moonSightline: true, orbitalPosition: P_VISHAKHA - 0.01 }),
    move({ orbitalPosition: P_VISHAKHA, ...chase(moonLonAt(P_VISHAKHA), 25, 0.25, 30) }, 9, 10),
    cut(10, { typed: T("vaishakha") }),
    cut(10, { typed: T("jestha_asar") }, 4),
    cut(11, { typed: T("name_length") }),

    /* Unequal months: the ellipse from above. */
    cut(12, { typed: T("unequal"), moon: false, moonHud: false, moonSightline: false, nakshatraBelt: false, nakshatraStars: false, planetOrbit: true }),
    move({ ...above(90, 40, 1.25) }, 12, "61"),
    move({ orbitalPosition: P_VISHAKHA + 0.5 }, 12, 17, "linear"),
    cut(13, { typed: T("ellipse") }),
    cut(14, { typed: T("speeds") }),
    cut(15, { typed: T("asar") }),
    cut(16, { typed: T("pus") }),
    cut(17, { typed: T("range"), overlay: "solar-month-lengths" }),

    /* The year is tied to the stars. */
    cut(18, { typed: T("new_year"), overlay: "", planetOrbit: false, nakshatraBelt: true, nakshatraStars: true, orbitalPosition: Math.ceil(P_VISHAKHA + 0.5) - 0.03 }),
    move({ ...chase(-4, 25, 0.3, 30) }, 18, "90"),
    move({ orbitalPosition: Math.ceil(P_VISHAKHA + 0.5) + 0.004, ...chase(1, 25, 0.3, 30) }, "90", "95"),
    cut(19, { typed: T("sidereal") }),
    cut(20, { typed: T("tropical"), overlay: "two-zero-points" }),
    cut(21, { typed: T("drift"), overlay: "equinox-precession" }),
    cut(22, { typed: T("next"), overlay: "", monthRing: true }),
    move({ ...above(30, 12, 1.25) }, 22, "127"),
  ],
);
