/**
 * The Moon as seen from the Earth: a second, small view of the same Moon,
 * looked at along the true Earth→Moon line and lit by a light along the true
 * Sun→Moon line (real kilometres, not the drawing scale). Nothing is painted
 * on: the phase is the shading of a sphere under that light.
 *
 * The camera's "up" is the ecliptic north, so a waxing Moon is lit on the
 * right, as it is seen from the northern hemisphere.
 */
import { useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { illustration } from "@vedic-patro/design-tokens";
import { LAB_TEXTURES, toThree, type LabFrame } from "./lab-sim";

const DEG = Math.PI / 180;

function PhaseMoon({ frame }: { frame: MutableRefObject<LabFrame> }) {
  const moonMap = useLoader(THREE.TextureLoader, LAB_TEXTURES[3]!);
  const body = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.DirectionalLight>(null);
  const vRef = useRef({ dir: new THREE.Vector3(), sun: new THREE.Vector3() });
  useFrame(({ camera }) => {
    const s = frame.current.state;
    const v = vRef.current;
    // Earth is behind the camera, Moon at the origin.
    toThree(s.moonDir, v.dir);
    camera.position.copy(v.dir).multiplyScalar(-4.4);
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    toThree({ x: s.sun.x - s.moon.x, y: s.sun.y - s.moon.y, z: s.sun.z - s.moon.z }, v.sun).normalize();
    light.current?.position.copy(v.sun).multiplyScalar(10);
    if (body.current) body.current.rotation.y = s.moonSpin * DEG;
  });
  return (
    <>
      <directionalLight ref={light} intensity={3.2} color={illustration.amber92} />
      {/* Earthshine: the faint ashen light on the dark part of a crescent. */}
      <ambientLight intensity={0.05} />
      <mesh ref={body}>
        <sphereGeometry args={[1, 64, 48]} />
        <meshStandardMaterial map={moonMap} bumpMap={moonMap} bumpScale={1.2} roughness={1} metalness={0} />
      </mesh>
    </>
  );
}

export function MoonFromEarth({ frame }: { frame: MutableRefObject<LabFrame> }) {
  return (
    <Canvas camera={{ fov: 30, near: 0.1, far: 20 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <PhaseMoon frame={frame} />
    </Canvas>
  );
}
