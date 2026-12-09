/**
 * The sky-rotation page's own parts of the shared celestial sphere: star
 * figures, the 15°-per-hour demo, the diurnal circles by latitude, the zodiac
 * belt (equal signs or unequal constellations), and the Sun, Moon and planets
 * with their trails and orbital planes. Drawn inside the sphere's equatorial
 * frame; every position comes from the domain modules, none is computed here.
 */
import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { illustration } from "@vedic-patro/design-tokens";
import { eclipticVec, equatorialVec, obliquityAt, wrap360, type Vec3 } from "@vedic-patro/domain/learn/celestial-sphere";
import { SPHERE_STARS } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import {
  SKY_BODIES,
  TRAIL_DAYS,
  ZODIAC_BELT_HALF_WIDTH,
  bodyAt,
  bodyTrail,
  constellationSpans,
  orbitPlane,
  precessToDate,
  skyTurnDeg,
  starClass,
  type SkyBody,
} from "@vedic-patro/domain/learn/sky-rotation";
import { SKY_CULTURE_STARS } from "@vedic-patro/domain/astronomy/sky3d/sky-culture";
import { Anchor, Dot, Fade, GLine } from "../celestial-sphere/SphereScene";
import { blank, sample, setLine, shows, useDisposable } from "../celestial-sphere/sphere-kit";
import { R, SPHERE_COLORS, type LabelRegistry, type SphereFrame, type SphereSim } from "../celestial-sphere/sphere-sim";
import { CLASS_COLOR, ROT_FIGURES, bodyColor, type RotState } from "./rot-sim";

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

type Props = {
  sim: MutableRefObject<SphereSim>;
  rot: MutableRefObject<RotState>;
  frame: MutableRefObject<SphereFrame>;
  registry: LabelRegistry;
  glow: THREE.Texture;
};


/** The figures are J2000; moved once to today's equator (a few centuries' drift would be visible, decades' is not). */
const EPOCH = new Date();
const EPOCH_EPS = obliquityAt(EPOCH);
const onSphere = (ra: number, dec: number, r: number): Vec3 => {
  const p = precessToDate(ra, dec, EPOCH, EPOCH_EPS);
  return equatorialVec(p.ra, p.dec).map((c) => c * r) as Vec3;
};


/* ── Star figures ──────────────────────────────────────────────────── */

export function Constellations({ sim, registry, glow }: Omit<Props, "rot" | "frame">) {
  const { lines, bright, faint, centres } = useMemo(() => {
    const segs: number[] = [];
    const b: number[] = [];
    const f: number[] = [];
    const centres: { key: string; at: Vec3 }[] = [];
    for (const fig of ROT_FIGURES) {
      const pts = fig.hips.map((h) => {
        const st = SKY_CULTURE_STARS[h]!;
        return { p: onSphere(st.ra, st.dec, R * 0.992), mag: st.mag };
      });
      for (const [i, j] of fig.links) segs.push(...pts[i]!.p, ...pts[j]!.p);
      for (const { p, mag } of pts) (mag < 2.6 ? b : f).push(...p);
      const c = pts.reduce((a, { p }) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]] as Vec3, [0, 0, 0] as Vec3);
      const len = Math.hypot(...c) || 1;
      centres.push({ key: fig.en, at: c.map((x) => (x / len) * R * 0.99) as Vec3 });
    }
    const g = new LineSegmentsGeometry();
    g.setPositions(segs);
    const m = new LineMaterial({ color: new THREE.Color(SPHERE_COLORS.grid).getHex(), linewidth: 1.1, transparent: true, opacity: 0.55, depthWrite: false });
    const lines = new LineSegments2(g, m);
    lines.frustumCulled = false;
    const pg = (arr: number[]) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
      return geo;
    };
    return { lines, bright: pg(b), faint: pg(f), centres };
  }, []);
  useDisposable(() => ({ dispose: () => (lines.geometry.dispose(), lines.material.dispose(), bright.dispose(), faint.dispose()) }));
  return (
    <Fade on={() => shows(sim.current, "constellations", "constellations")}>
      <primitive object={lines} />
      <points geometry={bright}>
        <pointsMaterial map={glow} color={illustration.amber92} size={0.2} sizeAttenuation transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <points geometry={faint}>
        <pointsMaterial map={glow} color={illustration.sky91} size={0.12} sizeAttenuation transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      {centres.map((c) => (
        <Anchor key={c.key} id={`fig-${c.key}`} registry={registry} position={c.at} />
      ))}
    </Fade>
  );
}

/* ── 15° per hour ──────────────────────────────────────────────────── */

const ARC = 160;

export function DemoStar({ sim, rot, registry, glow }: Omit<Props, "frame">) {
  const star = useRef<THREE.Group>(null);
  const ghost = useRef<THREE.Group>(null);
  const mid = useRef<THREE.Group>(null);
  const arc = useRef<Line2[]>([]);
  const circle = useRef<Line2[]>([]);
  const drawn = useRef({ key: "", turn: NaN });
  useFrame(() => {
    const s = sim.current;
    const r = rot.current;
    if (!shows(s, "demoStar")) return;
    // The demo runs a day at a time; going back before its start, or past a day, starts it again from now.
    const elapsed = s.timeMs - r.demoStartMs;
    if (s.stage === 2 && (elapsed < 0 || elapsed > 24 * 3600000 + 1)) rot.current.demoStartMs = s.timeMs;
    const st = SPHERE_STARS.find((x) => x.key === r.starKey) ?? SPHERE_STARS[0]!;
    const turn = skyTurnDeg(rot.current.demoStartMs, s.timeMs);
    const shown = ((turn % 360) + 360) % 360;
    const d = drawn.current;
    if (d.key !== st.key) {
      d.key = st.key;
      d.turn = NaN;
      star.current?.position.set(...(equatorialVec(st.ra, st.dec).map((c) => c * R) as Vec3));
      setLine(circle.current, sample(ARC, (t) => equatorialVec(t * 360, st.dec), R * 1.002));
    }
    if (Math.abs(shown - d.turn) < 0.01) return;
    d.turn = shown;
    // The start is fixed to the local sky: the same hour angle, so ΔLST further east in RA.
    ghost.current?.position.set(...(equatorialVec(st.ra + shown, st.dec).map((c) => c * R) as Vec3));
    mid.current?.position.set(...(equatorialVec(st.ra + shown / 2, st.dec).map((c) => c * R * 1.04) as Vec3));
    setLine(arc.current, sample(ARC, (t) => equatorialVec(st.ra + t * shown, st.dec), R * 1.004));
  });
  return (
    <Fade on={() => shows(sim.current, "demoStar")}>
      <GLine points={blank(ARC)} color={SPHERE_COLORS.marker} width={1} opacity={0.35} lineRef={circle} />
      <GLine points={blank(ARC)} color={SPHERE_COLORS.marker} width={3.4} lineRef={arc} glow />
      <group ref={star}>
        <Dot position={[0, 0, 0]} color={SPHERE_COLORS.marker} size={0.12} glow={glow} />
        <Anchor id="demoStar" registry={registry} position={[0, 0, 0]} />
      </group>
      <group ref={ghost}>
        <mesh>
          <torusGeometry args={[0.16, 0.025, 8, 32]} />
          <meshBasicMaterial color={SPHERE_COLORS.marker} transparent opacity={0.9} />
        </mesh>
        <Anchor id="demoStart" registry={registry} position={[0, 0, 0]} />
      </group>
      <group ref={mid}>
        <Anchor id="demoArc" registry={registry} position={[0, 0, 0]} />
      </group>
    </Fade>
  );
}

/* ── Circumpolar, rising and setting, never rising ─────────────────── */

const DIURNAL_DECS = [-85, -75, -65, -55, -45, -35, -25, -15, -5, 5, 15, 25, 35, 45, 55, 65, 75, 85];

export function Diurnal({ sim, registry }: Omit<Props, "rot" | "frame" | "glow">) {
  const refs = useMemo(() => DIURNAL_DECS.map(() => ({ current: [] }) as MutableRefObject<Line2[]>), []);
  const limit = useRef<Line2[]>([]);
  const limitAnchor = useRef<THREE.Group>(null);
  const seen = useRef(NaN);
  useFrame(() => {
    const lat = sim.current.lat;
    if (lat === seen.current) return;
    seen.current = lat;
    DIURNAL_DECS.forEach((dec, i) => {
      const c = CLASS_COLOR[starClass(dec, lat)];
      refs[i]!.current.forEach((l) => l.material.color.set(c));
    });
    // The edge of the never-setting cap: declination 90° − |φ| on the side of the visible pole.
    const dec = lat >= 0 ? 90 - lat : -(90 + lat);
    setLine(limit.current, sample(192, (t) => equatorialVec(t * 360, dec), R * 1.003));
    limitAnchor.current?.position.set(...(equatorialVec(200, dec).map((c) => c * R * 1.03) as Vec3));
  });
  return (
    <Fade on={() => shows(sim.current, "diurnal")}>
      {DIURNAL_DECS.map((dec, i) => (
        <GLine key={dec} points={sample(160, (t) => equatorialVec(t * 360, dec), R * 0.998)} color={CLASS_COLOR.risesSets} width={1.3} opacity={0.75} lineRef={refs[i]} />
      ))}
      <GLine points={blank(192)} color={CLASS_COLOR.circumpolar} width={2.6} lineRef={limit} />
      <group ref={limitAnchor}>
        <Anchor id="cpLimit" registry={registry} position={[0, 0, 0]} />
      </group>
    </Fade>
  );
}

/* ── The zodiac belt ───────────────────────────────────────────────── */

/** A slice of the belt between two ecliptic longitudes, in the ecliptic frame (z to the ecliptic pole). */
function BeltSlice({ from, width, color, opacity }: { from: number; width: number; color: string; opacity: number }) {
  const half = ZODIAC_BELT_HALF_WIDTH * DEG;
  return (
    // SphereGeometry measures φ round +y from −x; turned onto +z, longitude λ sits at φ = λ + 180°.
    <mesh rotation-x={Math.PI / 2}>
      <sphereGeometry args={[R * 0.996, Math.max(4, Math.round(width / 2)), 4, (from + 180) * DEG, width * DEG, Math.PI / 2 - half, 2 * half]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

const ecl = (lon: number, lat: number, r = R): Vec3 => [Math.cos(lat * DEG) * Math.cos(lon * DEG) * r, Math.cos(lat * DEG) * Math.sin(lon * DEG) * r, Math.sin(lat * DEG) * r];
const SPANS = constellationSpans(EPOCH);
const spanWidth = (s: { from: number; to: number }) => wrap360(s.to - s.from);

export function ZodiacBelt({ sim, rot, frame, registry }: Omit<Props, "glow">) {
  const group = useRef<THREE.Group>(null);
  const signs = useRef<THREE.Group>(null);
  useFrame(() => {
    const f = frame.current;
    if (group.current) group.current.rotation.x = f.eps * DEG;
    if (signs.current) signs.current.rotation.z = (sim.current.zodiac === "sidereal" ? f.ayanamsha : 0) * DEG;
  });
  const edges = useMemo(() => [1, -1].map((k) => sample(192, (t) => ecl(t * 360, k * ZODIAC_BELT_HALF_WIDTH))), []);
  const tick = (lon: number) => [...ecl(lon, -ZODIAC_BELT_HALF_WIDTH), ...ecl(lon, ZODIAC_BELT_HALF_WIDTH)];
  const on = (view: RotState["zodiacView"]) => () => shows(sim.current, "belt", "zodiacBelt") && rot.current.zodiacView === view;
  return (
    <group ref={group}>
      <Fade on={() => shows(sim.current, "belt", "zodiacBelt")}>
        {edges.map((p, i) => (
          <GLine key={i} points={p} color={SPHERE_COLORS.ecliptic} width={1} opacity={0.45} />
        ))}
        <Anchor id="belt" registry={registry} position={ecl(250, ZODIAC_BELT_HALF_WIDTH + 2)} />
      </Fade>
      <Fade on={on("signs")}>
        <group ref={signs}>
          {Array.from({ length: 12 }, (_, k) => (
            <group key={k}>
              <BeltSlice from={k * 30} width={30} color={k % 2 ? SPHERE_COLORS.zodiacB : SPHERE_COLORS.zodiacA} opacity={0.16} />
              <GLine points={tick(k * 30)} color={SPHERE_COLORS.axis} width={1.2} opacity={0.7} />
              <Anchor id={`rsign-${k}`} registry={registry} position={ecl(k * 30 + 15, 0)} />
            </group>
          ))}
        </group>
      </Fade>
      <Fade on={on("constellations")}>
        {SPANS.map((s, k) => (
          <group key={s.key}>
            <BeltSlice from={s.from} width={spanWidth(s)} color={k % 2 ? SPHERE_COLORS.zodiacB : illustration.pink70} opacity={0.16} />
            <GLine points={tick(s.from)} color={SPHERE_COLORS.axis} width={1.2} opacity={0.7} />
            <Anchor id={`cons-${s.key}`} registry={registry} position={ecl(s.from + spanWidth(s) / 2, k % 2 ? -4 : 4, R)} />
          </group>
        ))}
      </Fade>
    </group>
  );
}

/* ── Sun, Moon and planets ─────────────────────────────────────────── */

const TRAIL_N = 240;
const BODY_SIZE: Record<SkyBody, number> = { sun: 0.24, moon: 0.17, mercury: 0.07, venus: 0.1, mars: 0.085, jupiter: 0.12, saturn: 0.105 };

/** A trail whose positions and colours are rewritten in place. */
function makeTrail(): Line2 {
  const g = new LineGeometry();
  g.setPositions(new Array((TRAIL_N + 1) * 3).fill(0));
  g.setColors(new Array((TRAIL_N + 1) * 3).fill(1));
  const m = new LineMaterial({ vertexColors: true, linewidth: 1.8, transparent: true, opacity: 0.9, depthWrite: false });
  const l = new Line2(g, m);
  l.frustumCulled = false;
  return l;
}

function writeTrail(l: Line2, pos: number[], col: number[]) {
  for (const [name, src] of [
    ["instanceStart", pos],
    ["instanceColorStart", col],
  ] as const) {
    const attr = l.geometry.attributes[name] as THREE.InterleavedBufferAttribute;
    const arr = attr.data.array as Float32Array;
    for (let i = 0; i < TRAIL_N; i++) for (let k = 0; k < 6; k++) arr[i * 6 + k] = src[i * 3 + k]!;
    attr.data.needsUpdate = true;
  }
  l.geometry.computeBoundingSphere();
}

export function Bodies({ sim, rot, frame, registry, glow }: Props) {
  const groups = useRef<Partial<Record<SkyBody, THREE.Group | null>>>({});
  const halo = useRef<THREE.Sprite>(null);
  const trails = useMemo(() => Object.fromEntries(SKY_BODIES.map((k) => [k, makeTrail()])) as Record<SkyBody, Line2>, []);
  useDisposable(() => ({ dispose: () => Object.values(trails).forEach((l) => (l.geometry.dispose(), l.material.dispose())) }));
  const orbitGroup = useRef<THREE.Group>(null);
  const orbitRefs = useMemo(() => Object.fromEntries(SKY_BODIES.map((k) => [k, { current: [] } as MutableRefObject<Line2[]>])) as Record<SkyBody, MutableRefObject<Line2[]>>, []);
  const orbitWrap = useRef<Partial<Record<SkyBody, THREE.Group | null>>>({});
  const built = useRef({ version: -1, center: 0, day: NaN, selected: "" as string });
  const scratch = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const s = sim.current;
    const r = rot.current;
    const f = frame.current;
    if (!shows(s, "bodies")) return;
    const date = new Date(s.timeMs);
    for (const k of SKY_BODIES) {
      const g = groups.current[k];
      if (!g) continue;
      g.visible = r.bodies[k];
      const p = bodyAt(k, date);
      g.position.set(...(eclipticVec(p.lon, p.lat, f.eps).map((c) => c * R * 0.97) as Vec3));
      if (k === r.selected && halo.current) halo.current.position.copy(g.position);
    }
    // Trails: rebuilt when a body is switched, or the clock has drifted a quarter of a trail from their centre.
    const b = built.current;
    const days = r.trailDays;
    const drift = Math.abs(s.timeMs - b.center) / 86400000;
    const minSpan = Math.min(...SKY_BODIES.filter((k) => r.bodies[k]).map((k) => days ?? TRAIL_DAYS[k]));
    if (b.version !== r.trailVersion || b.selected !== r.selected || drift > Math.max(0.5, minSpan / 4)) {
      b.version = r.trailVersion;
      b.selected = r.selected;
      b.center = days !== null ? r.trailCenterMs : s.timeMs;
      const center = new Date(b.center);
      for (const k of SKY_BODIES) {
        const l = trails[k];
        l.visible = r.bodies[k];
        if (!l.visible) continue;
        const pts = bodyTrail(k, center, days ?? TRAIL_DAYS[k], TRAIL_N);
        const pos: number[] = [];
        const col: number[] = [];
        // The selected body's path is bright; the others stay as faint context.
        const dim = k === r.selected ? 1 : 0.3;
        const base = new THREE.Color(bodyColor(k)).multiplyScalar(dim);
        const retro = new THREE.Color(SPHERE_COLORS.lagna).multiplyScalar(dim);
        for (const p of pts) {
          pos.push(...eclipticVec(p.lon, p.lat, f.eps).map((c) => c * R * 0.968));
          scratch.copy(p.retrograde ? retro : base);
          col.push(scratch.r, scratch.g, scratch.b);
        }
        writeTrail(l, pos, col);
      }
    }
    // Orbital planes: the node moves (the Moon's by 19° a year), so redrawn once a simulated day.
    const day = Math.floor(s.timeMs / 86400000);
    if (orbitGroup.current) orbitGroup.current.rotation.x = f.eps * DEG;
    if (day !== b.day) {
      b.day = day;
      for (const k of SKY_BODIES) {
        if (k === "sun") continue;
        const { node, incl } = orbitPlane(k, date);
        const n = node * DEG;
        const i = incl * DEG;
        setLine(
          orbitRefs[k].current,
          sample(192, (t) => {
            const u = t * TAU;
            return [Math.cos(u) * Math.cos(n) - Math.sin(u) * Math.cos(i) * Math.sin(n), Math.cos(u) * Math.sin(n) + Math.sin(u) * Math.cos(i) * Math.cos(n), Math.sin(u) * Math.sin(i)];
          }, R * 0.985),
        );
      }
    }
    for (const k of SKY_BODIES) {
      const w = orbitWrap.current[k];
      if (w) w.visible = r.bodies[k];
    }
  });
  const select = (e: ThreeEvent<MouseEvent>, k: SkyBody) => {
    e.stopPropagation();
    rot.current.selected = k;
  };
  return (
    <>
      <Fade on={() => shows(sim.current, "bodies")}>
        {SKY_BODIES.map((k) => (
          <group key={k} ref={(g) => void (groups.current[k] = g)}>
            <mesh onClick={(e) => select(e, k)}>
              <sphereGeometry args={[BODY_SIZE[k], 24, 18]} />
              {k === "moon" ? <meshStandardMaterial color={illustration.sky91b} roughness={1} /> : <meshBasicMaterial color={bodyColor(k)} />}
            </mesh>
            {k !== "moon" ? (
              <sprite scale={BODY_SIZE[k] * (k === "sun" ? 9 : 6)}>
                <spriteMaterial map={glow} color={bodyColor(k)} transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
              </sprite>
            ) : null}
            {/* A larger invisible target: small planets are hard to tap. */}
            <mesh onClick={(e) => select(e, k)}>
              <sphereGeometry args={[0.38, 8, 6]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
            <Anchor id={`body-${k}`} registry={registry} position={[0, 0, 0]} />
          </group>
        ))}
        <sprite ref={halo} scale={0.9}>
          <spriteMaterial map={glow} color={illustration.sky91} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </Fade>
      <Fade on={() => shows(sim.current, "bodies", "trails")}>
        {SKY_BODIES.map((k) => (
          <primitive key={k} object={trails[k]} />
        ))}
      </Fade>
      <Fade on={() => shows(sim.current, "bodies", "orbits")}>
        <group ref={orbitGroup}>
          {SKY_BODIES.filter((k) => k !== "sun").map((k) => (
            <group key={k} ref={(g) => void (orbitWrap.current[k] = g)}>
              <GLine points={blank(192)} color={bodyColor(k)} width={1.2} opacity={0.6} lineRef={orbitRefs[k]} />
            </group>
          ))}
        </group>
      </Fade>
    </>
  );
}

/** Every part this page adds, for the viewport's scene slot. */
export function RotParts(props: Props) {
  return (
    <>
      <Constellations sim={props.sim} registry={props.registry} glow={props.glow} />
      <DemoStar {...props} />
      <Diurnal sim={props.sim} registry={props.registry} />
      <ZodiacBelt sim={props.sim} rot={props.rot} frame={props.frame} registry={props.registry} />
      <Bodies {...props} />
    </>
  );
}

