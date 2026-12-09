/**
 * The lab's three bodies and the star field. Each reads the per-frame
 * {@link LabFrame} the scene computes from the shared model and places itself;
 * none of them computes astronomy of its own.
 */
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ASTRO, visualScale } from "@vedic-patro/domain/learn/moon-lab";
import { illustration, midnight } from "@vedic-patro/design-tokens";
import type { LabFrame, LabSim } from "./lab-sim";

type BodyProps = { frame: MutableRefObject<LabFrame>; sim: MutableRefObject<LabSim> };

const DEG = Math.PI / 180;

/** Disposes a resource the component built itself (loader-cached textures are not ours to free). */
function useDisposable<T extends { dispose: () => void }>(make: () => T, dep?: unknown): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(() => make(), [dep]);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

/** A soft radial falloff, drawn once into a canvas, for the Sun's corona. */
function glowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  const c = new THREE.Color(illustration.amber70);
  const tone = (a: number) => `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, ${a})`; // design-ok
  grad.addColorStop(0, tone(1));
  grad.addColorStop(0.18, tone(0.55));
  grad.addColorStop(0.45, tone(0.12));
  grad.addColorStop(1, tone(0));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** The Sun: self-lit, with a slowly churning surface, a corona, and the scene's only real light. */
export function LabSun({ frame, sim, map }: BodyProps & { map: THREE.Texture }) {
  const group = useRef<THREE.Group>(null);
  const corona = useRef<THREE.Sprite>(null);
  const surfaceMat = useRef<THREE.MeshBasicMaterial>(null);
  const churnMat = useRef<THREE.MeshBasicMaterial>(null);
  // Own copies: the loader caches textures, and drifting a shared one would move every other scene's Sun.
  const surface = useDisposable(() => {
    const t = map.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  }, map);
  const churn = useDisposable(() => {
    const t = map.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  }, map);
  const glow = useDisposable(glowTexture);

  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g) return;
    g.position.copy(frame.current.sun);
    g.scale.setScalar(visualScale(sim.current.bodySize).sunRadius);
    if (sim.current.reducedMotion) return;
    if (surfaceMat.current?.map) surfaceMat.current.map.offset.x += dt * 0.004;
    if (churnMat.current?.map) churnMat.current.map.offset.x -= dt * 0.007;
    corona.current?.scale.setScalar(4.6 + Math.sin(clock.elapsedTime * 0.8) * 0.12);
  });

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[1, 64, 48]} />
        <meshBasicMaterial ref={surfaceMat} map={surface} color={illustration.amber89} toneMapped={false} />
      </mesh>
      <mesh scale={1.012}>
        <sphereGeometry args={[1, 64, 48]} />
        <meshBasicMaterial ref={churnMat} map={churn} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <sprite ref={corona} scale={4.6}>
        <spriteMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>
      {/* decay 0: the light reaches Earth and Moon undimmed, as sunlight does across 1 AU at this scale. */}
      <pointLight intensity={3} decay={0} color={illustration.amber92} />
    </group>
  );
}

export const ATMOSPHERE_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
export const ATMOSPHERE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uSunDir;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float rim = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.5);
    float day = smoothstep(-0.25, 0.45, dot(vNormal, uSunDir));
    gl_FragColor = vec4(uColor * rim * day * 1.4, rim * day);
  }
`;

/** Earth: day map, drifting clouds, a sunlit atmospheric rim, its tilted axis and its sidereal spin. */
export function LabEarth({ frame, sim, map, clouds }: BodyProps & { map: THREE.Texture; clouds: THREE.Texture }) {
  const group = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const cloudMesh = useRef<THREE.Mesh>(null);
  const air = useRef<THREE.Mesh>(null);
  const sunDir = useRef(new THREE.Vector3());
  const atmosphere = useDisposable(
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

  useFrame(({ camera }, dt) => {
    const f = frame.current;
    const s = sim.current;
    if (!group.current || !tilt.current || !spin.current) return;
    group.current.position.copy(f.earth);
    group.current.scale.setScalar(visualScale(s.bodySize).earthRadius);
    // Pole (0, sin ε, cos ε) in ecliptic is (0, cos ε, −sin ε) in the scene: a turn of −ε about x.
    const target = s.tilt ? -ASTRO.earthTiltDeg * DEG : 0;
    tilt.current.rotation.x += (target - tilt.current.rotation.x) * Math.min(1, s.reducedMotion ? 1 : dt * 4);
    spin.current.rotation.y = f.state.earthSpin * DEG;
    if (cloudMesh.current && !s.reducedMotion) cloudMesh.current.rotation.y += dt * 0.01;
    sunDir.current.subVectors(f.sun, f.earth).normalize().transformDirection(camera.matrixWorldInverse);
    const mat = air.current?.material as THREE.ShaderMaterial | undefined;
    (mat?.uniforms.uSunDir?.value as THREE.Vector3 | undefined)?.copy(sunDir.current);
  });

  return (
    <group ref={group}>
      <group ref={tilt}>
        <group ref={spin}>
          <mesh>
            <sphereGeometry args={[1, 64, 48]} />
            <meshStandardMaterial map={map} roughness={0.85} metalness={0} />
          </mesh>
          <mesh ref={cloudMesh} scale={1.012}>
            <sphereGeometry args={[1, 64, 48]} />
            <meshStandardMaterial color={midnight.foam} alphaMap={clouds} transparent depthWrite={false} roughness={1} />
          </mesh>
        </group>
        {/* The spin axis, through both poles. */}
        <mesh>
          <cylinderGeometry args={[0.012, 0.012, 2.7, 6]} />
          <meshBasicMaterial color={midnight.mutedForeground} transparent opacity={0.7} />
        </mesh>
      </group>
      <mesh ref={air} scale={1.07} material={atmosphere}>
        <sphereGeometry args={[1, 64, 48]} />
      </mesh>
    </group>
  );
}

/**
 * The Moon, lit only by the Sun's light in the scene, so its phase is whatever
 * the geometry makes it. It turns once per orbit (synchronous rotation): the
 * map's centre — the near side — always faces the Earth.
 */
export function LabMoon({ frame, sim, map }: BodyProps & { map: THREE.Texture }) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!group.current || !body.current) return;
    group.current.position.copy(frame.current.moon);
    group.current.scale.setScalar(visualScale(sim.current.bodySize).moonRadius);
    // The map's centre (u = 0.5) sits on local +x; a turn of moonSpin about y aims it at the Earth.
    body.current.rotation.y = frame.current.state.moonSpin * DEG;
  });
  return (
    <group ref={group}>
      <mesh ref={body}>
        <sphereGeometry args={[1, 64, 48]} />
        <meshStandardMaterial map={map} bumpMap={map} bumpScale={1.2} roughness={1} metalness={0} />
      </mesh>
    </group>
  );
}

/** A fixed field of faint stars far outside every orbit, seeded so it never reshuffles. */
export function LabStars({ sim }: Pick<BodyProps, "sim">) {
  const points = useRef<THREE.Points>(null);
  const geometry = useDisposable(() => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const n = 2600;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const warm = new THREE.Color(illustration.amber85);
    const cool = new THREE.Color(illustration.sky67);
    const tint = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u) * 900;
      pos.set([r * Math.cos(a), u * 900, r * Math.sin(a)], i * 3);
      const b = 0.35 + rand() * 0.65;
      tint.copy(rand() < 0.5 ? warm : cool).lerp(new THREE.Color(1, 1, 1), 0.6).multiplyScalar(b);
      col.set([tint.r, tint.g, tint.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  });
  useFrame(() => {
    if (points.current) points.current.visible = sim.current.stars;
  });
  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial size={1.6} sizeAttenuation={false} vertexColors transparent opacity={0.9} depthWrite={false} />
    </points>
  );
}
