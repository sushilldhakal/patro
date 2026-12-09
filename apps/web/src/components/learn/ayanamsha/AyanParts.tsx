/**
 * The sidereal-vs-tropical page's geocentric parts of the shared celestial
 * sphere: one ecliptic carrying two longitude scales (tropical from the
 * equinox, sidereal from the convention's stellar zero, turned by the
 * ayanamsha), the arc between the zeros, the Sun, Moon and planets at their
 * one real place, and the chosen body's longitude on each scale. Drawn in the
 * sphere's equatorial frame with the ecliptic parts in a group tilted by the
 * obliquity; every number comes from @vedic-patro/domain.
 */
import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { Line2 } from "three/examples/jsm/lines/Line2.js";
import { SKY_BODIES, type SkyBody } from "@vedic-patro/domain/learn/ayanamsha-lab";
import { wrap360, type Vec3 } from "@vedic-patro/domain/learn/celestial-sphere";
import { bodyAt } from "@vedic-patro/domain/learn/sky-rotation";
import { GRAHA_COLOR } from "@vedic-patro/domain/astronomy/sky3d/geocentric-model";
import { Anchor, Dot, Fade, GLine } from "../celestial-sphere/SphereScene";
import { blank, sample, setLine, shows } from "../celestial-sphere/sphere-kit";
import { R, type LabelRegistry, type SphereFrame, type SphereSim } from "../celestial-sphere/sphere-sim";
import { AYAN_COLORS as C, liveAyanamsha, type AyanState } from "./ayan-sim";

const DEG = Math.PI / 180;
/** Radii of the two scales: tropical just outside the sphere, sidereal just inside, both in the ecliptic plane. */
const R_TROP = R * 1.1;
const R_SID = R * 0.9;
const R_BODY = R * 0.985;

type Props = {
  sim: MutableRefObject<SphereSim>;
  as: MutableRefObject<AyanState>;
  frame: MutableRefObject<SphereFrame>;
  registry: LabelRegistry;
  glow: THREE.Texture;
};

/** A point in the ecliptic frame (z to the ecliptic pole). */
const ecl = (lon: number, lat: number, r: number): Vec3 => [Math.cos(lat * DEG) * Math.cos(lon * DEG) * r, Math.cos(lat * DEG) * Math.sin(lon * DEG) * r, Math.sin(lat * DEG) * r];
const arcPts = (from: number, width: number, r: number, lat = 0, n = 96) => sample(n, (t) => ecl(from + t * width, lat, 1), r);
const ARC_N = 120;

/** One 0–360° scale: a ring, a tick every 10° (long every 30°), a heavy zero mark and sign-label anchors. */
function Scale({ r, color, prefix, part, layer, registry, glow }: { r: number; color: string; prefix: string; part: () => boolean; layer: () => boolean; registry: LabelRegistry; glow: THREE.Texture }) {
  const ring = useMemo(() => arcPts(0, 360, r, 0, 240), [r]);
  const ticks = useMemo(() => {
    const out: number[][] = [];
    for (let d = 10; d < 360; d += 10) {
      const big = d % 30 === 0;
      const h = big ? 0.26 : 0.12;
      out.push([...ecl(d, 0, r - h), ...ecl(d, 0, r + h)]);
    }
    return out;
  }, [r]);
  const zero = useMemo(() => [...ecl(0, -2.6, r), ...ecl(0, 2.6, r)], [r]);
  return (
    <Fade on={() => part() && layer()}>
      <GLine points={ring} color={color} width={2} opacity={0.9} glow />
      {ticks.map((p, k) => (
        <GLine key={k} points={p} color={color} width={(k + 1) % 3 === 2 ? 2 : 1.1} opacity={0.75} />
      ))}
      <GLine points={zero} color={color} width={4} glow />
      <Dot position={ecl(0, 0, r)} color={color} size={0.12} glow={glow} />
      <Anchor id={`${prefix}-zero`} registry={registry} position={ecl(0, r > R ? 5 : -5, r)} />
      {Array.from({ length: 12 }, (_, k) => (
        <Anchor key={k} id={`${prefix}-${k}`} registry={registry} position={ecl(k * 30 + 15, 0, r > R ? r + 0.55 : r - 0.55)} />
      ))}
    </Fade>
  );
}

function Rings({ sim, as, frame, registry, glow }: Props) {
  const tilt = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const arc = useRef<Line2[]>([]);
  const arcMid = useRef<THREE.Group>(null);
  const drawn = useRef(Number.NaN);
  useFrame(() => {
    const s = sim.current;
    if (tilt.current) tilt.current.rotation.x = frame.current.eps * DEG;
    const a = liveAyanamsha(as.current.mode, s.timeMs);
    if (turn.current) turn.current.rotation.z = a * DEG;
    if (shows(s, "aArc") && !(Math.abs(a - drawn.current) < 1e-5)) {
      drawn.current = a;
      setLine(arc.current, arcPts(0, a, R * 1.0, -4, ARC_N));
      arcMid.current?.position.set(...ecl(a / 2, -6.5, R));
    }
  });
  const on = (part: string) => () => shows(sim.current, part);
  return (
    <group ref={tilt}>
      <Scale r={R_TROP} color={C.trop} prefix="a-trop" part={on("aRings")} layer={() => sim.current.layers.equinox} registry={registry} glow={glow} />
      <group ref={turn}>
        <Scale r={R_SID} color={C.sid} prefix="a-sid" part={on("aRings")} layer={() => sim.current.layers.stellar} registry={registry} glow={glow} />
      </group>
      <Fade on={() => shows(sim.current, "aArc", "trails")}>
        <GLine points={blank(ARC_N)} color={C.arc} width={3.2} glow lineRef={arc} />
        <group ref={arcMid}>
          <Anchor id="a-arc" registry={registry} position={[0, 0, 0]} />
        </group>
      </Fade>
    </group>
  );
}

const SIZE: Record<SkyBody, number> = { sun: 0.24, moon: 0.18, mercury: 0.09, venus: 0.12, mars: 0.1, jupiter: 0.14, saturn: 0.125 };

/** The chosen body's longitude on each scale, as an arc from that scale's zero. */
function LonArcs({ sim, as, frame, registry }: Omit<Props, "glow">) {
  const tilt = useRef<THREE.Group>(null);
  const trop = useRef<Line2[]>([]);
  const sid = useRef<Line2[]>([]);
  const spoke = useRef<Line2[]>([]);
  const mids = useRef<(THREE.Group | null)[]>([]);
  const drawn = useRef({ lon: Number.NaN, a: Number.NaN, body: "" });
  useFrame(() => {
    const s = sim.current;
    if (tilt.current) tilt.current.rotation.x = frame.current.eps * DEG;
    if (!shows(s, "aLonArcs")) return;
    const { body, mode } = as.current;
    const lon = bodyAt(body, new Date(s.timeMs)).lon;
    const a = liveAyanamsha(mode, s.timeMs);
    const d = drawn.current;
    if (Math.abs(lon - d.lon) < 0.01 && a === d.a && body === d.body) return;
    Object.assign(d, { lon, a, body });
    const sidLon = wrap360(lon - a);
    setLine(trop.current, arcPts(0, lon, R_TROP + 0.12, 0, ARC_N));
    setLine(sid.current, arcPts(a, sidLon, R_SID - 0.12, 0, ARC_N));
    setLine(spoke.current, [...ecl(lon, 0, R_SID - 0.3), ...ecl(lon, 0, R_TROP + 0.3)]);
    mids.current[0]?.position.set(...ecl(lon / 2, 3, R_TROP + 0.5));
    mids.current[1]?.position.set(...ecl(a + sidLon / 2, -3, R_SID - 0.5));
  });
  return (
    <group ref={tilt}>
      <Fade on={() => shows(sim.current, "aLonArcs")}>
        <GLine points={blank(ARC_N)} color={C.trop} width={3} opacity={0.9} lineRef={trop} />
        <GLine points={blank(ARC_N)} color={C.sid} width={3} opacity={0.9} lineRef={sid} />
        <GLine points={[0, 0, 0, 1, 0, 0]} color={C.body} width={1.6} dashed lineRef={spoke} />
        {["a-lon-trop", "a-lon-sid"].map((id, i) => (
          <group key={id} ref={(g) => void (mids.current[i] = g)}>
            <Anchor id={id} registry={registry} position={[0, 0, 0]} />
          </group>
        ))}
      </Fade>
    </group>
  );
}

/** The Sun, Moon and planets at their one real place (the same marker for both scales). */
function Bodies({ sim, as, frame, registry, glow }: Props) {
  const tilt = useRef<THREE.Group>(null);
  const groups = useRef<Partial<Record<SkyBody, THREE.Group | null>>>({});
  const halos = useRef<Partial<Record<SkyBody, THREE.Mesh | null>>>({});
  useFrame(({ clock }) => {
    const s = sim.current;
    if (tilt.current) tilt.current.rotation.x = frame.current.eps * DEG;
    if (!shows(s, "aBodies")) return;
    const date = new Date(s.timeMs);
    for (const k of SKY_BODIES) {
      const p = bodyAt(k, date);
      groups.current[k]?.position.set(...ecl(p.lon, p.lat, R_BODY));
      const h = halos.current[k];
      if (h) {
        h.visible = as.current.body === k;
        h.scale.setScalar(1 + (s.reducedMotion ? 0 : Math.sin(clock.elapsedTime * 2.4) * 0.08));
      }
    }
  });
  const pick = (e: ThreeEvent<MouseEvent>, k: SkyBody) => {
    e.stopPropagation();
    as.current.body = k;
  };
  return (
    <group ref={tilt}>
      <Fade on={() => shows(sim.current, "aBodies")}>
        {SKY_BODIES.map((k) => (
          <group key={k} ref={(g) => void (groups.current[k] = g)}>
            <mesh onClick={(e) => pick(e, k)}>
              <sphereGeometry args={[SIZE[k], 24, 18]} />
              <meshBasicMaterial color={GRAHA_COLOR[k]} />
            </mesh>
            <sprite scale={SIZE[k] * 6}>
              <spriteMaterial map={glow} color={GRAHA_COLOR[k]} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
            <mesh ref={(m) => void (halos.current[k] = m)} rotation-x={Math.PI / 2}>
              <torusGeometry args={[SIZE[k] * 2.2, 0.025, 8, 40]} />
              <meshBasicMaterial color={C.body} transparent opacity={0.95} />
            </mesh>
            <Anchor id={`a-body-${k}`} registry={registry} position={[0, 0, SIZE[k] + 0.25]} />
          </group>
        ))}
      </Fade>
    </group>
  );
}

/** Every geocentric part this page adds, for the viewport's scene slot. */
export function AyanParts(props: Props) {
  return (
    <>
      <Rings {...props} />
      <LonArcs sim={props.sim} as={props.as} frame={props.frame} registry={props.registry} />
      <Bodies {...props} />
    </>
  );
}
