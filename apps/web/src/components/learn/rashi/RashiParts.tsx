/**
 * The rashi page's own parts of the shared celestial sphere: the twelve equal
 * sign slices on the ecliptic (selectable, coloured by grouping, turned by the
 * ayanamsha in the sidereal frame), degree marks, the unequal IAU
 * constellations and their star figures, the ayanamsha arc, the longitude
 * arc, the grahas, the sankranti marker and the ruling grahas. Drawn in the
 * sphere's equatorial frame (the ecliptic parts inside a group tilted by the
 * obliquity); every number comes from the domain modules.
 */
import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { illustration } from "@vedic-patro/design-tokens";
import { eclipticVec, equatorialVec, obliquityAt, wrap360, type Vec3 } from "@vedic-patro/domain/learn/celestial-sphere";
import { SKY_BODIES, ZODIAC_BELT_HALF_WIDTH, bodyAt, constellationSpans, precessToDate } from "@vedic-patro/domain/learn/sky-rotation";
import { SKY_CULTURE_STARS } from "@vedic-patro/domain/astronomy/sky3d/sky-culture";
import { GRAHA_COLOR } from "@vedic-patro/domain/astronomy/sky3d/geocentric-model";
import { RASHIS, degreeInRashi, rashiIndex } from "@vedic-patro/domain/learn/rashi-zodiac";
import { Anchor, Dot, Fade, GLine } from "../celestial-sphere/SphereScene";
import { blank, sample, setLine, shows, useDisposable } from "../celestial-sphere/sphere-kit";
import { R, SPHERE_COLORS, type LabelRegistry, type SphereFrame, type SphereSim } from "../celestial-sphere/sphere-sim";
import { CONS_COLOR, LORD_COLOR, ZODIAC_FIGURES, frameZero, groupMembers, liveAyanamsha, sliceColor, spanWidth, sunRashiNow, type RashiState } from "./rashi-sim";

const DEG = Math.PI / 180;
const HALF = ZODIAC_BELT_HALF_WIDTH;

type Props = {
  sim: MutableRefObject<SphereSim>;
  rs: MutableRefObject<RashiState>;
  frame: MutableRefObject<SphereFrame>;
  registry: LabelRegistry;
  glow: THREE.Texture;
};

/** A point in the ecliptic frame (z to the ecliptic pole), at longitude/latitude in degrees. */
const ecl = (lon: number, lat: number, r = R): Vec3 => [Math.cos(lat * DEG) * Math.cos(lon * DEG) * r, Math.cos(lat * DEG) * Math.sin(lon * DEG) * r, Math.sin(lat * DEG) * r];
const arcPts = (from: number, width: number, r: number, lat = 0, n = 48) => sample(n, (t) => ecl(from + t * width, lat, 1), r);

/* ── Geometry ──────────────────────────────────────────────────────── */

/** A slice of the band between two longitudes and two latitudes, on the sphere (ecliptic frame). */
function sliceGeometry(from: number, width: number, latLo: number, latHi: number, r = R * 0.996) {
  // SphereGeometry measures φ round +y from −x and θ from +y; turned onto +z (rotateX), longitude λ sits at φ = λ + 180°.
  const g = new THREE.SphereGeometry(r, Math.max(4, Math.round(width / 2)), 3, (from + 180) * DEG, width * DEG, (90 - latHi) * DEG, (latHi - latLo) * DEG);
  g.rotateX(Math.PI / 2);
  return g;
}

function useSlices(make: () => { geos: THREE.BufferGeometry[]; mats: THREE.MeshBasicMaterial[] }) {
  return useDisposable(() => {
    const v = make();
    return { ...v, dispose: () => (v.geos.forEach((g) => g.dispose()), v.mats.forEach((m) => m.dispose())) };
  });
}

const basic = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });

/* ── The twelve equal signs ────────────────────────────────────────── */

/** Seconds lesson 1 takes to draw the twelve slices in. */
const REVEAL_S = 3.6;

export function Signs({ sim, rs, frame, registry, glow }: Props) {
  const tilt = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const halves = useRef<(THREE.Mesh | null)[]>([]);
  const sliceGroups = useRef<(THREE.Group | null)[]>([]);
  const lordGroups = useRef<(THREE.Group | null)[]>([]);
  // One glowing edge per slice (north and south rims), lit when the slice is picked or in the chosen group.
  const rims = useMemo(() => RASHIS.map(() => ({ current: [] }) as MutableRefObject<Line2[]>), []);
  // Per slice: the northern half [0, 8°] (always) and the southern half [−8°, 0] (hidden while the constellations share the band).
  const north = useSlices(() => ({ geos: RASHIS.map((r) => sliceGeometry(r.index * 30, 30, 0, HALF)), mats: RASHIS.map(() => basic(SPHERE_COLORS.zodiacA, 0.2)) }));
  const south = useSlices(() => ({ geos: RASHIS.map((r) => sliceGeometry(r.index * 30, 30, -HALF, 0)), mats: RASHIS.map(() => basic(SPHERE_COLORS.zodiacA, 0.2)) }));
  const ticks10 = useMemo(() => {
    const out: number[] = [];
    for (let d = 0; d < 360; d += 10) {
      const big = d % 30 === 0;
      out.push(...ecl(d, big ? -HALF - 1.5 : -HALF, R * 1.002), ...ecl(d, big ? HALF : -HALF + 1.6, R * 1.002));
    }
    return out;
  }, []);
  const tickLines = useMemo(() => {
    const g = new LineSegmentsGeometry();
    g.setPositions(ticks10);
    const m = new LineMaterial({ color: new THREE.Color(SPHERE_COLORS.axis).getHex(), linewidth: 1.2, transparent: true, opacity: 0.75, depthWrite: false });
    const l = new LineSegments2(g, m);
    l.frustumCulled = false;
    return l;
  }, [ticks10]);
  useDisposable(() => ({ dispose: () => (tickLines.geometry.dispose(), tickLines.material.dispose()) }));
  const scratch = useMemo(() => new THREE.Color(), []);

  useFrame((state) => {
    const s = sim.current;
    const r = rs.current;
    const f = frame.current;
    if (tilt.current) tilt.current.rotation.x = f.eps * DEG;
    if (turn.current) turn.current.rotation.z = frameZero(s, r) * DEG;
    if (!shows(s, "signs")) return;
    // Lesson 1 draws the slices in one by one; a bare circle draws none.
    let shown = 12;
    if (r.bare) shown = 0;
    else if (r.revealFrom !== null) {
      // −1 asks for a fresh start on this clock.
      if (r.revealFrom < 0) r.revealFrom = state.clock.elapsedTime * 1000;
      shown = Math.min(12, Math.floor(((state.clock.elapsedTime * 1000 - r.revealFrom) / 1000 / REVEAL_S) * 12) + 1);
      if (shown >= 12) rs.current.revealFrom = null;
    }
    sliceGroups.current.forEach((g, k) => g && (g.visible = k < shown));
    tickLines.visible = shown > 0;
    // Lesson 4 lights the Sun's sign; elsewhere the reader's pick.
    const sel = s.stage === 4 ? sunRashiNow(s, r, f.sunLon) : r.selected;
    const members = r.grouping.kind === "none" ? null : new Set(groupMembers(r.grouping));
    const both = r.band === "both";
    for (let k = 0; k < 12; k++) {
      const on = members ? members.has(k) : sel === null || sel === k;
      const lit = members ? on : sel === k;
      const base = members ? (on ? 0.7 : 0.03) : sel === null ? (k % 2 ? 0.17 : 0.24) : on ? 0.75 : 0.06;
      const col = sliceColor(k, r.colorBy, SPHERE_COLORS.zodiacA, SPHERE_COLORS.zodiacB);
      for (const mats of [north.mats, south.mats]) {
        const m = mats[k]!;
        m.userData.base = base;
        if (typeof m.userData.col !== "string" || m.userData.col !== col) {
          m.color.copy(scratch.set(col));
          m.userData.col = col;
        }
      }
      rims[k]!.current.forEach((l, j) => {
        l.material.userData.base = lit ? (j % 2 ? 1 : 0.2) : 0;
        l.material.color.set(col);
      });
      const h = halves.current[k];
      if (h) h.visible = !both;
      const lg = lordGroups.current[k];
      if (lg) lg.scale.setScalar(members && !on ? 0.55 : 1);
    }
  });

  const pick = (e: ThreeEvent<MouseEvent>, k: number) => {
    e.stopPropagation();
    if (sim.current.stage === 4) return;
    rs.current.selected = rs.current.selected === k ? null : k;
  };

  return (
    <group ref={tilt}>
      <group ref={turn}>
        <Fade on={() => shows(sim.current, "signs") && rs.current.band !== "constellations"}>
          {RASHIS.map((r, k) => (
            <group key={r.index} ref={(g) => void (sliceGroups.current[k] = g)}>
              <mesh geometry={north.geos[k]} material={north.mats[k]} onClick={(e) => pick(e, k)} />
              <mesh ref={(m) => void (halves.current[k] = m)} geometry={south.geos[k]} material={south.mats[k]} onClick={(e) => pick(e, k)} />
              <Anchor id={`rsign-${k}`} registry={registry} position={ecl(k * 30 + 15, 3.5, R * 1.01)} />
            </group>
          ))}
          <primitive object={tickLines} />
          {RASHIS.map((r, k) => (
            <group key={r.index}>
              <GLine points={arcPts(k * 30, 30, R * 1.006, HALF, 24)} color={illustration.amber92} width={3} lineRef={rims[k]} glow />
            </group>
          ))}
        </Fade>
        <Fade on={() => shows(sim.current, "degrees") && rs.current.band !== "constellations" && !rs.current.bare}>
          {RASHIS.map((r) => (
            <Anchor key={r.index} id={`deg-${r.index}`} registry={registry} position={ecl(r.index * 30, -HALF - 3.5, R * 1.01)} />
          ))}
        </Fade>
        <Fade on={() => shows(sim.current, "lords")}>
          {RASHIS.map((r, k) => (
            <group key={r.index} ref={(g) => void (lordGroups.current[k] = g)} position={ecl(k * 30 + 15, -3.5, R * 1.004)}>
              <Dot position={[0, 0, 0]} color={LORD_COLOR(r.lord)} size={0.13} glow={glow} />
              <Anchor id={`lord-${k}`} registry={registry} position={[0, 0, 0]} />
            </group>
          ))}
        </Fade>
      </group>
    </group>
  );
}

/* ── The IAU constellations ────────────────────────────────────────── */

/** Boundaries moved to today's equinox once (decades of precession are invisible here). */
const EPOCH = new Date();
const SPANS = constellationSpans(EPOCH);
const onSphere = (ra: number, dec: number, r: number): Vec3 => {
  const p = precessToDate(ra, dec, EPOCH, obliquityAt(EPOCH));
  return equatorialVec(p.ra, p.dec).map((c) => c * r) as Vec3;
};

export function Constellations({ sim, rs, frame, registry, glow }: Props) {
  const tilt = useRef<THREE.Group>(null);
  const aloneHalf = useRef<(THREE.Mesh | null)[]>([]);
  const band = useSlices(() => ({
    geos: SPANS.flatMap((s) => [sliceGeometry(s.from, spanWidth(s), -HALF, 0, R * 0.993), sliceGeometry(s.from, spanWidth(s), 0, HALF, R * 0.993)]),
    mats: SPANS.flatMap((_, k) => [basic(k % 2 ? SPHERE_COLORS.zodiacB : CONS_COLOR, 0.22), basic(k % 2 ? SPHERE_COLORS.zodiacB : CONS_COLOR, 0.22)]),
  }));
  const ticks = useMemo(() => SPANS.flatMap((s) => [...ecl(s.from, -HALF - 1.5, R * 1.002), ...ecl(s.from, HALF, R * 1.002)]), []);
  const figures = useMemo(() => {
    const segs: number[] = [];
    const pts: number[] = [];
    for (const fig of ZODIAC_FIGURES) {
      const ps = fig.hips.map((h) => {
        const st = SKY_CULTURE_STARS[h]!;
        return onSphere(st.ra, st.dec, R * 0.99);
      });
      for (const [i, j] of fig.links) segs.push(...ps[i]!, ...ps[j]!);
      for (const p of ps) pts.push(...p);
    }
    const g = new LineSegmentsGeometry();
    g.setPositions(segs);
    const lines = new LineSegments2(g, new LineMaterial({ color: new THREE.Color(SPHERE_COLORS.grid).getHex(), linewidth: 1.1, transparent: true, opacity: 0.6, depthWrite: false }));
    lines.frustumCulled = false;
    const stars = new THREE.BufferGeometry();
    stars.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const tickG = new LineSegmentsGeometry();
    tickG.setPositions(ticks);
    const tickL = new LineSegments2(tickG, new LineMaterial({ color: new THREE.Color(CONS_COLOR).getHex(), linewidth: 1.4, transparent: true, opacity: 0.85, depthWrite: false }));
    tickL.frustumCulled = false;
    return { lines, stars, tickL };
  }, [ticks]);
  useDisposable(() => ({
    dispose: () => {
      for (const l of [figures.lines, figures.tickL]) {
        l.geometry.dispose();
        l.material.dispose();
      }
      figures.stars.dispose();
    },
  }));
  useFrame(() => {
    if (tilt.current) tilt.current.rotation.x = frame.current.eps * DEG;
    const alone = rs.current.band === "constellations";
    aloneHalf.current.forEach((m) => m && (m.visible = alone));
  });
  const on = () => shows(sim.current, "constellations") && rs.current.band !== "signs";
  return (
    <>
      <Fade on={on}>
        <primitive object={figures.lines} />
        <points geometry={figures.stars}>
          <pointsMaterial map={glow} color={illustration.amber92} size={0.17} sizeAttenuation transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </points>
      </Fade>
      <group ref={tilt}>
        <Fade on={on}>
          {SPANS.map((s, k) => (
            <group key={s.key}>
              <mesh geometry={band.geos[k * 2]} material={band.mats[k * 2]} />
              <mesh ref={(m) => void (aloneHalf.current[k] = m)} geometry={band.geos[k * 2 + 1]} material={band.mats[k * 2 + 1]} />
              <Anchor id={`cons-${s.key}`} registry={registry} position={ecl(s.from + spanWidth(s) / 2, k % 2 ? -4 : -6.5, R * 1.01)} />
            </group>
          ))}
          <primitive object={figures.tickL} />
        </Fade>
      </group>
    </>
  );
}

/* ── Arcs: the ayanamsha and the Sun's longitude ───────────────────── */

const ARC_N = 96;

export function Arcs({ sim, rs, frame, registry, glow }: Props) {
  const tilt = useRef<THREE.Group>(null);
  const ayan = useRef<Line2[]>([]);
  const coord = useRef<Line2[]>([]);
  const ayanMid = useRef<THREE.Group>(null);
  const zeroDot = useRef<THREE.Group>(null);
  const coordMid = useRef<THREE.Group>(null);
  const drawn = useRef({ ayan: NaN, from: NaN, to: NaN });
  useFrame(() => {
    const s = sim.current;
    const f = frame.current;
    if (tilt.current) tilt.current.rotation.x = f.eps * DEG;
    const d = drawn.current;
    const a = liveAyanamsha(rs.current.ayanMode, s.timeMs);
    if (!(Math.abs(a - d.ayan) <= 1e-4)) {
      d.ayan = a;
      setLine(ayan.current, arcPts(0, a, R * 1.02, -HALF - 1, ARC_N));
      ayanMid.current?.position.set(...ecl(a / 2, -HALF - 3.5, R * 1.02));
      zeroDot.current?.position.set(...ecl(a, 0, R));
    }
    const zero = frameZero(s, rs.current);
    const to = wrap360(f.sunLon - zero);
    if (Math.abs(to - d.to) > 0.02 || zero !== d.from) {
      d.from = zero;
      d.to = to;
      setLine(coord.current, arcPts(zero, to, R * 1.035, 0, ARC_N));
      coordMid.current?.position.set(...ecl(zero + to / 2, 2.5, R * 1.04));
    }
  });
  return (
    <group ref={tilt}>
      <Fade on={() => shows(sim.current, "ayanArc") && sim.current.zodiac === "sidereal"}>
        <GLine points={blank(ARC_N)} color={SPHERE_COLORS.marker} width={2.6} lineRef={ayan} glow />
        <group ref={ayanMid}>
          <Anchor id="ayanArc" registry={registry} position={[0, 0, 0]} />
        </group>
        <group ref={zeroDot}>
          <Dot position={[0, 0, 0]} color={SPHERE_COLORS.marker} size={0.11} glow={glow} />
          <Anchor id="sidZero" registry={registry} position={[0, 0, 0.35]} />
        </group>
      </Fade>
      <Fade on={() => shows(sim.current, "coordArc") && (rs.current.use === "coord" || rs.current.use === "sankranti")}>
        <GLine points={blank(ARC_N)} color={illustration.amber92} width={3} lineRef={coord} glow />
        <group ref={coordMid}>
          <Anchor id="coordArc" registry={registry} position={[0, 0, 0]} />
        </group>
      </Fade>
    </group>
  );
}

/* ── The sankranti marker ──────────────────────────────────────────── */

export function Sankranti({ sim, rs, frame, registry }: Omit<Props, "glow">) {
  const tilt = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const s = sim.current;
    const f = frame.current;
    if (tilt.current) tilt.current.rotation.x = f.eps * DEG;
    const zero = frameZero(s, rs.current);
    const sid = f.sunLon - zero;
    const k = rashiIndex(sid);
    ring.current?.position.set(...ecl(zero + k * 30, 0, R));
    // Just after a crossing the ring swells, then settles.
    const age = degreeInRashi(sid);
    const pulse = age < 4 ? 1.9 - age * 0.22 : 1 + (s.reducedMotion ? 0 : Math.sin(clock.elapsedTime * 2.5) * 0.06);
    ring.current?.scale.setScalar(pulse);
    // Stand the ring across the ecliptic, facing outward along the boundary's direction.
    if (ring.current) ring.current.rotation.z = (zero + k * 30) * DEG;
  });
  return (
    <group ref={tilt}>
      <Fade on={() => shows(sim.current, "sankranti") && sim.current.zodiac === "sidereal"}>
        <group ref={ring}>
          <mesh rotation-y={Math.PI / 2}>
            <torusGeometry args={[0.32, 0.035, 8, 40]} />
            <meshBasicMaterial color={SPHERE_COLORS.marker} transparent opacity={0.95} />
          </mesh>
          <Anchor id="sankranti" registry={registry} position={[0, 0, 0]} />
        </group>
      </Fade>
    </group>
  );
}

/* ── The grahas, for the kundali / gochar / muhurta demos ──────────── */

const GRAHA_SIZE: Record<(typeof SKY_BODIES)[number], number> = { sun: 0.22, moon: 0.17, mercury: 0.08, venus: 0.11, mars: 0.095, jupiter: 0.13, saturn: 0.115 };

export function Grahas({ sim, rs, frame, registry, glow }: Props) {
  const groups = useRef<Partial<Record<string, THREE.Group | null>>>({});
  useFrame(() => {
    const s = sim.current;
    if (!shows(s, "grahas")) return;
    const date = new Date(s.timeMs);
    const muhurta = rs.current.use === "muhurta";
    for (const k of SKY_BODIES) {
      const g = groups.current[k];
      if (!g) continue;
      g.visible = !muhurta || k === "moon" || k === "sun";
      const p = bodyAt(k, date);
      g.position.set(...(eclipticVec(p.lon, p.lat, frame.current.eps).map((c) => c * R * 0.975) as Vec3));
    }
  });
  return (
    <Fade on={() => shows(sim.current, "grahas") && ["kundali", "gochar", "muhurta"].includes(rs.current.use)}>
      {SKY_BODIES.filter((k) => k !== "sun").map((k) => (
        <group key={k} ref={(g) => void (groups.current[k] = g)}>
          <mesh>
            <sphereGeometry args={[GRAHA_SIZE[k], 24, 18]} />
            <meshBasicMaterial color={GRAHA_COLOR[k]} />
          </mesh>
          <sprite scale={GRAHA_SIZE[k] * 6}>
            <spriteMaterial map={glow} color={GRAHA_COLOR[k]} transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
          <Anchor id={`graha-${k}`} registry={registry} position={[0, 0, 0]} />
        </group>
      ))}
    </Fade>
  );
}

/** Every part this page adds, for the viewport's scene slot. */
export function RashiParts(props: Props) {
  return (
    <>
      <Constellations {...props} />
      <Signs {...props} />
      <Arcs {...props} />
      <Sankranti sim={props.sim} rs={props.rs} frame={props.frame} registry={props.registry} />
      <Grahas {...props} />
    </>
  );
}
