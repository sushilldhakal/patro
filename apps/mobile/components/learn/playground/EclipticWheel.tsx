/**
 * The ecliptic wheel from the Learn playground — राशि, नक्षत्र, month circle,
 * polar grid — as one object.
 *
 * Ported from the web app's `components/learn/EclipticWheel.tsx`, unchanged:
 * it is plain `three` geometry with no DOM in it, and `THREE.Line` /
 * `LineSegments` render through `expo-gl` on both iOS and Android exactly as
 * they do in a browser — the Aakash Gochar scene already leans on that. Keeping
 * the two files identical is deliberate, so a belt radius fixed on one platform
 * is a diff the other can take verbatim.
 *
 * The one honest caveat is line width: GL ES ignores `linewidth`, so every line
 * here is one physical pixel. On a 3× phone screen that is thinner than it
 * looks on a desktop, which is why the belt divisions carry opacity rather than
 * weight to separate themselves.
 */

import { useEffect, useLayoutEffect, useMemo, type Ref } from "react";
import * as THREE from "three";
// The belts and highlights are the shared Learn geometry; only the guide grid's colour differs here.
import {
  atLon,
  BELT_INNER,
  BELT_OUTER,
  buildNakBelt,
  buildNakHighlight,
  buildRashiBelt,
  buildRashiHighlight,
  diagramLine,
  disposeObject,
  ellipseGeometry,
  makeLine,
  MONTH_R,
  NAK_INNER,
  NAK_OUTER,
} from "@vedic-patro/drawing/learn/ecliptic-wheel-geometry";
import { atLonInto, BELT_MID, ECLIPTIC_GRID_COLOR, NAK_MID } from "@vedic-patro/domain/astronomy/sky3d/ecliptic-position";

export { atLonInto, BELT_MID, NAK_MID };

export { atLon, BELT_INNER, BELT_OUTER, MONTH_R, NAK_INNER, NAK_OUTER };

const COLOR = {
  grid: ECLIPTIC_GRID_COLOR,
  gridPlane: 0x001b3d,
} as const;

function buildMonthRing() {
  return diagramLine(makeLine(ellipseGeometry(MONTH_R, MONTH_R), 0xe3d9a8, 0.5));
}

/** Polar grid around the origin. `innerR` is where the spokes leave the body. */
function buildGuideGrid(innerR = 4) {
  const group = new THREE.Group();
  const rpts: number[] = [];
  for (let i = 0; i < 12; i += 1) {
    const a = atLon(i * 30, innerR);
    const b = atLon(i * 30, NAK_OUTER);
    rpts.push(a.x, 0, a.z, b.x, 0, b.z);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute("position", new THREE.Float32BufferAttribute(rpts, 3));
  /**
   * The grid stays in the **transparent** pass, ahead of the disc.
   *
   * It is coplanar with the ecliptic disc it is drawn on, so whichever of the
   * two goes last wins the pixel. Opaque geometry is drawn before transparent,
   * so making these lines opaque hid the entire grid behind the disc's navy
   * fill. Transparent plus `renderOrder` 1 puts them after it again.
   *
   * `depthTest` stays **on** so a body in front still hides them — that is the
   * one thing this pair must not give up, or the grid draws over the globe.
   */
  const spokes = new THREE.LineSegments(
    rg,
    new THREE.LineBasicMaterial({
      color: COLOR.grid,
      transparent: true,
      opacity: 0.5,
      depthTest: true,
      depthWrite: false,
    }),
  );
  spokes.renderOrder = 1;
  spokes.frustumCulled = false;
  group.add(spokes);
  const rings = [innerR, 8, 12, MONTH_R, BELT_INNER, BELT_OUTER, NAK_OUTER];
  const unique = [...new Set(rings)].filter((r) => r >= innerR).sort((a, b) => a - b);
  for (const r of unique) {
    const ring = makeLine(ellipseGeometry(r, r, 96), COLOR.grid, 0.4);
    ring.renderOrder = 1;
    ring.frustumCulled = false;
    group.add(ring);
  }
  return group;
}

/**
 * The polar grid and the disc it is drawn on, on their own.
 *
 * Separate from the wheel because they answer to a different centre: the belts
 * are a sky ring and hang on the observer, while the grid is a *plane* and
 * belongs to whichever body the reader is watching — so Learn mounts this one
 * on the focused body while the belts stay where the sightlines need them.
 * `innerR` is where the spokes leave that body, and wants to be its radius:
 * started short of the surface it reads as a hole, started past it as a gap.
 */
export function GuideGrid({
  visible = true,
  innerR = 4,
  planeInnerR = 0,
  planeOpacity = 0.7,
  planeY = -0.05,
  showPlane = true,
}: {
  /** Draw the filled disc under the lines. Off = the polar mesh alone. */
  showPlane?: boolean;
  visible?: boolean;
  innerR?: number;
  planeInnerR?: number;
  planeOpacity?: number;
  planeY?: number;
}) {
  const grid = useMemo(() => buildGuideGrid(innerR), [innerR]);
  useEffect(() => () => disposeObject(grid), [grid]);

  return (
    <group visible={visible} position={[0, planeY, 0]}>
      <primitive object={grid} />
      <mesh visible={showPlane} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1} raycast={() => {}}>
        {planeInnerR > 0 ? (
          <ringGeometry args={[planeInnerR, NAK_OUTER, 64]} />
        ) : (
          <circleGeometry args={[NAK_OUTER, 64]} />
        )}
        <meshBasicMaterial
          color={COLOR.gridPlane}
          transparent={planeOpacity < 1}
          opacity={planeOpacity}
          side={THREE.DoubleSide}
          depthWrite={false}
          depthTest
        />
      </mesh>
    </group>
  );
}

export type EclipticWheelToggles = {
  grid: boolean;
  rashiBelt: boolean;
  nakshatraBelt: boolean;
  monthRing: boolean;
  /**
   * Fill of the ecliptic disc. Keep below 1 so the disc stays in the
   * transparent pass and bodies behind it read as under the plane.
   */
  planeOpacity?: number;
  /** Where the polar spokes leave the origin. Learn uses 4; space uses Earth. */
  gridInnerR?: number;
  /**
   * Inner radius of the filled disc. 0 is a full circle (Learn). Space starts
   * at Earth's surface so the fill grows outward from the equator, not through
   * the planet.
   */
  planeInnerR?: number;
  /** Shift the polar disc/grid along ecliptic Y. Learn sits it just under the belts. */
  planeY?: number;
};

/**
 * Learn's ecliptic wheel. Parent supplies the frame (tilt / mesha zero);
 * this only draws the belts in their own plane.
 */
export function EclipticWheel({
  grid,
  rashiBelt,
  nakshatraBelt,
  monthRing,
  planeOpacity = 0.7,
  gridInnerR = 4,
  planeInnerR = 0,
  planeY = -0.05,
  rashiHighlightRef,
  nakHighlightRef,
}: EclipticWheelToggles & {
  rashiHighlightRef?: Ref<THREE.Mesh | null>;
  nakHighlightRef?: Ref<THREE.Mesh | null>;
}) {
  const parts = useMemo(
    () => ({
      monthRingLine: buildMonthRing(),
      rashiBelt: buildRashiBelt(),
      rashiHighlight: buildRashiHighlight(),
      nakBelt: buildNakBelt(),
      nakHighlight: buildNakHighlight(),
    }),
    [],
  );

  useLayoutEffect(() => {
    const assign = (ref: Ref<THREE.Mesh | null> | undefined, mesh: THREE.Mesh | null) => {
      if (!ref || typeof ref === "function") return;
      ref.current = mesh;
    };
    assign(rashiHighlightRef, parts.rashiHighlight);
    assign(nakHighlightRef, parts.nakHighlight);
    return () => {
      assign(rashiHighlightRef, null);
      assign(nakHighlightRef, null);
    };
  }, [parts, rashiHighlightRef, nakHighlightRef]);

  useEffect(
    () => () => {
      disposeObject(parts.monthRingLine);
      disposeObject(parts.rashiBelt);
      disposeObject(parts.rashiHighlight);
      disposeObject(parts.nakBelt);
      disposeObject(parts.nakHighlight);
    },
    [parts],
  );

  return (
    <>
      <GuideGrid
        visible={grid}
        innerR={gridInnerR}
        planeInnerR={planeInnerR}
        planeOpacity={planeOpacity}
        planeY={planeY}
      />
      <primitive object={parts.monthRingLine} visible={monthRing} />
      <primitive object={parts.rashiBelt} visible={rashiBelt} />
      <primitive object={parts.rashiHighlight} visible={rashiBelt} position={[0, -0.01, 0]} />
      <primitive object={parts.nakBelt} visible={nakshatraBelt} />
      <primitive object={parts.nakHighlight} visible={nakshatraBelt} position={[0, -0.01, 0]} />
    </>
  );
}
