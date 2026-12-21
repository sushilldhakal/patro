/**
 * Orbit lines, drawn from the same frame the bodies use.
 *
 * The big circle is one circle in both reference frames: centred on the Sun it
 * is the Earth's orbit, centred on the Earth it is the Sun's apparent yearly
 * path. Its centre slides with the frame blend, so the change of frame is seen
 * to be a change of origin and nothing else.
 */
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ASTRO, visualScale } from "@vedic-patro/domain/learn/moon-lab";
import { illustration, midnight } from "@vedic-patro/design-tokens";
import type { LabFrame, LabSim } from "./lab-sim";

const DEG = Math.PI / 180;

/** A closed line through `n` points of `at(angle)`. */
function loop(at: (a: number) => THREE.Vector3, color: string, opacity: number, n = 256): THREE.LineLoop {
  const pts = Array.from({ length: n }, (_, i) => at((i / n) * Math.PI * 2));
  return new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
}

function disposeLine(l: THREE.Line) {
  l.geometry.dispose();
  (l.material as THREE.Material).dispose();
}

export function LabOrbitPaths({ frame, sim }: { frame: MutableRefObject<LabFrame>; sim: MutableRefObject<LabSim> }) {
  const root = useRef<THREE.Group>(null);
  const big = useRef<THREE.Group>(null);
  const moonRing = useRef<THREE.Group>(null);
  const node = useRef<THREE.Group>(null);

  const lines = useMemo(() => {
    const i = ASTRO.moonInclinationDeg * DEG;
    return {
      // Unit circles, scaled each frame (the drawing scale can change).
      year: loop((a) => new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), midnight.gold, 0.32, 512),
      // The Moon's orbit with its node on +x, tilted by the true 5.145°.
      moon: loop((a) => new THREE.Vector3(Math.cos(a), Math.sin(a) * Math.sin(i), -Math.sin(a) * Math.cos(i)), illustration.sky65, 0.6),
      // The ecliptic at the Moon's distance, faint, so the tilt has something to be measured against.
      ecliptic: loop((a) => new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), midnight.mutedForeground, 0.14, 128),
      nodes: new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.08, 0, 0), new THREE.Vector3(1.08, 0, 0)]),
        new THREE.LineDashedMaterial({ color: midnight.vermilion, transparent: true, opacity: 0.55, dashSize: 0.04, gapSize: 0.03 }),
      ),
    };
  }, []);
  useEffect(() => {
    lines.nodes.computeLineDistances();
    return () => Object.values(lines).forEach(disposeLine);
  }, [lines]);

  useFrame(() => {
    const f = frame.current;
    const s = sim.current;
    if (!root.current || !big.current || !moonRing.current || !node.current) return;
    root.current.visible = s.orbits;
    const scale = visualScale(s.bodySize);
    big.current.position.lerpVectors(f.sun, f.earth, s.blend);
    big.current.scale.setScalar(scale.sunDistance);
    moonRing.current.position.copy(f.earth);
    moonRing.current.scale.setScalar(scale.moonDistance);
    // Ecliptic longitude L is a turn of L about the scene's y axis.
    node.current.rotation.y = f.state.nodeLon * DEG;
  });

  return (
    <group ref={root}>
      <group ref={big}>
        <primitive object={lines.year} />
      </group>
      <group ref={moonRing}>
        <primitive object={lines.ecliptic} />
        <group ref={node}>
          <primitive object={lines.moon} />
          <primitive object={lines.nodes} />
        </group>
      </group>
    </group>
  );
}
