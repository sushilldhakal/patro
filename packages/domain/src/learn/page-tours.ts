/**
 * Which Learn page plays which tour. Every published page has one.
 *
 * `earth-rotation-day` (the narrated day tour) and `solar-system` (captioned
 * in its own file) are wired in {@link ./playground-config} directly.
 */

import type { Tour } from "./tour-kit";
import {
  ADHIK_MAAS_TOUR,
  AMAVASYA_PURNIMA_TOUR,
  HORA_TOUR,
  KARANA_TOUR,
  NAKSHATRA_TOUR,
  PANCHANG_TOUR,
  TITHI_TOUR,
  TITHI_VRIDDHI_TOUR,
  VARA_TOUR,
  YOGA_TOUR,
} from "./tours-moon-panchanga";
import {
  BIKRAM_SAMBAT_TOUR,
  RASHI_TOUR,
  SAYANA_NIRAYANA_YEAR_TOUR,
  SIDEREAL_TROPICAL_TOUR,
  YEAR_BEGINS_TOUR,
} from "./tours-start-sun";
import { LUNAR_MONTH_TOUR, ROTATION_TOUR, SANKRANTI_TOUR, SEASONS_TOUR, SPHERE_TOUR } from "./tours-sky";
import {
  ANCIENT_CALENDARS_TOUR,
  ANCIENT_MOTION_TOUR,
  CALC_MOONRISE_TOUR,
  CALC_SANKRANTI_TOUR,
  CALC_SUNRISE_TOUR,
  CALC_TITHI_TOUR,
  CALENDAR_DIFFERENCES_TOUR,
  ECLIPSES_TOUR,
  GOCHAR_TOUR,
  HOW_WE_CALCULATE_TOUR,
  LEAP_YEARS_TOUR,
  LOCATION_TOUR,
  POLE_STAR_TOUR,
  PRECESSION_TOUR,
  RETROGRADE_TOUR,
  SIDDHANTA_GOLA_TOUR,
  SOLAR_LONGITUDE_TOUR,
  SURYA_SIDDHANTA_TOUR,
  TIME_SCALES_TOUR,
} from "./tours-calc-deeper";

export const PAGE_TOURS: Record<string, Tour> = {
  "bikram-sambat": BIKRAM_SAMBAT_TOUR,
  "celestial-sphere": SPHERE_TOUR,
  "sky-rotation": ROTATION_TOUR,
  "why-seasons": SEASONS_TOUR,
  "sayana-nirayana-year": SAYANA_NIRAYANA_YEAR_TOUR,
  rashi: RASHI_TOUR,
  "sidereal-vs-tropical": SIDEREAL_TROPICAL_TOUR,
  sankranti: SANKRANTI_TOUR,
  "year-begins-baisakh": YEAR_BEGINS_TOUR,
  "lunar-month": LUNAR_MONTH_TOUR,
  tithi: TITHI_TOUR,
  "amavasya-purnima": AMAVASYA_PURNIMA_TOUR,
  "adhik-kshaya-maas": ADHIK_MAAS_TOUR,
  "what-is-panchang": PANCHANG_TOUR,
  "tithi-vriddhi-kshaya": TITHI_VRIDDHI_TOUR,
  nakshatra: NAKSHATRA_TOUR,
  yoga: YOGA_TOUR,
  karana: KARANA_TOUR,
  vara: VARA_TOUR,
  hora: HORA_TOUR,
  "time-scales": TIME_SCALES_TOUR,
  "solar-longitude": SOLAR_LONGITUDE_TOUR,
  "calc-sunrise": CALC_SUNRISE_TOUR,
  "calc-moonrise": CALC_MOONRISE_TOUR,
  "calc-tithi": CALC_TITHI_TOUR,
  "calc-sankranti": CALC_SANKRANTI_TOUR,
  "why-location-matters": LOCATION_TOUR,
  "gochar-eclipse-calc": GOCHAR_TOUR,
  "siddhanta-gola": SIDDHANTA_GOLA_TOUR,
  "how-we-calculate": HOW_WE_CALCULATE_TOUR,
  "retrograde-motion": RETROGRADE_TOUR,
  precession: PRECESSION_TOUR,
  "pole-star-changes": POLE_STAR_TOUR,
  eclipses: ECLIPSES_TOUR,
  "ancient-planetary-motion": ANCIENT_MOTION_TOUR,
  "calendar-differences": CALENDAR_DIFFERENCES_TOUR,
  "leap-years": LEAP_YEARS_TOUR,
  "surya-siddhanta": SURYA_SIDDHANTA_TOUR,
  "ancient-calendars": ANCIENT_CALENDARS_TOUR,
};
