/**
 * The seasons page's Sun-centred scene, drawn in world space beside the
 * shared celestial sphere and on the same clock: the Sun, the Earth's real
 * (slightly elliptical) orbit, the Earth with its tilted, inertially fixed
 * axis and daily spin, the four season points, sunlight, the day–night line
 * and the observer's circle of latitude. Shown while `sim.space` is on.
 */
import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import type { Line2 } from "three/examples/jsm/lines/Line2.js";
import { illustration, midnight } from "@vedic-patro/design-tokens";
import { equatorialVec, type Vec3 } from "@vedic-patro/domain/learn/celestial-sphere";
import { SUNRISE_ALTITUDE, TROPICAL_YEAR_DAYS, apsides, seasonEvents, type SeasonEvent } from "@vedic-patro/domain/learn/seasons";
import { ATMOSPHERE_FRAG, ATMOSPHERE_VERT } from "../moon-lab/LabBodies";
import { LAB_TEXTURES } from "../moon-lab/lab-sim";
import { Anchor, Dot, Fade, GLine } from "../celestial-sphere/SphereScene";
import { sample, setLine, shows, useDisposable } from "../celestial-sphere/sphere-kit";
import { SPHERE_COLORS, type LabelRegistry, type SphereFrame, type SphereLayerKey, type SphereSim } from "../celestial-sphere/sphere-sim";
import { AU_UNITS, SUN_RADIUS, earthAt, earthLongitude, type SeasonState } from "./season-sim";

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const DAY = 86400000;
const EVENTS: SeasonEvent[] = ["march", "june", "september", "december"];
const RAYS = [-0.8, -0.4, 0, 0.4, 0.8];

type Props = {
  sim: MutableRefObject<SphereSim>;
  season: MutableRefObject<SeasonState>;
  frame: MutableRefObject<SphereFrame>;
  registry: LabelRegistry;
  glow: THREE.Texture;
};

/** Drawn when the Sun-centred scene is on and the stage (and layer) shows the part. */
const inSpace = (s: SphereSim, part: string, layer?: SphereLayerKey) => s.space && shows(s, part, layer);

const Q_STARS = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const X = new THREE.Vector3(1, 0, 0);
/** Equatorial frame → world, for an axis tilted `tilt` degrees from the ecliptic pole. */
const tiltQuat = (tilt: number, out: THREE.Quaternion) => out.setFromAxisAngle(X, -tilt * DEG).premultiply(Q_STARS);

/* ── The clock's helpers: the tilt experiment, glides to an event, the camera's focus ── */

function SeasonDriver({ sim, season }: Pick<Props, "sim" | "season">) {
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = sim.current;
    const z = season.current;
    z.shownTilt = s.reducedMotion ? z.tilt : z.shownTilt + (z.tilt - z.shownTilt) * Math.min(1, dt * 2.5);
    if (Math.abs(z.shownTilt - z.tilt) < 0.01) z.shownTilt = z.tilt;
    if (z.seek) {
      z.seek.t = s.reducedMotion ? 1 : Math.min(1, z.seek.t + dt / 2);
      const e = z.seek.t < 0.5 ? 4 * z.seek.t ** 3 : 1 - (-2 * z.seek.t + 2) ** 3 / 2;
      s.timeMs = z.seek.from + (z.seek.to - z.seek.from) * e;
      if (z.seek.t >= 1) z.seek = null;
    }
    const ride = s.space && z.follow;
    const date = new Date(s.timeMs);
    if (ride) {
      s.focus = earthAt(date);
      s.heading = earthLongitude(date) * DEG;
    }
  }, -1);
  return null;
}

/* ── The Sun ───────────────────────────────────────────────────────── */

function Sun({ sim, registry, glow, map }: Pick<Props, "sim" | "registry" | "glow"> & { map: THREE.Texture }) {
  const body = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (body.current && !sim.current.reducedMotion) body.current.rotation.y += dt * 0.03;
  });
  return (
    <Fade on={() => inSpace(sim.current, "hSun")}>
      <mesh ref={body}>
        <sphereGeometry args={[SUN_RADIUS, 64, 48]} />
        <meshBasicMaterial map={map} color={illustration.amber92} />
      </mesh>
      <sprite scale={[SUN_RADIUS * 7, SUN_RADIUS * 7, 1]}>
        <spriteMaterial map={glow} color={illustration.amber70} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <Anchor id="h-sun" registry={registry} position={[0, SUN_RADIUS + 1.1, 0]} />
    </Fade>
  );
}

/* ── The orbit, its plane, and the points of the year ──────────────── */

function Orbit({ sim, season, registry, glow }: Omit<Props, "frame">) {
  // One tropical year of the real orbit (it barely changes from year to year).
  const path = useMemo(() => {
    const t0 = Date.UTC(2026, 0, 1);
    return sample(360, (t) => earthAt(new Date(t0 + t * TROPICAL_YEAR_DAYS * DAY)));
  }, []);
  const year = useRef(-1);
  const markers = useRef<(THREE.Group | null)[]>([]);
  const axes = useRef<(THREE.Group | null)[]>([]);
  const apsis = useRef<(THREE.Group | null)[]>([]);
  const q = useRef(new THREE.Quaternion());
  useFrame(() => {
    const y = new Date(sim.current.timeMs).getUTCFullYear();
    if (y !== year.current) {
      year.current = y;
      const ev = seasonEvents(y);
      EVENTS.forEach((k, i) => markers.current[i]?.position.set(...earthAt(ev[k])));
      const ap = apsides(y);
      apsis.current[0]?.position.set(...earthAt(ap.perihelion));
      apsis.current[1]?.position.set(...earthAt(ap.aphelion));
    }
    tiltQuat(season.current.shownTilt, q.current);
    for (const a of axes.current) a?.quaternion.copy(q.current);
  });
  const axisLine = useMemo(() => [0, 0, -2.1, 0, 0, 2.1], []);
  const plane = 16.5;
  return (
    <>
      <Fade on={() => inSpace(sim.current, "hOrbit")}>
        <GLine points={path} color={SPHERE_COLORS.celestialEquator} width={1.6} opacity={0.75} glow />
        <Anchor id="h-orbit" registry={registry} position={[0, 0, AU_UNITS * 1.04]} />
      </Fade>
      <Fade on={() => inSpace(sim.current, "hPlane", "planes")}>
        <mesh rotation-x={-Math.PI / 2}>
          <circleGeometry args={[plane, 96]} />
          <meshBasicMaterial color={SPHERE_COLORS.ecliptic} transparent opacity={0.055} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <GLine points={sample(192, (t) => [Math.cos(t * TAU) * plane, 0, Math.sin(t * TAU) * plane])} color={SPHERE_COLORS.ecliptic} width={1} opacity={0.35} />
        <Anchor id="h-plane" registry={registry} position={[-plane * 0.72, 0, plane * 0.72]} />
      </Fade>
      <Fade on={() => inSpace(sim.current, "hMarkers", "seasons")}>
        {EVENTS.map((k, i) => (
          <group key={k} ref={(g) => void (markers.current[i] = g)}>
            <mesh>
              <sphereGeometry args={[0.55, 24, 16]} />
              <meshBasicMaterial color={SPHERE_COLORS.celestialEquator} transparent opacity={0.28} depthWrite={false} />
            </mesh>
            <group ref={(g) => void (axes.current[i] = g)}>
              <GLine points={axisLine} color={SPHERE_COLORS.axis} width={1.6} opacity={0.85} />
              <Dot position={[0, 0, 2.1]} color={SPHERE_COLORS.axis} size={0.12} glow={glow} />
            </group>
            <Anchor id={`h-ev-${k}`} registry={registry} position={[0, -1.6, 0]} />
          </group>
        ))}
      </Fade>
      <Fade on={() => inSpace(sim.current, "hApsides", "seasons")}>
        {["peri", "aph"].map((k, i) => (
          <group key={k} ref={(g) => void (apsis.current[i] = g)}>
            <Dot position={[0, 0, 0]} color={illustration.pink70} size={0.16} glow={glow} />
            <Anchor id={`h-${k}`} registry={registry} position={[0, 1.2, 0]} />
          </group>
        ))}
      </Fade>
    </>
  );
}

/* ── The Earth ─────────────────────────────────────────────────────── */

const GLOBE_VERT = /* glsl */ `
  varying vec2 vUv; varying vec3 vN;
  void main() {
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
/** Lit by the Sun's true direction, with a soft twilight band: the terminator is where the Sun really sets. */
const GLOBE_FRAG = /* glsl */ `
  uniform sampler2D uMap; uniform vec3 uSun; uniform float uCloud; uniform vec3 uTint;
  varying vec2 vUv; varying vec3 vN;
  void main() {
    float d = dot(normalize(vN), uSun);
    float lit = smoothstep(-0.07, 0.09, d);
    vec4 tex = texture2D(uMap, vUv);
    if (uCloud > 0.5) {
      gl_FragColor = vec4(uTint * (0.08 + 0.95 * lit * max(d, 0.25)), tex.r * (0.18 + 0.7 * lit));
    } else {
      vec3 night = tex.rgb * 0.07 + vec3(0.01, 0.015, 0.04);
      gl_FragColor = vec4(mix(night, tex.rgb * (0.35 + 0.85 * max(d, 0.0)), lit), 1.0);
    }
    #include <colorspace_fragment>
  }`;

function globeMaterial(map: THREE.Texture, cloud: boolean) {
  return new THREE.ShaderMaterial({
    vertexShader: GLOBE_VERT,
    fragmentShader: GLOBE_FRAG,
    uniforms: { uMap: { value: map }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uCloud: { value: cloud ? 1 : 0 }, uTint: { value: new THREE.Color(midnight.foam) } },
    transparent: cloud,
    depthWrite: !cloud,
  });
}

/** Half the day's arc of the Sun above sunrise altitude at a latitude, deg of hour angle (0 to 180). */
function halfArc(lat: number, dec: number) {
  const c = (Math.sin(SUNRISE_ALTITUDE * DEG) - Math.sin(lat * DEG) * Math.sin(dec * DEG)) / (Math.cos(lat * DEG) * Math.cos(dec * DEG));
  return c <= -1 ? 180 : c >= 1 ? 0 : Math.acos(c) / DEG;
}

function Earth({ sim, season, frame, registry, glow, map, clouds }: Props & { map: THREE.Texture; clouds: THREE.Texture }) {
  const at = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const cloudMesh = useRef<THREE.Mesh>(null);
  const pin = useRef<THREE.Group>(null);
  const hemi = useRef<THREE.Mesh>(null);
  const terminator = useRef<Line2[]>([]);
  const rays = useMemo(() => RAYS.map(() => ({ current: [] as Line2[] })), []);
  const dayArc = useRef<Line2[]>([]);
  const nightArc = useRef<Line2[]>([]);
  const arcAnchors = useRef<(THREE.Object3D | null)[]>([]);
  const ground = useDisposable(() => globeMaterial(map, false));
  const sky = useDisposable(() => globeMaterial(clouds, true));
  const air = useDisposable(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ATMOSPHERE_VERT,
        fragmentShader: ATMOSPHERE_FRAG,
        uniforms: { uColor: { value: new THREE.Color(illustration.sky68) }, uSunDir: { value: new THREE.Vector3(1, 0, 0) } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
  );
  const k = useRef({ sun: new THREE.Vector3(), view: new THREE.Vector3(), q: new THREE.Quaternion(), qi: new THREE.Quaternion(), eq: new THREE.Vector3(), u: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), axis: new THREE.Vector3() });
  const once = useRef(false);
  useFrame(({ camera, gl }, dt) => {
    const s = sim.current;
    const z = season.current;
    if (!once.current) {
      once.current = true;
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      map.needsUpdate = true;
    }
    const date = new Date(s.timeMs);
    const pos = earthAt(date);
    at.current?.position.set(...pos);
    const v = k.current;
    // Sunlight: from the Earth toward the Sun, in world space.
    v.sun.set(-pos[0], -pos[1], -pos[2]).normalize();
    (ground.uniforms.uSun!.value as THREE.Vector3).copy(v.sun);
    (sky.uniforms.uSun!.value as THREE.Vector3).copy(v.sun);
    (air.uniforms.uSunDir!.value as THREE.Vector3).copy(v.view.copy(v.sun).transformDirection(camera.matrixWorldInverse));
    tiltQuat(z.shownTilt, v.q);
    tilt.current?.quaternion.copy(v.q);
    if (spin.current) spin.current.rotation.z = frame.current.gmst * DEG;
    if (cloudMesh.current && !s.reducedMotion) cloudMesh.current.rotation.y += dt * 0.006;
    pin.current?.position.set(...equatorialVec(s.lon, s.lat).map((c) => c * 1.012) as Vec3);
    if (hemi.current) hemi.current.rotation.x = z.hemisphere === "north" ? Math.PI / 2 : -Math.PI / 2;

    // The day–night line: the great circle square to the sunlight.
    if (inSpace(s, "hTerminator", "terminator")) {
      v.u.set(0, 1, 0).cross(v.sun).normalize();
      v.w.copy(v.sun).cross(v.u).normalize();
      setLine(terminator.current, sample(96, (t) => [(v.u.x * Math.cos(t * TAU) + v.w.x * Math.sin(t * TAU)) * 1.03, (v.u.y * Math.cos(t * TAU) + v.w.y * Math.sin(t * TAU)) * 1.03, (v.u.z * Math.cos(t * TAU) + v.w.z * Math.sin(t * TAU)) * 1.03]));
    }
    // Parallel rays, spread along the Earth's axis as the Sun sees it, each stopping where it meets the ground.
    if (inSpace(s, "hRays", "sunlight")) {
      v.axis.set(0, 0, 1).applyQuaternion(v.q);
      v.w.copy(v.axis).addScaledVector(v.sun, -v.axis.dot(v.sun));
      if (v.w.lengthSq() < 1e-6) v.w.set(0, 1, 0);
      v.w.normalize();
      RAYS.forEach((o, i) => {
        const h = Math.sqrt(1 - o * o);
        const end = [v.sun.x * h + v.w.x * o, v.sun.y * h + v.w.y * o, v.sun.z * h + v.w.z * o];
        setLine(rays[i]!.current, [end[0]! + v.sun.x * 5, end[1]! + v.sun.y * 5, end[2]! + v.sun.z * 5, end[0]!, end[1]!, end[2]!]);
      });
    }
    // The observer's circle of latitude, split where the Sun sets: gold by day, blue by night.
    if (inSpace(s, "hObserver")) {
      v.qi.copy(v.q).invert();
      v.eq.copy(v.sun).applyQuaternion(v.qi);
      const sunRa = Math.atan2(v.eq.y, v.eq.x) / DEG;
      const sunDec = Math.asin(THREE.MathUtils.clamp(v.eq.z, -1, 1)) / DEG;
      const h = halfArc(s.lat, sunDec);
      setLine(dayArc.current, sample(64, (t) => equatorialVec(sunRa - h + t * 2 * h, s.lat), 1.02));
      setLine(nightArc.current, sample(64, (t) => equatorialVec(sunRa + h + t * (360 - 2 * h), s.lat), 1.02));
      arcAnchors.current[0]?.position.set(...equatorialVec(sunRa, s.lat).map((c) => c * 1.25) as Vec3);
      arcAnchors.current[1]?.position.set(...equatorialVec(sunRa + 180, s.lat).map((c) => c * 1.25) as Vec3);
    }
  });
  const axisLine = useMemo(() => [0, 0, -1.9, 0, 0, 1.9], []);
  return (
    <group ref={at}>
      <group ref={tilt}>
        <group ref={spin}>
          <group rotation-x={Math.PI / 2}>
            <mesh material={ground}>
              <sphereGeometry args={[1, 96, 64]} />
            </mesh>
            <mesh ref={cloudMesh} scale={1.012} material={sky}>
              <sphereGeometry args={[1, 64, 48]} />
            </mesh>
          </group>
          <Fade on={() => inSpace(sim.current, "hObserver")}>
            <group ref={pin}>
              <Dot position={[0, 0, 0]} color={SPHERE_COLORS.horizon} size={0.07} glow={glow} />
              <Anchor id="h-obs" registry={registry} position={[0, 0, 0]} />
            </group>
          </Fade>
        </group>
        <mesh scale={1.07} material={air}>
          <sphereGeometry args={[1, 64, 48]} />
        </mesh>
        <Fade on={() => inSpace(sim.current, "hAxis", "axis")}>
          <GLine points={axisLine} color={SPHERE_COLORS.axis} width={2} glow />
          <Dot position={[0, 0, 1.9]} color={SPHERE_COLORS.axis} size={0.08} glow={glow} />
          <Anchor id="h-np" registry={registry} position={[0, 0, 2.2]} />
        </Fade>
        <Fade on={() => inSpace(sim.current, "hHemi")}>
          <mesh ref={hemi}>
            <sphereGeometry args={[1.03, 48, 24, 0, TAU, 0, Math.PI / 2]} />
            <meshBasicMaterial color={SPHERE_COLORS.earthEquator} transparent opacity={0.2} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <GLine points={sample(128, (t) => [Math.cos(t * TAU) * 1.035, Math.sin(t * TAU) * 1.035, 0])} color={SPHERE_COLORS.earthEquator} width={1.6} opacity={0.9} />
        </Fade>
        <Fade on={() => inSpace(sim.current, "hObserver")}>
          <GLine points={sample(64, () => [1, 0, 0])} color={SPHERE_COLORS.ecliptic} width={3.2} lineRef={dayArc} glow />
          <GLine points={sample(64, () => [1, 0, 0])} color={SPHERE_COLORS.celestialEquator} width={2.4} lineRef={nightArc} />
          <group ref={(g) => void (arcAnchors.current[0] = g)}>
            <Anchor id="h-dayArc" registry={registry} position={[0, 0, 0]} />
          </group>
          <group ref={(g) => void (arcAnchors.current[1] = g)}>
            <Anchor id="h-nightArc" registry={registry} position={[0, 0, 0]} />
          </group>
        </Fade>
      </group>
      <Anchor id="h-earth" registry={registry} position={[0, -1.6, 0]} />
      <Fade on={() => inSpace(sim.current, "hTerminator", "terminator")}>
        <GLine points={sample(96, () => [1, 0, 0])} color={illustration.pink70} width={2} lineRef={terminator} />
      </Fade>
      <Fade on={() => inSpace(sim.current, "hRays", "sunlight")}>
        {RAYS.map((_, i) => (
          <GLine key={i} points={[2, 0, 0, 1, 0, 0]} color={SPHERE_COLORS.sun} width={1.8} opacity={0.85} lineRef={rays[i]} glow />
        ))}
      </Fade>
    </group>
  );
}

export function SeasonParts(props: Props) {
  const [sunMap, map, clouds] = useLoader(THREE.TextureLoader, [LAB_TEXTURES[0]!, LAB_TEXTURES[1]!, LAB_TEXTURES[2]!]) as [THREE.Texture, THREE.Texture, THREE.Texture];
  const root = useRef<THREE.Group>(null);
  useFrame(() => {
    if (root.current) root.current.visible = props.sim.current.space;
  });
  return (
    <group ref={root}>
      <SeasonDriver sim={props.sim} season={props.season} />
      <Sun sim={props.sim} registry={props.registry} glow={props.glow} map={sunMap} />
      <Orbit sim={props.sim} season={props.season} registry={props.registry} glow={props.glow} />
      <Earth {...props} map={map} clouds={clouds} />
    </group>
  );
}
