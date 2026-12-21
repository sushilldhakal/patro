/**
 * अधिक र क्षय — tithis counted at sunrise, months counted by sankranti.
 *
 * Keyed to the अधिक–क्षय reel's narration (149.8 s). The tithi beats use the
 * sunrise diagrams; the अधिक beat runs a lunation in which the scene's own Sun
 * crosses no rashi line; the क्षय beat shows the ellipse that makes the Sun's
 * months shortest round पौष–माघ.
 */

import { above, carousel, cues, elongP, film, lunation, overEarth, sankrantisIn, trueSunLonAt } from "./film-kit";

const T = (k: string) => `learn.chapters.f_ak_${k}`;
const { cut, move } = cues("adhik-kshaya");

const N_ADHIK = lunation(2, 0, (_p, n) => sankrantisIn(n) === 0);
const N_NORMAL = N_ADHIK - 1;
const sunAt = (n: number, e: number) => trueSunLonAt(elongP(n, e));

export const ADHIK_KSHAYA_FILM = film(
  "adhik-kshaya",
  "learn.chapters.part_films_month",
  {
    moon: true,
    moonPhases: true,
    moonHud: true,
    rashiBelt: true,
    orbitalPosition: elongP(1, 60),
    ...overEarth(60, 40, 1.3),
  },
  [
    cut(1, { typed: T("tithi_lost") }),
    cut(2, { typed: T("months_too") }),
    /* Tithis at sunrise. */
    cut(3, { typed: T("sunrise"), overlay: "sunrise-samples-tithi" }),
    cut(4, { typed: T("kshaya_tithi"), overlay: "sunrise-kshaya" }),
    cut(5, { typed: T("adhik_tithi"), overlay: "sunrise-vriddhi" }),
    cut(6, { typed: T("ex_shashthi"), overlay: "sunrise-kshaya" }),
    cut(7, { typed: T("ex_saptami") }),
    cut(8, { typed: T("ex_pratipada"), overlay: "sunrise-vriddhi" }),

    /* Sankranti and the month with none. */
    cut(9, { typed: T("sankranti"), overlay: "", sightline: true, moonSightline: true, orbitalPosition: elongP(N_NORMAL, 1) }),
    move({ ...carousel(sunAt(N_NORMAL, 1) + 20) }, 9, "48"),
    move({ orbitalPosition: elongP(N_ADHIK, 1) }, 9, 10, "linear"),
    cut(10, { typed: T("adhik") }),
    move({ orbitalPosition: elongP(N_ADHIK + 1, 1), ...carousel(sunAt(N_ADHIK + 1, 1) + 20) }, 10, 11, "linear"),
    cut(11, { typed: T("kshaya") }),
    cut(12, { typed: T("why_winter") }),

    /* The ellipse. */
    cut(13, { typed: T("ellipse"), planetOrbit: true, moonSightline: false, monthRing: true }),
    move({ ...above(sunAt(N_ADHIK + 1, 1), 40, 1.25) }, 13, "72"),
    move({ orbitalPosition: elongP(N_ADHIK + 9, 1) }, 13, 18, "linear"),
    cut(14, { typed: T("apsides") }),
    cut(15, { typed: T("fast") }),
    cut(16, { typed: T("fits_two") }),
    cut(17, { typed: T("slow") }),

    /* The rule that ties them. */
    cut(18, { typed: T("two_adhik"), planetOrbit: false, overlay: "adhik-maas" }),
    cut(19, { typed: T("y2039") }),
    cut(20, { typed: T("converse") }),
    cut(21, { typed: T("y2085") }),
    cut(22, { typed: T("handled"), overlay: "paksha-strip" }),
    cut(23, { typed: T("halves") }),
    cut(24, { typed: T("dropped") }),

    cut(25, { typed: T("close"), overlay: "" }),
    move({ ...above(sunAt(N_ADHIK + 9, 1), 10, 1.3) }, 25, "146"),
    move({ orbitalPosition: elongP(N_ADHIK + 10, 1) }, 25, "149.5", "linear"),
  ],
);
