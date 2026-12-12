// Shared by the web and app versions of the same Learn figure (moved here from both, unchanged).
export const D2R = Math.PI / 180;

/* Drawn orbit: exaggerated (Earth's real 0.017 looks round), far end inside the rashi ring. */
/* Clearly oval so the near end (perihelion) and far end (aphelion) read at a glance. */
export const ORBIT_E = 0.35;

export const ORBIT_A = 0.84 / (1 + ORBIT_E);

export const norm360 = (a: number) => ((a % 360) + 360) % 360;

/** In-plane angle (deg) for a longitude: मेष ०° at the top, increasing anticlockwise. */
export const alphaOf = (lon: number) => lon + 90;

export const orbitR = (lon: number, periLon: number) =>
  (ORBIT_A * (1 - ORBIT_E * ORBIT_E)) / (1 + ORBIT_E * Math.cos((lon - periLon) * D2R));
