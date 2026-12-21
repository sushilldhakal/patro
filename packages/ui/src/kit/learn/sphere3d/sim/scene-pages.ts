/**
 * "lunar" pages add the Moon, the Sun–Moon angle and the tithi and nakshatra
 * dials riding with the Earth; "solar" pages keep the Sun among the sidereal
 * rashis with the current sankranti.
 */
export type SceneKind = "lunar" | "solar";

/** Learn pages taught beside the shared Sun-centred 3D scene, by kind (both apps read this one list). */
export const SCENE_PAGES: Record<string, SceneKind> = {
  "solar-system": "lunar",
  "calc-tithi": "lunar",
  "siddhanta-gola": "lunar",
  "how-we-calculate": "lunar",
  eclipses: "lunar",
  "bikram-sambat": "solar",
  hora: "solar",
  "time-scales": "lunar",
  "calc-sunrise": "solar",
  precession: "solar",
  "ancient-planetary-motion": "solar",
  "calendar-differences": "solar",
};
