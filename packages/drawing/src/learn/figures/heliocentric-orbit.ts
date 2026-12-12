// Shared by the web and app versions of the heliocentric orbit Learn figure.

/** The drawn axial tilt, degrees (the figures' round 23.5). */
export const EARTH_AXIAL_TILT = 23.5;
export const TILT = EARTH_AXIAL_TILT;

export function tiltArcPathAtOrigin(r: number, lean: number) {
  const ax = Math.sin(lean) * r;
  const ay = -Math.cos(lean) * r;
  const large = lean > Math.PI ? 1 : 0;
  return `M 0 ${-r} A ${r} ${r} 0 ${large} 1 ${ax.toFixed(1)} ${ay.toFixed(1)}`;
}

/**
 * Spin axis is fixed in space (it always points at the same distant star,
 * Polaris). Its absolute direction therefore does NOT change as Earth orbits —
 * the seasons come from where Earth sits relative to the Sun. We lean the axis
 * a constant 23.5° toward +x: at perihelion (right, winter) the North pole
 * leans away from the Sun, while half an orbit later at aphelion (left, summer)
 * the very same axis leans toward the Sun.
 */
export function earthAxis() {
  const lean = (TILT * Math.PI) / 180;
  const ux = Math.sin(lean);
  const uy = -Math.cos(lean);
  return { ux, uy, lean };
}
