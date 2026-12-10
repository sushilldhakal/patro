/**
 * The Moon pages' parts of the Sun-centred scene, riding with the Earth of
 * ../solar-year/YearParts: the Moon on its orbit, the lines from the Earth to
 * the Sun and to the Moon, the Sun–Moon angle as an arc, the 30-tithi dial
 * (turned so 0° faces the Sun, the running tithi lit) and the 27-nakshatra dial
 * (fixed among the stars, the Moon's nakshatra lit). Angles come from
 * @vedic-patro/domain/learn/lunar-lab; the dials are geocentric, as the Moon's
 * places are.
 */
import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import type { Line2 } from "three/examples/jsm/lines/Line2.js";
import { NAKSHATRA_DEG, TITHI_DEG, YOGA_DEG } from "@vedic-patro/domain/learn/lunar-lab";
import { Anchor, Dot, Fade, GLine } from "../celestial-sphere/SphereScene";
import { blank, sample, setLine, shows } from "../celestial-sphere/sphere-kit";
import type { LabelRegistry, SphereSim } from "../celestial-sphere/sphere-sim";
import { LAB_TEXTURES } from "../moon-lab/lab-sim";
import { earthWorld, worldAt } from "../solar-year/year-sim";
import { anglesAt, LUNAR_COLORS } from "./lunar-sim";

const DEG = Math.PI / 180;
const MOON_R = 3.3;
const TITHI_R = 2.2;
const NAK_R = 4.4;
const YOGA_R = 5.4;
const KARANA_R = TITHI_R - 0.32;
const ARC_N = 64;

type Props = { sim: MutableRefObject<SphereSim>; registry: LabelRegistry; glow: THREE.Texture };

const on = (s: SphereSim, part: string) => s.space && shows(s, part);
const arc = (r: number, from: number, to: number, n: number, h = 0) => sample(n, (t) => worldAt(from + (to - from) * t, r, h));

export function LunarParts({ sim, registry, glow }: Props) {
  const moonMap = useLoader(THREE.TextureLoader, LAB_TEXTURES[3]!) as THREE.Texture;
  const at = useRef<THREE.Group>(null);
  const moon = useRef<THREE.Group>(null);
  const tithiDial = useRef<THREE.Group>(null);
  const nakDial = useRef<THREE.Group>(null);
  const sunRay = useRef<Line2[]>([]);
  const moonRay = useRef<Line2[]>([]);
  const elong = useRef<Line2[]>([]);
  const lit = useRef<Line2[]>([]);
  const litNak = useRef<Line2[]>([]);
  const litYoga = useRef<Line2[]>([]);
  const litKarana = useRef<Line2[]>([]);
  const yogaDial = useRef<THREE.Group>(null);
  const yogaTip = useRef<THREE.Group>(null);
  const karanaTip = useRef<THREE.Group>(null);
  const elongTip = useRef<THREE.Group>(null);
  const last = useRef({ min: Number.NaN });
  useFrame(() => {
    const s = sim.current;
    if (!s.space) return;
    const date = new Date(s.timeMs);
    at.current?.position.set(...earthWorld(date));
    const a = anglesAt(s.timeMs);
    if (last.current.min === a.min) return;
    last.current.min = a.min;
    const h = MOON_R * Math.sin(a.lat * DEG);
    moon.current?.position.set(...worldAt(a.moon, MOON_R, h));
    if (tithiDial.current) tithiDial.current.rotation.y = a.sun * DEG;
    if (nakDial.current) nakDial.current.rotation.y = a.zero * DEG;
    if (yogaDial.current) yogaDial.current.rotation.y = a.zero * DEG;
    setLine(sunRay.current, [...worldAt(a.sun, 1.15), ...worldAt(a.sun, NAK_R + 0.6)]);
    setLine(moonRay.current, [...worldAt(a.moon, 1.15), ...worldAt(a.moon, MOON_R, h)]);
    const e = (((a.moon - a.sun) % 360) + 360) % 360;
    // In the tithi dial's own frame (0° = the Sun), so the arc and the lit segment need no turning of their own.
    setLine(elong.current, arc(1.65, 0, Math.max(0.01, e), ARC_N, 0.02));
    elongTip.current?.position.set(...worldAt(e / 2, 1.3));
    const k = Math.floor(e / TITHI_DEG);
    setLine(lit.current, arc(TITHI_R, k * TITHI_DEG, (k + 1) * TITHI_DEG, 12, 0.03));
    const nk = Math.floor((((a.moon - a.zero) % 360) + 360) % 360 / NAKSHATRA_DEG);
    setLine(litNak.current, arc(NAK_R, nk * NAKSHATRA_DEG, (nk + 1) * NAKSHATRA_DEG, 16, 0.03));
    // Karana: half a tithi, 6°, in the tithi dial's frame.
    const kk = Math.floor(e / (TITHI_DEG / 2));
    setLine(litKarana.current, arc(KARANA_R, kk * 6, kk * 6 + 6, 8, 0.03));
    karanaTip.current?.position.set(...worldAt(kk * 6 + 3, KARANA_R - 0.55));
    // Yoga: the Sun's and Moon's sidereal longitudes added, in 27 parts from sidereal 0°.
    const sum = (((a.sun - a.zero + (a.moon - a.zero)) % 360) + 360) % 360;
    const y = Math.floor(sum / YOGA_DEG);
    setLine(litYoga.current, arc(YOGA_R, y * YOGA_DEG, (y + 1) * YOGA_DEG, 16, 0.03));
    yogaTip.current?.position.set(...worldAt(sum, YOGA_R, 0.05));
  });
  const moonOrbit = useMemo(() => arc(MOON_R, 0, 360, 160), []);
  const tithiRing = useMemo(() => arc(TITHI_R, 0, 360, 180), []);
  const tithiTicks = useMemo(() => Array.from({ length: 30 }, (_, k) => [...worldAt(k * TITHI_DEG, TITHI_R - 0.12), ...worldAt(k * TITHI_DEG, TITHI_R + 0.12)]), []);
  const nakRing = useMemo(() => arc(NAK_R, 0, 360, 240), []);
  const karanaTicks = useMemo(() => Array.from({ length: 30 }, (_, k) => [...worldAt(k * TITHI_DEG + 6, KARANA_R - 0.08), ...worldAt(k * TITHI_DEG + 6, KARANA_R + 0.08)]), []);
  const yogaRing = useMemo(() => arc(YOGA_R, 0, 360, 240), []);
  const yogaTicks = useMemo(() => Array.from({ length: 27 }, (_, k) => [...worldAt(k * YOGA_DEG, YOGA_R - 0.16), ...worldAt(k * YOGA_DEG, YOGA_R + 0.16)]), []);
  const nakTicks = useMemo(() => Array.from({ length: 27 }, (_, k) => [...worldAt(k * NAKSHATRA_DEG, NAK_R - 0.16), ...worldAt(k * NAKSHATRA_DEG, NAK_R + 0.16)]), []);
  return (
    <group ref={at}>
      <group ref={moon}>
        <mesh>
          <sphereGeometry args={[0.42, 48, 32]} />
          <meshStandardMaterial map={moonMap} roughness={1} metalness={0} />
        </mesh>
        <Anchor id="l-moon" registry={registry} position={[0, 0.75, 0]} />
      </group>
      <Fade on={() => on(sim.current, "lOrbit")}>
        <GLine points={moonOrbit} color={LUNAR_COLORS.moon} width={1.4} opacity={0.6} dashed />
      </Fade>
      <Fade on={() => on(sim.current, "lRays")}>
        <GLine points={blank(1)} color={LUNAR_COLORS.sun} width={2.4} glow lineRef={sunRay} />
        <GLine points={blank(1)} color={LUNAR_COLORS.moon} width={2.4} glow lineRef={moonRay} />
      </Fade>
      <group ref={tithiDial}>
        <Fade on={() => on(sim.current, "lTithi")}>
          <GLine points={tithiRing} color={LUNAR_COLORS.tithi} width={1.2} opacity={0.6} />
          {tithiTicks.map((p, k) => (
            <GLine key={k} points={p} color={LUNAR_COLORS.tithi} width={k % 15 === 0 ? 3 : 1.2} opacity={k % 15 === 0 ? 1 : 0.7} />
          ))}
          <GLine points={blank(12)} color={LUNAR_COLORS.tithi} width={7} glow lineRef={lit} />
          <Dot position={worldAt(180, TITHI_R)} color={LUNAR_COLORS.sun} size={0.1} glow={glow} />
          <Anchor id="l-full" registry={registry} position={worldAt(180, TITHI_R + 0.45)} />
          <Anchor id="l-new" registry={registry} position={worldAt(0, TITHI_R + 0.5, 0.3)} />
        </Fade>
        <Fade on={() => on(sim.current, "lKarana")}>
          {karanaTicks.map((p, k) => (
            <GLine key={k} points={p} color={LUNAR_COLORS.karana} width={1} opacity={0.7} />
          ))}
          <GLine points={blank(8)} color={LUNAR_COLORS.karana} width={6} glow lineRef={litKarana} />
          <group ref={karanaTip}>
            <Anchor id="l-karana" registry={registry} position={[0, 0, 0]} />
          </group>
        </Fade>
        <Fade on={() => on(sim.current, "lArc")}>
          <GLine points={blank(ARC_N)} color={LUNAR_COLORS.arc} width={3.4} glow lineRef={elong} />
          <group ref={elongTip}>
            <Anchor id="l-angle" registry={registry} position={[0, 0, 0]} />
          </group>
        </Fade>
      </group>
      <group ref={yogaDial}>
        <Fade on={() => on(sim.current, "lYoga")}>
          <GLine points={yogaRing} color={LUNAR_COLORS.yoga} width={1.4} opacity={0.7} />
          {yogaTicks.map((p, k) => (
            <GLine key={k} points={p} color={LUNAR_COLORS.yoga} width={k === 0 ? 3 : 1.2} opacity={0.8} />
          ))}
          <GLine points={blank(16)} color={LUNAR_COLORS.yoga} width={7} glow lineRef={litYoga} />
          <group ref={yogaTip}>
            <Dot position={[0, 0, 0]} color={LUNAR_COLORS.yoga} size={0.2} glow={glow} />
            <Anchor id="l-yoga-sum" registry={registry} position={[0, 0.7, 0]} />
          </group>
          {Array.from({ length: 27 }, (_, k) => (
            <Anchor key={k} id={`l-yoga-${k}`} registry={registry} position={worldAt((k + 0.5) * YOGA_DEG, YOGA_R + 0.55)} />
          ))}
        </Fade>
      </group>
      <group ref={nakDial}>
        <Fade on={() => on(sim.current, "lNak")}>
          <GLine points={nakRing} color={LUNAR_COLORS.nak} width={1.4} opacity={0.7} />
          {nakTicks.map((p, k) => (
            <GLine key={k} points={p} color={LUNAR_COLORS.nak} width={k === 0 ? 3 : 1.2} opacity={0.8} />
          ))}
          <GLine points={blank(16)} color={LUNAR_COLORS.nak} width={7} glow lineRef={litNak} />
          {Array.from({ length: 27 }, (_, k) => (
            <Anchor key={k} id={`l-nak-${k}`} registry={registry} position={worldAt((k + 0.5) * NAKSHATRA_DEG, NAK_R + 0.55)} />
          ))}
        </Fade>
      </group>
    </group>
  );
}
