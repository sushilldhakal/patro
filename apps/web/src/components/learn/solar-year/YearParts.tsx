/**
 * The solar-year page's Sun-centred scene, in the star-fixed frame
 * (./year-sim): the Sun, the Earth on its real orbit, the vernal-equinox
 * (sayana) and stellar (nirayana) references with their sign rings, the
 * sight-line to where the Sun appears, the lap and longitude arcs, the
 * Earth's precessing axis with the celestial equator and the pole's path
 * among the stars, sidereal Mesha and the Surya Siddhanta's zero. Shown while
 * `sim.space` is on; no part computes astronomy of its own.
 */
import { useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import type { Line2 } from "three/examples/jsm/lines/Line2.js";
import { obliquityAt, wrap360, type Vec3 } from "@vedic-patro/domain/learn/celestial-sphere";
import { constellationSpans } from "@vedic-patro/domain/learn/sky-rotation";
import { SIDEREAL_YEAR_DAYS, centuriesOf, precessionDeg } from "@vedic-patro/domain/learn/solar-year";
import { LAB_TEXTURES } from "../moon-lab/lab-sim";
import { Anchor, Dot, Fade, GLine } from "../celestial-sphere/SphereScene";
import { sample, setLine, shows } from "../celestial-sphere/sphere-kit";
import type { LabelRegistry, SphereFrame, SphereLayerKey, SphereSim } from "../celestial-sphere/sphere-sim";
import {
  AU,
  DAY,
  J2000_MS,
  RING_CONS,
  RING_SID,
  RING_TROP,
  SUN_RADIUS,
  YEAR_COLORS as C,
  earthAngle,
  earthWorld,
  equinoxDrawn,
  refMs,
  siderealZeroAngle,
  suryaZeroAngle,
  worldAt,
  type YearState,
} from "./year-sim";

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
/** Length of the drawn axis; the pole stars sit on the same radius so the axis tip sweeps past them. */
const AXIS_LEN = 3.6;

type Props = {
  sim: MutableRefObject<SphereSim>;
  year: MutableRefObject<YearState>;
  frame: MutableRefObject<SphereFrame>;
  registry: LabelRegistry;
  glow: THREE.Texture;
};

const inSpace = (s: SphereSim, part: string, layer?: SphereLayerKey) => s.space && shows(s, part, layer);
/** Points of an arc on the ecliptic plane, deg from `from` to `to` (to > from). */
const arc = (r: number, from: number, to: number, n = 96, h = 0) => sample(n, (t) => worldAt(from + (to - from) * t, r, h));
const circle = (r: number, n = 192) => arc(r, 0, 360, n);
/** The direction of ecliptic (λ, β) in the world. */
const eclDir = (lon: number, lat: number): Vec3 => [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.sin(lat * DEG), -Math.cos(lat * DEG) * Math.sin(lon * DEG)];

/** J2000 ecliptic places of the three pole stars of the cycle (from RA/Dec J2000, ε = 23.4393°). */
const POLE_STARS = (() => {
  const e = 23.4392911 * DEG;
  const ecl = (ra: number, dec: number) => {
    const a = ra * DEG;
    const d = dec * DEG;
    const x = Math.cos(d) * Math.cos(a);
    const y = Math.cos(d) * Math.sin(a) * Math.cos(e) + Math.sin(d) * Math.sin(e);
    const z = -Math.cos(d) * Math.sin(a) * Math.sin(e) + Math.sin(d) * Math.cos(e);
    return { lon: wrap360(Math.atan2(y, x) / DEG), lat: Math.asin(z) / DEG };
  };
  return [
    { key: "thuban", ...ecl(211.0973, 64.3758) },
    { key: "polaris", ...ecl(37.9546, 89.2641) },
    { key: "vega", ...ecl(279.2347, 38.7837) },
  ] as const;
})();

/* ── The clock's helpers ───────────────────────────────────────────── */

function YearDriver({ sim, year }: Pick<Props, "sim" | "year">) {
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = sim.current;
    const y = year.current;
    if (y.epochMs !== null && y.epochPlaying) {
      y.epochMs += y.epochSpeed * 365.2425 * DAY * dt;
      // Keep inside the range the picture is drawn for.
      const lo = J2000_MS - 15000 * 365.2425 * DAY;
      const hi = J2000_MS + 15000 * 365.2425 * DAY;
      if (y.epochMs > hi || y.epochMs < lo) y.epochMs = Math.min(hi, Math.max(lo, y.epochMs));
    }
    if (y.seek) {
      y.seek.t = s.reducedMotion ? 1 : Math.min(1, y.seek.t + dt / 2);
      const e = y.seek.t < 0.5 ? 4 * y.seek.t ** 3 : 1 - (-2 * y.seek.t + 2) ** 3 / 2;
      s.timeMs = y.seek.from + (y.seek.to - y.seek.from) * e;
      if (y.seek.t >= 1) y.seek = null;
    }
    const goal = s.stage === 9 ? y.accumYears : 0;
    y.accumShown = s.reducedMotion ? goal : y.accumShown + (goal - y.accumShown) * Math.min(1, dt * 1.8);
    if (Math.abs(goal - y.accumShown) < 0.01) y.accumShown = goal;
    if (s.space && y.follow) {
      const d = new Date(s.timeMs);
      s.focus = earthWorld(d);
      s.heading = earthAngle(d) * DEG;
    }
  }, -1);
  return null;
}

/* ── The Sun and the orbit ─────────────────────────────────────────── */

function Sun({ sim, registry, glow, map }: Pick<Props, "sim" | "registry" | "glow"> & { map: THREE.Texture }) {
  const body = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (body.current && !sim.current.reducedMotion) body.current.rotation.y += dt * 0.03;
  });
  return (
    <>
      {/* The Earth's only light: from the Sun, so its night side faces away. */}
      <pointLight position={[0, 0, 0]} intensity={2.6} decay={0} color={C.sun} />
      <Fade on={() => inSpace(sim.current, "ySun")}>
        <mesh ref={body}>
          <sphereGeometry args={[SUN_RADIUS, 64, 48]} />
          <meshBasicMaterial map={map} color={C.sun} />
        </mesh>
        <sprite scale={[SUN_RADIUS * 7, SUN_RADIUS * 7, 1]}>
          <spriteMaterial map={glow} color={C.nirayana} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <Anchor id="y-sun" registry={registry} position={[0, SUN_RADIUS + 1, 0]} />
      </Fade>
    </>
  );
}

function Orbit({ sim, registry }: Pick<Props, "sim" | "registry">) {
  const line = useRef<Line2[]>([]);
  const year = useRef(Number.NaN);
  useFrame(() => {
    const s = sim.current;
    if (!inSpace(s, "yOrbit")) return;
    const y = Math.floor(s.timeMs / (365 * DAY));
    if (y === year.current) return;
    year.current = y;
    const t0 = s.timeMs;
    setLine(line.current, sample(360, (t) => earthWorld(new Date(t0 + t * SIDEREAL_YEAR_DAYS * DAY))));
  });
  return (
    <Fade on={() => inSpace(sim.current, "yOrbit")}>
      <GLine points={blankPts(360)} color={C.earthPath} width={1.6} opacity={0.75} glow lineRef={line} />
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[RING_TROP - 0.5, 96]} />
        <meshBasicMaterial color={C.ecliptic} transparent opacity={0.035} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Anchor id="y-ecliptic" registry={registry} position={worldAt(225, AU * 1.12)} />
    </Fade>
  );
}

const blankPts = (segments: number) => new Array<number>((segments + 1) * 3).fill(0).map((_, i) => (i % 3 === 0 ? 1 : 0));

/* ── The references: arrows from the Sun and the sign rings ────────── */

/** An arrow from the Sun out past the rings, turned to its angle every frame. */
function RefArrow({ sim, part, layer, angle, color, id, registry, glow }: Pick<Props, "sim" | "registry" | "glow"> & { part: string; layer?: SphereLayerKey; angle: () => number; color: string; id: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.rotation.y = angle() * DEG;
  });
  const pts = useMemo(() => [SUN_RADIUS + 0.4, 0, 0, RING_SID + 0.6, 0, 0], []);
  return (
    <Fade on={() => inSpace(sim.current, part, layer)}>
      <group ref={g}>
        <GLine points={pts} color={color} width={2.4} glow />
        <Dot position={[RING_SID + 0.6, 0, 0]} color={color} size={0.18} glow={glow} />
        <Anchor id={id} registry={registry} position={[AU + 1.4, 0.8, 0]} />
      </group>
    </Fade>
  );
}

/** A ring of twelve equal 30° signs, turned to its zero every frame. */
function SignRing({ sim, r, color, angle, layer, prefix, labelsOn, registry, children }: Pick<Props, "sim" | "registry"> & { r: number; color: string; angle: () => number; layer: SphereLayerKey; prefix: string; labelsOn: () => boolean; children?: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.rotation.y = angle() * DEG;
  });
  const ticks = useMemo(() => Array.from({ length: 12 }, (_, k) => [...worldAt(k * 30, r - 0.4), ...worldAt(k * 30, r + 0.4)]), [r]);
  const ring = useMemo(() => circle(r), [r]);
  return (
    <Fade on={() => inSpace(sim.current, "yRings", layer)}>
      <group ref={g}>
        <GLine points={ring} color={color} width={1.8} opacity={0.85} glow />
        {ticks.map((p, k) => (
          <GLine key={k} points={p} color={color} width={k === 0 ? 3 : 1.4} opacity={k === 0 ? 1 : 0.7} />
        ))}
        <Fade on={labelsOn}>
          {Array.from({ length: 12 }, (_, k) => (
            <Anchor key={k} id={`${prefix}-${k}`} registry={registry} position={worldAt(k * 30 + 15, r)} />
          ))}
        </Fade>
        {children}
      </group>
    </Fade>
  );
}

/** The IAU constellations along the ecliptic: unequal spans, fixed among the stars. */
function ConstellationRing({ sim, year, registry }: Pick<Props, "sim" | "year" | "registry">) {
  const spans = useMemo(() => constellationSpans(new Date(J2000_MS)), []);
  const ring = useMemo(() => circle(RING_CONS), []);
  return (
    <Fade on={() => inSpace(sim.current, "yRings") && year.current.zodiacView === "constellations"}>
      <GLine points={ring} color={C.cons} width={1.2} opacity={0.6} />
      {spans.map((c) => (
        <GLine key={c.key} points={[...worldAt(c.from, RING_CONS - 0.5), ...worldAt(c.from, RING_CONS + 0.5)]} color={C.cons} width={1.4} opacity={0.85} />
      ))}
      {spans.map((c) => (
        <Anchor key={c.key} id={`y-cons-${c.key}`} registry={registry} position={worldAt(c.from + wrap360(c.to - c.from) / 2, RING_CONS + 0.2)} />
      ))}
    </Fade>
  );
}

/* ── Where the Sun appears, and the arcs ───────────────────────────── */

function SightLine({ sim, registry, glow }: Pick<Props, "sim" | "registry" | "glow">) {
  const line = useRef<Line2[]>([]);
  const dot = useRef<THREE.Group>(null);
  useFrame(() => {
    const s = sim.current;
    if (!inSpace(s, "ySight")) return;
    const d = new Date(s.timeMs);
    const e = earthWorld(d);
    // The far point is on the line through the Earth and the Sun (the origin), so the line passes through the Sun exactly.
    const far = worldAt(earthAngle(d) + 180, RING_SID);
    setLine(line.current, [...e, ...far]);
    dot.current?.position.set(...far);
  });
  return (
    <Fade on={() => inSpace(sim.current, "ySight")}>
      <GLine points={[0, 0, 0, 1, 0, 0]} color={C.sun} width={1.6} opacity={0.8} dashed lineRef={line} />
      <group ref={dot}>
        <Dot position={[0, 0, 0]} color={C.sun} size={0.32} glow={glow} />
        <Anchor id="y-apparent" registry={registry} position={[0, 1, 0]} />
      </group>
    </Fade>
  );
}

/** Lesson 4: each year's lap so far, on its own ring, from its own finishing line. */
function LapArcs({ sim, year, glow }: Pick<Props, "sim" | "year" | "glow">) {
  const trop = useRef<Line2[]>([]);
  const sid = useRef<Line2[]>([]);
  const starts = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const s = sim.current;
    if (!inSpace(s, "yLapArcs")) return;
    const y = year.current;
    const now = earthAngle(new Date(s.timeMs)) + 180;
    const start = earthAngle(new Date(y.lapStartMs)) + 180;
    // The tropical finishing line rides with the (drawn) equinox; the sidereal one stays among the stars.
    const tropStart = start + equinoxDrawn(y, s.timeMs) - equinoxDrawn(y, y.lapStartMs);
    const tp = wrap360(now - tropStart);
    const sp = wrap360(now - start);
    setLine(trop.current, arc(RING_TROP, tropStart, tropStart + tp, 128, 0.02));
    setLine(sid.current, arc(RING_SID, start, start + sp, 128, 0.02));
    starts.current[0]?.position.set(...worldAt(tropStart, RING_TROP));
    starts.current[1]?.position.set(...worldAt(start, RING_SID));
  });
  return (
    <Fade on={() => inSpace(sim.current, "yLapArcs")}>
      <GLine points={blankPts(128)} color={C.sayana} width={5} glow lineRef={trop} />
      <GLine points={blankPts(128)} color={C.nirayana} width={5} glow lineRef={sid} />
      {[C.sayana, C.nirayana].map((c, i) => (
        <group key={c} ref={(g) => void (starts.current[i] = g)}>
          <Dot position={[0, 0, 0]} color={c} size={0.26} glow={glow} />
        </group>
      ))}
    </Fade>
  );
}

/** Lesson 6: the Sun's tropical and sidereal longitudes as arcs from their zeros. */
function LonArcs({ sim, year, registry }: Pick<Props, "sim" | "year" | "registry">) {
  const trop = useRef<Line2[]>([]);
  const sid = useRef<Line2[]>([]);
  const between = useRef<Line2[]>([]);
  const anchors = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const s = sim.current;
    if (!inSpace(s, "yLonArcs")) return;
    const y = year.current;
    const sun = earthAngle(new Date(s.timeMs)) + 180;
    const eq = equinoxDrawn(y, s.timeMs);
    const z = siderealZeroAngle(y.ayanMode, s.timeMs);
    setLine(trop.current, arc(RING_TROP, eq, eq + wrap360(sun - eq), 128, 0.02));
    setLine(sid.current, arc(RING_SID, z, z + wrap360(sun - z), 128, 0.02));
    setLine(between.current, arc(RING_CONS + 0.6, eq, eq + wrap360(z - eq), 48));
    anchors.current[0]?.position.set(...worldAt(eq + wrap360(sun - eq) / 2, RING_TROP - 1));
    anchors.current[1]?.position.set(...worldAt(z + wrap360(sun - z) / 2, RING_SID + 1));
    anchors.current[2]?.position.set(...worldAt(eq + wrap360(z - eq) / 2, RING_CONS + 1.6));
  });
  return (
    <Fade on={() => inSpace(sim.current, "yLonArcs")}>
      <GLine points={blankPts(128)} color={C.sayana} width={5} glow lineRef={trop} />
      <GLine points={blankPts(128)} color={C.nirayana} width={5} glow lineRef={sid} />
      <GLine points={blankPts(48)} color={C.surya} width={3} glow lineRef={between} />
      {["y-lon-trop", "y-lon-sid", "y-lon-ayan"].map((id, i) => (
        <group key={id} ref={(g) => void (anchors.current[i] = g)}>
          <Anchor id={id} registry={registry} position={[0, 0, 0]} />
        </group>
      ))}
    </Fade>
  );
}

/* ── The Earth, its axis and precession ────────────────────────────── */

const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
/** Ecliptic (x, y, z) → world (x, z, −y). */
const Q_ECL = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2);

function Earth({ sim, year, frame, registry, glow, map }: Props & { map: THREE.Texture }) {
  const at = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const cone = useRef<THREE.Group>(null);
  const eqLine = useRef<THREE.Group>(null);
  const stLine = useRef<THREE.Group>(null);
  const ayanArc = useRef<Line2[]>([]);
  const ayanAnchor = useRef<THREE.Group>(null);
  const k = useRef({ qx: new THREE.Quaternion(), qz: new THREE.Quaternion(), q: new THREE.Quaternion(), decorative: 0 });
  useFrame((_, dt) => {
    const s = sim.current;
    const y = year.current;
    const date = new Date(s.timeMs);
    at.current?.position.set(...earthWorld(date));
    const ref = new Date(refMs(y, s.timeMs));
    const eps = obliquityAt(ref);
    const P = precessionDeg(centuriesOf(ref));
    const v = k.current;
    // Equatorial frame of `ref` → world: tilt by ε about the equinox line, turn by −P about the ecliptic pole, then ecliptic → world.
    v.q.copy(Q_ECL).multiply(v.qz.setFromAxisAngle(Z, -P * DEG)).multiply(v.qx.setFromAxisAngle(X, -eps * DEG));
    tilt.current?.quaternion.copy(v.q);
    // The true daily turn while the clock is slow enough to show it; a gentle stand-in when it would only strobe.
    if (Math.abs(s.speed) <= 14400) v.decorative = frame.current.gmst * DEG;
    else if (!s.reducedMotion) v.decorative += dt * 0.5;
    if (spin.current) spin.current.rotation.z = v.decorative;
    if (cone.current) cone.current.position.y = AXIS_LEN * Math.cos(eps * DEG);
    if (cone.current) cone.current.scale.setScalar(Math.sin(eps * DEG));
    const eq = equinoxDrawn(y, s.timeMs);
    const z = siderealZeroAngle(y.ayanMode, refMs(y, s.timeMs));
    if (eqLine.current) eqLine.current.rotation.y = eq * DEG;
    if (stLine.current) stLine.current.rotation.y = z * DEG;
    if (inSpace(s, "yAxis")) {
      setLine(ayanArc.current, arc(5, eq, eq + wrap360(z - eq), 48));
      ayanAnchor.current?.position.set(...worldAt(eq + wrap360(z - eq) / 2, 5.7));
    }
  });
  const axisLine = useMemo(() => [0, 0, -AXIS_LEN, 0, 0, AXIS_LEN], []);
  const equator = useMemo(() => sample(128, (t) => [Math.cos(t * TAU) * 2.2, Math.sin(t * TAU) * 2.2, 0]), []);
  const eclRing = useMemo(() => circle(2.8, 128), []);
  const coneRing = useMemo(() => circle(AXIS_LEN, 128), []);
  const ray = useMemo(() => [1.2, 0, 0, 7, 0, 0], []);
  return (
    <group ref={at}>
      <group ref={tilt}>
        <group ref={spin}>
          <mesh rotation-x={Math.PI / 2}>
            <sphereGeometry args={[1, 96, 64]} />
            <meshStandardMaterial map={map} roughness={0.9} metalness={0} />
          </mesh>
        </group>
        <Fade on={() => inSpace(sim.current, "yAxis", "axis")}>
          <GLine points={axisLine} color={C.axis} width={2.2} glow />
          <Dot position={[0, 0, AXIS_LEN]} color={C.axis} size={0.1} glow={glow} />
          <Anchor id="y-axis" registry={registry} position={[0, 0, AXIS_LEN + 0.4]} />
        </Fade>
        <Fade on={() => inSpace(sim.current, "yEarthRings", "celestialEquator")}>
          <GLine points={equator} color={C.equator} width={2.2} glow />
          <Anchor id="y-equator" registry={registry} position={[0, -2.2, 0]} />
        </Fade>
      </group>
      <Anchor id="y-earth" registry={registry} position={[0, -1.5, 0]} />
      <Fade on={() => inSpace(sim.current, "yEarthRings", "ecliptic")}>
        <GLine points={eclRing} color={C.ecliptic} width={2} glow />
        <Anchor id="y-ecl-ring" registry={registry} position={worldAt(70, 2.8)} />
      </Fade>
      <Fade on={() => inSpace(sim.current, "yAxis", "axis")}>
        {/* The cone the axis sweeps: a circle round the ecliptic pole, as far from it as the obliquity. */}
        <group ref={cone}>
          <GLine points={coneRing} color={C.axis} width={1.4} opacity={0.7} dashed />
        </group>
        <Anchor id="y-cone" registry={registry} position={[0, AXIS_LEN * 0.95, AXIS_LEN * 0.42]} />
        <Dot position={[0, AXIS_LEN, 0]} color={C.ecliptic} size={0.06} glow={glow} />
      </Fade>
      <Fade on={() => inSpace(sim.current, "yPoleStars")}>
        {POLE_STARS.map((st) => {
          const p = eclDir(st.lon, st.lat).map((c) => c * AXIS_LEN) as Vec3;
          return (
            <group key={st.key} position={p}>
              <Dot position={[0, 0, 0]} color={C.sun} size={0.09} glow={glow} />
              <Anchor id={`y-${st.key}`} registry={registry} position={[0, 0.25, 0]} />
            </group>
          );
        })}
      </Fade>
      <Fade on={() => inSpace(sim.current, "yAxis", "equinox")}>
        <group ref={eqLine}>
          <GLine points={ray} color={C.sayana} width={2.4} glow />
          <Anchor id="y-eq-line" registry={registry} position={[7.3, 0.3, 0]} />
        </group>
      </Fade>
      <Fade on={() => inSpace(sim.current, "yAxis", "stellar")}>
        <group ref={stLine}>
          <GLine points={ray} color={C.nirayana} width={2.4} glow />
          <Anchor id="y-st-line" registry={registry} position={[7.3, 0.3, 0]} />
        </group>
      </Fade>
      <Fade on={() => inSpace(sim.current, "yAxis")}>
        <GLine points={blankPts(48)} color={C.surya} width={2.4} glow lineRef={ayanArc} />
        <group ref={ayanAnchor}>
          <Anchor id="y-ayan-arc" registry={registry} position={[0, 0, 0]} />
        </group>
      </Fade>
    </group>
  );
}

/* ── The whole scene ───────────────────────────────────────────────── */

export function YearParts(props: Props) {
  const [sunMap, map] = useLoader(THREE.TextureLoader, [LAB_TEXTURES[0]!, LAB_TEXTURES[1]!]) as [THREE.Texture, THREE.Texture];
  const root = useRef<THREE.Group>(null);
  const once = useRef(false);
  useFrame(() => {
    if (root.current) root.current.visible = props.sim.current.space;
    if (!once.current) {
      once.current = true;
      map.colorSpace = THREE.SRGBColorSpace;
      sunMap.colorSpace = THREE.SRGBColorSpace;
      map.needsUpdate = sunMap.needsUpdate = true;
    }
  });
  const { sim, year, registry, glow } = props;
  const zv = (v: YearState["zodiacView"]) => () => year.current.zodiacView === v;
  return (
    <group ref={root}>
      <YearDriver sim={sim} year={year} />
      <Sun sim={sim} registry={registry} glow={glow} map={sunMap} />
      <Orbit sim={sim} registry={registry} />
      <SignRing sim={sim} r={RING_TROP} color={C.sayana} angle={() => equinoxDrawn(year.current, sim.current.timeMs)} layer="equinox" prefix="y-trop" labelsOn={zv("tropical")} registry={registry} />
      <SignRing
        sim={sim}
        r={RING_SID}
        color={C.nirayana}
        angle={() => siderealZeroAngle(year.current.ayanMode, refMs(year.current, sim.current.timeMs))}
        layer="stellar"
        prefix="y-sid"
        labelsOn={() => year.current.zodiacView === "sidereal" || sim.current.stage === 8}
        registry={registry}
      >
        <Fade on={() => inSpace(sim.current, "yMesha")}>
          <GLine points={arc(RING_SID, 0, 30, 48, 0.03)} color={C.nirayana} width={9} glow />
          <Anchor id="y-mesha" registry={registry} position={worldAt(15, RING_SID + 1.3)} />
        </Fade>
      </SignRing>
      <ConstellationRing sim={sim} year={year} registry={registry} />
      <RefArrow sim={sim} part="yEquinox" layer="equinox" angle={() => equinoxDrawn(year.current, sim.current.timeMs)} color={C.sayana} id="y-vernal" registry={registry} glow={glow} />
      <RefArrow sim={sim} part="yStellar" layer="stellar" angle={() => siderealZeroAngle(year.current.ayanMode, refMs(year.current, sim.current.timeMs))} color={C.nirayana} id="y-stellar" registry={registry} glow={glow} />
      <RefArrow sim={sim} part="ySurya" angle={() => suryaZeroAngle(refMs(year.current, sim.current.timeMs))} color={C.surya} id="y-ss" registry={registry} glow={glow} />
      <SightLine sim={sim} registry={registry} glow={glow} />
      <LapArcs sim={sim} year={year} glow={glow} />
      <LonArcs sim={sim} year={year} registry={registry} />
      <Earth {...props} map={map} />
    </group>
  );
}
