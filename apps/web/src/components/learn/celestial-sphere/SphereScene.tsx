/**
 * The celestial sphere in three.js: one model every section of the page adds
 * to. Everything is built in the **equatorial frame** of the domain model
 * (+x to the First Point of Aries, +z to the north celestial pole) inside one
 * group turned so +z points up the screen; no part computes astronomy of its
 * own — the driver reads the domain module once per frame and every part
 * places itself from that.
 */
import { useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { illustration, midnight } from "@vedic-patro/design-tokens";
import {
  ascendantLongitude,
  ayanamshaAt,
  eclipticVec,
  equatorialVec,
  greenwichSiderealDeg,
  horizonFrame,
  obliquityAt,
  signOf,
  sunLongitude,
  vecToEcliptic,
  vecToEquatorial,
  wrap360,
  type Vec3,
} from "@vedic-patro/domain/learn/celestial-sphere";
import { SPHERE_STARS, type SphereStage } from "@vedic-patro/domain/learn/celestial-sphere-copy";
import { ATMOSPHERE_FRAG, ATMOSPHERE_VERT } from "../moon-lab/LabBodies";
import { LAB_TEXTURES } from "../moon-lab/lab-sim";
import { R, SPHERE_COLORS, STAGES_OF, type LabelRegistry, type SphereFrame, type SphereLayerKey, type SphereSim } from "./sphere-sim";

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;


type SimRef = MutableRefObject<SphereSim>;
type FrameRef = MutableRefObject<SphereFrame>;
type Common = { sim: SimRef; frame: FrameRef };

/** Is a part drawn: its stage is current and (if it has one) its layer switch is on. */
const shows = (s: SphereSim, part: string, layer?: SphereLayerKey) =>
  (STAGES_OF[part] ?? []).includes(s.stage) && (layer ? s.layers[layer] : true);

/* ── Geometry helpers ──────────────────────────────────────────────── */

const flat = (pts: Vec3[], r = 1) => pts.flatMap(([x, y, z]) => [x * r, y * r, z * r]);

/** Points along a parameterised curve. */
function sample(n: number, f: (t: number) => Vec3, r = 1): number[] {
  const out: Vec3[] = [];
  for (let i = 0; i <= n; i++) out.push(f(i / n));
  return flat(out, r);
}

const circleXY = (r: number, n = 192) => sample(n, (t) => [Math.cos(t * TAU), Math.sin(t * TAU), 0], r);

/**
 * Rewrites a line's points in place (same point count), so a line that moves
 * every drag or frame reuses its GPU buffer instead of leaking a new one.
 */
function setLine(lines: Line2[], pts: number[]) {
  const segs = pts.length / 3 - 1;
  for (const l of lines) {
    const attr = l.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute | undefined;
    const arr = attr?.data.array as Float32Array | undefined;
    if (!attr || !arr || arr.length !== segs * 6) {
      l.geometry.setPositions(pts);
      continue;
    }
    for (let i = 0; i < segs; i++) for (let k = 0; k < 6; k++) arr[i * 6 + k] = pts[i * 3 + k]!;
    attr.data.needsUpdate = true;
  }
}

/** Zeroed points for a line that is filled in later through {@link setLine}. */
const blank = (segments: number) => new Array<number>((segments + 1) * 3).fill(0);

function useDisposable<T extends { dispose: () => void }>(make: () => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(() => make(), []);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

/** A crisp screen-width line with an optional soft glow under it. */
function GLine({
  points,
  color,
  width = 1.6,
  opacity = 0.95,
  glow = false,
  dashed = false,
  lineRef,
}: {
  points: number[];
  color: string;
  width?: number;
  opacity?: number;
  glow?: boolean;
  dashed?: boolean;
  lineRef?: MutableRefObject<Line2[]>;
}) {
  const lines = useMemo(() => {
    const make = (w: number, o: number) => {
      const g = new LineGeometry();
      g.setPositions(points);
      const m = new LineMaterial({
        color: new THREE.Color(color).getHex(),
        linewidth: w,
        transparent: true,
        opacity: o,
        depthWrite: false,
        dashed,
        dashSize: 0.18,
        gapSize: 0.12,
      });
      const l = new Line2(g, m);
      l.frustumCulled = false;
      if (dashed) l.computeLineDistances();
      return l;
    };
    return glow ? [make(width * 4.5, opacity * 0.16), make(width, opacity)] : [make(width, opacity)];
    // Built once per mount: callers that change shape update the geometry through lineRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (lineRef) lineRef.current = lines;
    return () => lines.forEach((l) => (l.geometry.dispose(), l.material.dispose()));
  }, [lines, lineRef]);
  return (
    <>
      {lines.map((l, i) => (
        <primitive key={i} object={l} />
      ))}
    </>
  );
}

/**
 * Fades its children in and out as `on()` turns; publishes its alpha on
 * `userData.alpha` so the labels can follow. Not nested: it owns the opacity
 * of every material under it (scaled from each material's own base opacity).
 */
function Fade({ on, children, rate = 3.2 }: { on: () => boolean; children: ReactNode; rate?: number }) {
  const ref = useRef<THREE.Group>(null);
  const alpha = useRef(0);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const goal = on() ? 1 : 0;
    const a = Math.abs(goal - alpha.current) < 0.004 ? goal : alpha.current + (goal - alpha.current) * Math.min(1, dt * rate);
    alpha.current = a;
    g.visible = a > 0.003;
    g.userData.alpha = a;
    if (!g.visible) return;
    g.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!mat) return;
      for (const m of Array.isArray(mat) ? mat : [mat]) {
        if (typeof m.userData.base !== "number") {
          m.userData.base = m.opacity;
          m.transparent = true;
        }
        m.opacity = (m.userData.base as number) * a;
      }
    });
  });
  return <group ref={ref}>{children}</group>;
}

/** An invisible point a DOM label follows. */
function Anchor({ id, registry, position }: { id: string; registry: LabelRegistry; position: Vec3 }) {
  return (
    <object3D
      position={position}
      ref={(o) => {
        const e = registry.get(id) ?? {};
        e.obj = o;
        registry.set(id, e);
      }}
    />
  );
}

function glowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "white");
  grad.addColorStop(0.25, "rgba(255,255,255,0.45)"); // design-ok: alpha ramp of a mask, tinted by the sprite colour
  grad.addColorStop(1, "rgba(255,255,255,0)"); // design-ok
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A small glowing dot (a pole, an equinox, the marker). */
function Dot({ position, color, size = 0.09, glow }: { position: Vec3; color: string; size?: number; glow: THREE.Texture }) {
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[size, 20, 14]} />
        <meshBasicMaterial color={color} transparent />
      </mesh>
      <sprite scale={size * 7}>
        <spriteMaterial map={glow} color={color} transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
}

/* ── The driver: time and the per-frame astronomy ──────────────────── */

function Driver({ sim, frame }: Common) {
  useFrame((_, rawDt) => {
    const s = sim.current;
    const dt = Math.min(rawDt, 0.1);
    if (s.playing && !s.dragging) sim.current.timeMs += s.speed * dt * 1000;
    const date = new Date(s.timeMs);
    const eps = obliquityAt(date);
    const gmst = greenwichSiderealDeg(date);
    const lst = wrap360(gmst + s.lon);
    frame.current = { eps, gmst, lst, sunLon: sunLongitude(date), ayanamsha: ayanamshaAt(date), asc: ascendantLongitude(lst, s.lat, eps) };
  }, -2);
  return null;
}

/* ── Camera ────────────────────────────────────────────────────────── */


/** Where each stage puts the camera (three.js coordinates, looking at the Earth). */
function stagePose(s: SphereSim): THREE.Vector3 {
  const poses: Record<SphereStage, [number, number, number]> = {
    // Ground view (zenith up, east +x, south +z): from the south, a little above the horizon.
    1: [7, 5.5, 15],
    2: [14, 3.2, 9],
    3: [7, 10, 13.5],
    4: [12, 5, 11],
    5: [12, 5, 11],
    // Ground view: from the south-south-east and above, so the eastern horizon (where the lagna rises) is in front, right of the Earth.
    6: [5.5, 7, 15],
  };
  return new THREE.Vector3(...poses[s.stage]);
}

function CameraRig({ sim }: { sim: SimRef }) {
  const { camera, gl, size } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const tween = useRef({ t: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), token: -1 });
  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.minDistance = 2.4;
    c.maxDistance = 46;
    c.rotateSpeed = 0.7;
    c.zoomSpeed = 0.8;
    controls.current = c;
    const stopTween = () => (tween.current.t = 1);
    c.addEventListener("start", stopTween);
    return () => {
      c.removeEventListener("start", stopTween);
      c.dispose();
    };
  }, [camera, gl]);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    const s = sim.current;
    c.enabled = !s.dragging;
    const tw = tween.current;
    if (tw.token !== s.cameraToken) {
      tw.token = s.cameraToken;
      tw.from.copy(camera.position);
      // Portrait screens see less sideways: stand further back.
      const fit = Math.min(1.7, Math.max(1, 1.25 / (size.width / Math.max(1, size.height))));
      tw.to.copy(stagePose(s)).multiplyScalar(fit);
      tw.t = s.reducedMotion ? 1 : 0;
      if (s.reducedMotion) camera.position.copy(tw.to);
      c.target.set(0, 0, 0);
    }
    if (tw.t < 1) {
      tw.t = Math.min(1, tw.t + dt / 1.6);
      const e = tw.t < 0.5 ? 4 * tw.t ** 3 : 1 - (-2 * tw.t + 2) ** 3 / 2;
      // Swing round the Earth rather than cutting through the sphere.
      const len = THREE.MathUtils.lerp(tw.from.length(), tw.to.length(), e);
      camera.position.copy(tw.from).normalize().lerp(tw.to.clone().normalize(), e).normalize().multiplyScalar(len);
    }
    if (s.zoomRequest !== 1) {
      const d = camera.position.distanceTo(c.target) * s.zoomRequest;
      const clamped = THREE.MathUtils.clamp(d, c.minDistance, c.maxDistance);
      camera.position.sub(c.target).setLength(clamped).add(c.target);
      sim.current.zoomRequest = 1;
    }
    c.update();
  });
  return null;
}

/* ── Bodies ────────────────────────────────────────────────────────── */

function Earth({ sim, frame, registry, glow }: Common & { registry: LabelRegistry; glow: THREE.Texture }) {
  const [map, clouds] = useLoader(THREE.TextureLoader, [LAB_TEXTURES[1]!, LAB_TEXTURES[2]!]) as [THREE.Texture, THREE.Texture];
  const textures = useRef({ map });
  const prepared = useRef(false);
  const spin = useRef<THREE.Group>(null);
  const cloudMesh = useRef<THREE.Mesh>(null);
  const pin = useRef<THREE.Group>(null);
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
  const sunDir = useRef(new THREE.Vector3());
  const parallels = useMemo(() => [-60, -30, 30, 60].map((lat) => sample(96, (t) => equatorialVec(t * 360, lat), 1.006)), []);
  const meridians = useMemo(() => Array.from({ length: 12 }, (_, i) => sample(64, (t) => equatorialVec(i * 30, -90 + t * 180), 1.006)), []);
  useFrame(({ camera, gl }, dt) => {
    if (!prepared.current) {
      prepared.current = true;
      textures.current.map.colorSpace = THREE.SRGBColorSpace;
      textures.current.map.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      textures.current.map.needsUpdate = true;
    }
    const s = sim.current;
    if (spin.current) spin.current.rotation.z = frame.current.gmst * DEG;
    if (cloudMesh.current && !s.reducedMotion) cloudMesh.current.rotation.y += dt * 0.006;
    if (pin.current) pin.current.position.set(...equatorialVec(s.lon, s.lat));
    // Sunlight direction in view space for the atmosphere's lit rim.
    const sky = spin.current?.parent;
    if (sky) {
      sunDir.current.set(...eclipticVec(frame.current.sunLon, 0, frame.current.eps)).transformDirection(sky.matrixWorld).transformDirection(camera.matrixWorldInverse);
      (air.uniforms.uSunDir!.value as THREE.Vector3).copy(sunDir.current);
    }
  });
  return (
    <group ref={spin}>
      {/* The map's poles lie on its y axis: turned onto +z, Greenwich (u = 0.5) lands on +x. */}
      <group rotation-x={Math.PI / 2}>
        <mesh>
          <sphereGeometry args={[1, 96, 64]} />
          <meshStandardMaterial map={map} roughness={0.85} metalness={0} />
        </mesh>
        <mesh ref={cloudMesh} scale={1.012}>
          <sphereGeometry args={[1, 64, 48]} />
          <meshStandardMaterial color={midnight.foam} alphaMap={clouds} transparent opacity={0.85} depthWrite={false} roughness={1} />
        </mesh>
      </group>
      <mesh scale={1.07} material={air}>
        <sphereGeometry args={[1, 64, 48]} />
      </mesh>
      <Fade on={() => shows(sim.current, "earthGrid", "earthGrid")}>
        {parallels.map((p, i) => (
          <GLine key={`p${i}`} points={p} color={SPHERE_COLORS.axis} width={1} opacity={0.4} />
        ))}
        {meridians.map((p, i) => (
          <GLine key={`m${i}`} points={p} color={i === 0 ? SPHERE_COLORS.marker : SPHERE_COLORS.axis} width={i === 0 ? 2.2 : 1} opacity={i === 0 ? 1 : 0.4} />
        ))}
        <Anchor id="primeMeridian" registry={registry} position={[1.12, 0, 0.35]} />
      </Fade>
      <Fade on={() => shows(sim.current, "earthEquator", "earthEquator")}>
        <GLine points={circleXY(1.014)} color={SPHERE_COLORS.earthEquator} width={2.4} glow />
        <Anchor id="earthEquator" registry={registry} position={[0.75, -0.8, 0]} />
      </Fade>
      <Fade on={() => shows(sim.current, "observer")}>
        <group ref={pin}>
          <Dot position={[0, 0, 0]} color={SPHERE_COLORS.horizon} size={0.05} glow={glow} />
          <Anchor id="observer" registry={registry} position={[0, 0, 0]} />
        </group>
      </Fade>
    </group>
  );
}

/** The sphere itself: a faint glass shell, brighter at its rim. */
function Shell() {
  const mat = useDisposable(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(illustration.sky68) } },
        vertexShader: /* glsl */ `
          varying vec3 vN; varying vec3 vV;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
          void main() {
            float rim = pow(1.0 - abs(dot(vN, vV)), 3.0);
            gl_FragColor = vec4(uColor, 0.025 + rim * 0.22);
          }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
  );
  return (
    <mesh material={mat}>
      <sphereGeometry args={[R, 96, 64]} />
    </mesh>
  );
}

/** Seeded stars: a few hundred projected on the sphere itself, thousands far beyond. */
function Stars({ glow }: { glow: THREE.Texture }) {
  const make = (n: number, radius: number, seed0: number, bright: number) => {
    let seed = seed0;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const warm = new THREE.Color(illustration.amber85);
    const cool = new THREE.Color(illustration.sky91);
    const tint = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1;
      const a = rand() * TAU;
      const r = Math.sqrt(1 - u * u) * radius;
      pos.set([r * Math.cos(a), r * Math.sin(a), u * radius], i * 3);
      tint.copy(rand() < 0.4 ? warm : cool).multiplyScalar(bright * (0.35 + rand() ** 2 * 0.65));
      col.set([tint.r, tint.g, tint.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  };
  const near = useDisposable(() => make(900, R * 0.997, 11, 1));
  const far = useDisposable(() => make(3200, 140, 29, 0.8));
  return (
    <>
      <points geometry={far}>
        <pointsMaterial size={1.4} sizeAttenuation={false} vertexColors transparent opacity={0.8} depthWrite={false} />
      </points>
      <points geometry={near}>
        <pointsMaterial map={glow} size={0.075} sizeAttenuation vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
}

/** Named bright stars: labelled, and selectable when the marker is in play. */
function BrightStars({ sim, registry, glow }: { sim: SimRef; registry: LabelRegistry; glow: THREE.Texture }) {
  const pick = (e: ThreeEvent<MouseEvent>, ra: number, dec: number) => {
    const s = sim.current;
    if (!shows(s, "marker")) return;
    e.stopPropagation();
    sim.current.marker = { ra, dec };
    sim.current.markerVersion++;
  };
  return (
    <Fade on={() => shows(sim.current, "brightStars")}>
      {SPHERE_STARS.map((st) => {
        const p = equatorialVec(st.ra, st.dec).map((c) => c * R * 0.995) as Vec3;
        return (
          <group key={st.key}>
            <Dot position={p} color={SPHERE_COLORS.sun} size={0.045} glow={glow} />
            <mesh position={p} onClick={(e) => pick(e, st.ra, st.dec)}>
              <sphereGeometry args={[0.28, 8, 6]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
            <Anchor id={`star-${st.key}`} registry={registry} position={p} />
          </group>
        );
      })}
    </Fade>
  );
}

/* ── Circles, planes and points of the equatorial frame ────────────── */

function EquatorialParts({ sim, registry, glow }: { sim: SimRef; registry: LabelRegistry; glow: THREE.Texture }) {
  const plane = useRef<THREE.Group>(null);
  const grow = useRef(1);
  useFrame((_, dt) => {
    const s = sim.current;
    // The Earth's equatorial plane grows outward until it meets the sphere.
    const goal = shows(s, "eqPlane") ? R : 1.02;
    grow.current = s.reducedMotion ? goal : grow.current + (goal - grow.current) * Math.min(1, dt * 0.9);
    plane.current?.scale.setScalar(grow.current);
  });
  const ceq = useMemo(() => circleXY(R), []);
  const axis = useMemo(() => [0, 0, -R * 1.22, 0, 0, R * 1.22], []);
  return (
    <>
      <Fade on={() => shows(sim.current, "poles", "poles")}>
        <Dot position={[0, 0, R]} color={SPHERE_COLORS.axis} size={0.1} glow={glow} />
        <Dot position={[0, 0, -R]} color={SPHERE_COLORS.axis} size={0.1} glow={glow} />
        <Anchor id="ncp" registry={registry} position={[0, 0, R]} />
        <Anchor id="scp" registry={registry} position={[0, 0, -R]} />
      </Fade>
      <Fade on={() => shows(sim.current, "axis", "axis")}>
        <GLine points={axis} color={SPHERE_COLORS.axis} width={1.4} opacity={0.75} dashed />
        <Anchor id="axis" registry={registry} position={[0, 0, R * 0.55]} />
      </Fade>
      <Fade on={() => shows(sim.current, "celestialEquator", "celestialEquator")}>
        <GLine points={ceq} color={SPHERE_COLORS.celestialEquator} width={2.2} glow />
        <Anchor id="celestialEquator" registry={registry} position={[R * Math.cos(-0.5), R * Math.sin(-0.5), 0]} />
      </Fade>
      <Fade on={() => shows(sim.current, "eqPlane", "planes")}>
        <group ref={plane}>
          <mesh>
            <circleGeometry args={[1, 128]} />
            <meshBasicMaterial color={SPHERE_COLORS.celestialEquator} transparent opacity={0.09} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <GLine points={circleXY(1)} color={SPHERE_COLORS.celestialEquator} width={1.2} opacity={0.6} />
        </group>
      </Fade>
    </>
  );
}

/** Ecliptic, its plane, equinoxes and solstices, the Sun, the zodiac ring and the lagna. */
function EclipticParts({ sim, frame, registry, glow }: Common & { registry: LabelRegistry; glow: THREE.Texture }) {
  const group = useRef<THREE.Group>(null);
  const plane = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);
  const sun = useRef<THREE.Group>(null);
  const lagna = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Sprite>(null);
  const arcRefs = useMemo(() => Array.from({ length: 12 }, () => ({ current: [] }) as MutableRefObject<Line2[]>), []);
  const grow = useRef(1);
  useFrame(({ clock }, dt) => {
    const s = sim.current;
    const f = frame.current;
    if (group.current) group.current.rotation.x = f.eps * DEG;
    const goal = shows(s, "eclPlane") ? R : 1.02;
    grow.current = s.reducedMotion ? goal : grow.current + (goal - grow.current) * Math.min(1, dt * 0.9);
    plane.current?.scale.setScalar(grow.current);
    const zero = s.zodiac === "sidereal" ? f.ayanamsha : 0;
    if (ring.current) ring.current.rotation.z = zero * DEG;
    sun.current?.position.set(Math.cos(f.sunLon * DEG) * R * 0.985, Math.sin(f.sunLon * DEG) * R * 0.985, 0);
    const l = lagna.current;
    if (l) {
      l.visible = f.asc !== null;
      if (f.asc !== null) l.position.set(Math.cos(f.asc * DEG) * R, Math.sin(f.asc * DEG) * R, 0);
      if (halo.current && !s.reducedMotion) halo.current.scale.setScalar(0.95 + Math.sin(clock.elapsedTime * 3) * 0.18);
    }
    // In the lagna lesson the rising sign lights up.
    const rising = s.stage === 6 && f.asc !== null ? signOf(f.asc - zero).sign : -1;
    arcRefs.forEach((r, k) => r.current.forEach((line, j) => (line.material.userData.base = (j === r.current.length - 1 ? 1 : 0.16) * (rising < 0 ? 0.75 : k === rising ? 1 : 0.35))));
  });
  const ecl = useMemo(() => circleXY(R), []);
  const signArc = (k: number) => sample(24, (t) => [Math.cos((k * 30 + t * 30) * DEG), Math.sin((k * 30 + t * 30) * DEG), 0], R * 1.012);
  const ticks = useMemo(
    () =>
      Array.from({ length: 12 }, (_, k) => {
        const a = k * 30 * DEG;
        return [Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97, 0, Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05, 0];
      }),
    [],
  );
  const point = (lon: number, r = R): Vec3 => [Math.cos(lon * DEG) * r, Math.sin(lon * DEG) * r, 0];
  return (
    <group ref={group}>
      <Fade on={() => shows(sim.current, "ecliptic", "ecliptic")}>
        <GLine points={ecl} color={SPHERE_COLORS.ecliptic} width={2.2} glow />
        <Anchor id="ecliptic" registry={registry} position={point(212, R)} />
      </Fade>
      <Fade on={() => shows(sim.current, "eclPlane", "planes")}>
        <group ref={plane}>
          <mesh>
            <circleGeometry args={[1, 128]} />
            <meshBasicMaterial color={SPHERE_COLORS.ecliptic} transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <GLine points={circleXY(1)} color={SPHERE_COLORS.ecliptic} width={1.2} opacity={0.6} />
        </group>
      </Fade>
      <Fade on={() => shows(sim.current, "eclPoints", "ecliptic")}>
        {[0, 90, 180, 270].map((lon) => (
          <Dot key={lon} position={point(lon)} color={lon % 180 === 0 ? SPHERE_COLORS.celestialEquator : SPHERE_COLORS.ecliptic} size={0.1} glow={glow} />
        ))}
        <Anchor id="vernal" registry={registry} position={point(0, R * 1.02)} />
        <Anchor id="summer" registry={registry} position={point(90, R * 1.02)} />
        <Anchor id="autumnal" registry={registry} position={point(180, R * 1.02)} />
        <Anchor id="winter" registry={registry} position={point(270, R * 1.02)} />
      </Fade>
      <Fade on={() => shows(sim.current, "grid", "grid") && sim.current.coord === "ecliptic"}>
        <Dot position={[0, 0, R]} color={SPHERE_COLORS.ecliptic} size={0.08} glow={glow} />
        <Dot position={[0, 0, -R]} color={SPHERE_COLORS.ecliptic} size={0.08} glow={glow} />
        <Anchor id="nep" registry={registry} position={[0, 0, R]} />
        <Anchor id="sep" registry={registry} position={[0, 0, -R]} />
      </Fade>
      <Fade on={() => shows(sim.current, "zodiac")}>
        <group ref={ring}>
          {Array.from({ length: 12 }, (_, k) => (
            <GLine key={k} points={signArc(k)} color={k % 2 ? SPHERE_COLORS.zodiacB : SPHERE_COLORS.zodiacA} width={3.2} opacity={0.75} glow lineRef={arcRefs[k]} />
          ))}
          {ticks.map((t, k) => (
            <GLine key={`t${k}`} points={t} color={SPHERE_COLORS.axis} width={1.2} opacity={0.6} />
          ))}
          {Array.from({ length: 12 }, (_, k) => (
            <Anchor key={`s${k}`} id={`sign-${k}`} registry={registry} position={point(k * 30 + 15, R * 1.09)} />
          ))}
        </group>
      </Fade>
      <Fade on={() => shows(sim.current, "sun")}>
        <group ref={sun}>
          <mesh
            onClick={(e) => {
              const s = sim.current;
              if (!shows(s, "marker")) return;
              e.stopPropagation();
              const eq = vecToEquatorial(eclipticVec(frame.current.sunLon, 0, frame.current.eps));
              sim.current.marker = eq;
              sim.current.markerVersion++;
            }}
          >
            <sphereGeometry args={[0.22, 32, 24]} />
            <meshBasicMaterial color={SPHERE_COLORS.sun} />
          </mesh>
          <sprite scale={1.9}>
            <spriteMaterial map={glow} color={illustration.amber70} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
          <Anchor id="sun" registry={registry} position={[0, 0, 0.3]} />
        </group>
      </Fade>
      <Fade on={() => shows(sim.current, "lagna")}>
        <group ref={lagna}>
          <mesh>
            <sphereGeometry args={[0.13, 24, 18]} />
            <meshBasicMaterial color={SPHERE_COLORS.lagna} />
          </mesh>
          <sprite ref={halo} scale={1.3}>
            <spriteMaterial map={glow} color={SPHERE_COLORS.lagna} transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
          <Anchor id="lagna" registry={registry} position={[0, 0, 0]} />
        </group>
      </Fade>
    </group>
  );
}

/** The 23.44° between the equator and the ecliptic, drawn on the solstitial colure. */
function TiltArc({ sim, frame, registry }: Common & { registry: LabelRegistry }) {
  const lines = useRef<Line2[]>([]);
  const anchor = useRef<THREE.Group>(null);
  const drawn = useRef(0);
  useFrame(() => {
    const eps = frame.current.eps;
    if (Math.abs(eps - drawn.current) < 1e-4) return;
    drawn.current = eps;
    setLine(lines.current, sample(32, (t) => [0, Math.cos(t * eps * DEG), Math.sin(t * eps * DEG)], R * 0.7));
    anchor.current?.position.set(0, Math.cos(eps * 0.5 * DEG) * R * 0.78, Math.sin(eps * 0.5 * DEG) * R * 0.78);
  });
  const radials = useMemo(() => [0, R, 0, 0, 0, 0, 0, Math.cos(23.44 * DEG) * R, Math.sin(23.44 * DEG) * R], []);
  return (
    <Fade on={() => shows(sim.current, "tilt")}>
      <GLine points={blank(32)} color={SPHERE_COLORS.sun} width={2.6} lineRef={lines} />
      <GLine points={radials} color={SPHERE_COLORS.axis} width={1} opacity={0.5} dashed />
      <group ref={anchor}>
        <Anchor id="tilt" registry={registry} position={[0, 0, 0]} />
      </group>
    </Fade>
  );
}

/** RA/Dec grid that turns by ε into the ecliptic λ/β grid. */
function CoordGrid({ sim, frame, registry }: Common & { registry: LabelRegistry }) {
  const group = useRef<THREE.Group>(null);
  const turn = useRef(0);
  useFrame((_, dt) => {
    const s = sim.current;
    const goal = s.coord === "ecliptic" ? frame.current.eps * DEG : 0;
    turn.current = s.reducedMotion ? goal : turn.current + (goal - turn.current) * Math.min(1, dt * 2.2);
    if (group.current) group.current.rotation.x = turn.current;
  });
  const hours = useMemo(() => Array.from({ length: 24 }, (_, h) => sample(64, (t) => equatorialVec(h * 15, -90 + t * 180), R * 0.999)), []);
  const parallels = useMemo(() => [-75, -60, -45, -30, -15, 15, 30, 45, 60, 75].map((d) => sample(128, (t) => equatorialVec(t * 360, d), R * 0.999)), []);
  return (
    <Fade on={() => shows(sim.current, "grid", "grid")}>
      <group ref={group}>
        {hours.map((p, h) => (
          <GLine key={h} points={p} color={SPHERE_COLORS.grid} width={h % 6 === 0 ? 1.4 : 0.9} opacity={h % 6 === 0 ? 0.55 : 0.28} />
        ))}
        {parallels.map((p, i) => (
          <GLine key={`d${i}`} points={p} color={SPHERE_COLORS.grid} width={0.9} opacity={0.28} />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <Anchor key={i} id={`grid-${i}`} registry={registry} position={equatorialVec(i * 30, -4).map((c) => c * R * 1.05) as Vec3} />
        ))}
      </group>
    </Fade>
  );
}

const ARC_A = 96;
const ARC_B = 48;

/** The marker the reader drags, and its coordinate arcs. */
function Marker({ sim, frame, registry, glow }: Common & { registry: LabelRegistry; glow: THREE.Texture }) {
  const dot = useRef<THREE.Group>(null);
  const arcA = useRef<Line2[]>([]);
  const arcB = useRef<Line2[]>([]);
  const drop = useRef<Line2[]>([]);
  const foot = useRef<THREE.Group>(null);
  const seen = useRef("");
  const local = useRef(new THREE.Vector3());
  const canvasRef = useRef<HTMLElement | null>(null);
  const cursor = (c: string) => {
    if (canvasRef.current) canvasRef.current.style.cursor = c;
  };
  useEffect(() => {
    const end = () => {
      if (!sim.current.dragging) return;
      sim.current.dragging = false;
      cursor("");
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame(() => {
    const s = sim.current;
    const eps = frame.current.eps;
    const key = `${s.markerVersion}|${s.coord}|${eps.toFixed(3)}`;
    if (key === seen.current) return;
    seen.current = key;
    const v = equatorialVec(s.marker.ra, s.marker.dec);
    dot.current?.position.set(v[0] * R, v[1] * R, v[2] * R);
    let a: number[];
    let b: number[];
    let f: Vec3;
    if (s.coord === "equatorial") {
      const { ra, dec } = s.marker;
      a = sample(ARC_A, (t) => equatorialVec(t * ra, 0), R * 1.004);
      b = sample(ARC_B, (t) => equatorialVec(ra, t * dec), R * 1.004);
      f = equatorialVec(ra, 0);
    } else {
      const { lon, lat } = vecToEcliptic(v, eps);
      a = sample(ARC_A, (t) => eclipticVec(t * lon, 0, eps), R * 1.004);
      b = sample(ARC_B, (t) => eclipticVec(lon, t * lat, eps), R * 1.004);
      f = eclipticVec(lon, 0, eps);
    }
    setLine(arcA.current, a);
    setLine(arcB.current, b);
    setLine(drop.current, [0, 0, 0, v[0] * R, v[1] * R, v[2] * R]);
    foot.current?.position.set(f[0] * R, f[1] * R, f[2] * R);
  });
  const toMarker = (e: ThreeEvent<PointerEvent>) => {
    const s = sim.current;
    if (!s.dragging) return;
    e.stopPropagation();
    const sky = dot.current?.parent;
    if (!sky) return;
    const p = sky.worldToLocal(local.current.copy(e.point));
    sim.current.marker = vecToEquatorial([p.x, p.y, p.z]);
    sim.current.markerVersion++;
  };
  return (
    <Fade on={() => shows(sim.current, "marker")}>
      {/* Invisible sphere the pointer slides on while dragging. */}
      <mesh onPointerMove={toMarker}>
        <sphereGeometry args={[R, 48, 32]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <GLine points={blank(ARC_A)} color={SPHERE_COLORS.meridian} width={3.4} lineRef={arcA} glow />
      <GLine points={blank(ARC_B)} color={SPHERE_COLORS.marker} width={3} lineRef={arcB} glow />
      <GLine points={blank(1)} color={SPHERE_COLORS.marker} width={1} opacity={0.5} lineRef={drop} />
      <group ref={foot}>
        <Dot position={[0, 0, 0]} color={SPHERE_COLORS.celestialEquator} size={0.06} glow={glow} />
      </group>
      <group ref={dot}>
        <Dot position={[0, 0, 0]} color={SPHERE_COLORS.marker} size={0.14} glow={glow} />
        <mesh
          onPointerDown={(e) => {
            if (!shows(sim.current, "marker")) return;
            e.stopPropagation();
            sim.current.dragging = true;
            canvasRef.current = e.nativeEvent.target as HTMLElement;
            cursor("grabbing");
          }}
          onPointerOver={(e) => {
            canvasRef.current = e.nativeEvent.target as HTMLElement;
            cursor(sim.current.dragging ? "grabbing" : "grab");
          }}
          onPointerOut={() => !sim.current.dragging && cursor("")}
        >
          <sphereGeometry args={[0.45, 12, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
        <Anchor id="marker" registry={registry} position={[0, 0, 0]} />
      </group>
    </Fade>
  );
}

/** The observer's horizon, its cardinal points, zenith and nadir, and the meridian. */
function Horizon({ sim, frame, registry, glow }: Common & { registry: LabelRegistry; glow: THREE.Texture }) {
  const group = useRef<THREE.Group>(null);
  const basis = useRef({ m: new THREE.Matrix4(), e: new THREE.Vector3(), n: new THREE.Vector3(), z: new THREE.Vector3() });
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const h = horizonFrame(sim.current.lat, frame.current.lst);
    const b = basis.current;
    b.m.makeBasis(b.e.set(...h.east), b.n.set(...h.north), b.z.set(...h.zenith));
    g.matrix.copy(b.m);
    g.matrixWorldNeedsUpdate = true;
  });
  const ring = useMemo(() => circleXY(R), []);
  const meridian = useMemo(() => sample(192, (t) => [0, Math.cos(t * TAU), Math.sin(t * TAU)], R * 1.002), []);
  const zenithLine = useMemo(() => [0, 0, -R, 0, 0, R], []);
  return (
    <group ref={group} matrixAutoUpdate={false}>
      <Fade on={() => shows(sim.current, "horizon", "horizon")}>
        <mesh>
          <circleGeometry args={[R, 128]} />
          <meshBasicMaterial color={SPHERE_COLORS.horizon} transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <GLine points={ring} color={SPHERE_COLORS.horizon} width={2.2} glow />
        <GLine points={zenithLine} color={SPHERE_COLORS.horizon} width={1} opacity={0.55} dashed />
        <Dot position={[0, 0, R]} color={SPHERE_COLORS.horizon} size={0.1} glow={glow} />
        <Dot position={[0, 0, -R]} color={SPHERE_COLORS.horizon} size={0.08} glow={glow} />
        <Dot position={[R, 0, 0]} color={SPHERE_COLORS.lagna} size={0.07} glow={glow} />
        <Anchor id="zenith" registry={registry} position={[0, 0, R]} />
        <Anchor id="nadir" registry={registry} position={[0, 0, -R]} />
        <Anchor id="north" registry={registry} position={[0, R * 1.06, 0]} />
        <Anchor id="east" registry={registry} position={[R * 1.06, 0, 0]} />
        <Anchor id="south" registry={registry} position={[0, -R * 1.06, 0]} />
        <Anchor id="west" registry={registry} position={[-R * 1.06, 0, 0]} />
        <Anchor id="horizon" registry={registry} position={[R * 0.7, -R * 0.7, 0]} />
      </Fade>
      <Fade on={() => shows(sim.current, "meridian", "horizon")}>
        <GLine points={meridian} color={SPHERE_COLORS.meridian} width={2} glow />
        <Anchor id="meridian" registry={registry} position={[0, -R * Math.cos(1.0), R * Math.sin(1.0)]} />
      </Fade>
    </group>
  );
}

/** A light from the Sun's direction, so the Earth shows day and night. */
function SunLight({ frame }: { frame: FrameRef }) {
  const light = useRef<THREE.DirectionalLight>(null);
  useFrame(() => {
    const v = eclipticVec(frame.current.sunLon, 0, frame.current.eps);
    light.current?.position.set(v[0] * 50, v[1] * 50, v[2] * 50);
  });
  return <directionalLight ref={light} intensity={2.6} color={illustration.amber92} />;
}

/** Moves every DOM label to its anchor; fades it with its layer and dims it on the sphere's far side. */
function LabelMover({ sim, registry }: { sim: SimRef; registry: LabelRegistry }) {
  const v = useRef(new THREE.Vector3());
  useFrame(({ camera, size }) => {
    const s = sim.current;
    const p = v.current;
    for (const { obj, el } of registry.values()) {
      if (!obj || !el) continue;
      let a = 1;
      let node: THREE.Object3D | null = obj;
      while (node && a > 0) {
        if (!node.visible) a = 0;
        else if (typeof node.userData.alpha === "number") a *= node.userData.alpha as number;
        node = node.parent;
      }
      const layer = el.dataset.layer as SphereLayerKey | undefined;
      if (!s.layers.labels || (layer && !s.layers[layer])) a = 0;
      if (a > 0.01) {
        obj.getWorldPosition(p);
        if (p.dot(camera.position) < 0 && el.dataset.dim !== "no") a *= 0.4;
        p.project(camera);
        if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05) a = 0;
      }
      el.style.opacity = a.toFixed(3);
      // A lifted label sits above its point, clear of the labels around it.
      if (a > 0.01) el.style.transform = `translate(${((p.x + 1) / 2) * size.width}px, ${((1 - p.y) / 2) * size.height}px) translate(-50%, ${el.dataset.lift ? "-170%" : "-50%"})`;
    }
  });
  return null;
}

/** The whole scene (inside the Canvas). */
/** Stars view: the equatorial frame with its north pole up the screen. */
const Q_STARS = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
/** Ground view targets: east → +x, zenith → +y (up), north → −z. */
const GROUND_TARGET = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1));

export function SphereScene({ sim, frame, registry }: Common & { registry: LabelRegistry }) {
  const sky = useRef<THREE.Group>(null);
  const blend = useRef(0);
  const glow = useDisposable(glowTexture);
  const scratch = useRef({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Vector3(), z: new THREE.Vector3(), n: new THREE.Vector3() });
  useFrame((_, dt) => {
    const s = sim.current;
    const g = sky.current;
    if (!g) return;
    // "With the Earth": the observer's horizon lies flat with the zenith up, and the sky wheels round the tilted pole.
    const goal = s.view === "ground" ? 1 : 0;
    blend.current = s.reducedMotion ? goal : blend.current + (goal - blend.current) * Math.min(1, dt * 2.2);
    const k = scratch.current;
    const h = horizonFrame(s.lat, frame.current.lst);
    k.m.makeBasis(k.e.set(...h.east), k.z.set(...h.zenith), k.n.set(...h.north)).transpose().premultiply(GROUND_TARGET);
    k.q.setFromRotationMatrix(k.m);
    g.quaternion.copy(Q_STARS).slerp(k.q, blend.current * blend.current * (3 - 2 * blend.current));
  }, -1);
  return (
    <>
      <Driver sim={sim} frame={frame} />
      <CameraRig sim={sim} />
      <ambientLight intensity={0.32} />
      {/* The equatorial frame, turned to the stars view or the observer's horizon. */}
      <group ref={sky}>
        <group>
          <SunLight frame={frame} />
          <Earth sim={sim} frame={frame} registry={registry} glow={glow} />
          <Shell />
          <Stars glow={glow} />
          <BrightStars sim={sim} registry={registry} glow={glow} />
          <EquatorialParts sim={sim} registry={registry} glow={glow} />
          <EclipticParts sim={sim} frame={frame} registry={registry} glow={glow} />
          <TiltArc sim={sim} frame={frame} registry={registry} />
          <CoordGrid sim={sim} frame={frame} registry={registry} />
          <Marker sim={sim} frame={frame} registry={registry} glow={glow} />
          <Horizon sim={sim} frame={frame} registry={registry} glow={glow} />
        </group>
      </group>
      <LabelMover sim={sim} registry={registry} />
    </>
  );
}
