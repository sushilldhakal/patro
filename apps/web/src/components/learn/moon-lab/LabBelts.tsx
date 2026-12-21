/**
 * What the calendar reads off the sky, drawn into the lab: the 12 rashis and
 * the 27 nakshatras as rings on the ecliptic (sidereal, set back by the
 * ayanamsha from the equinox), the sightlines from the Earth through the Sun
 * and the Moon out to those rings, and the Sun–Moon angle at the Earth marked
 * every 12° — one tithi a step.
 *
 * The rings are "at infinity": centred on the frame's own centre (the Sun or
 * the Earth), as directions do not depend on which one it is.
 */
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { visualScale } from "@vedic-patro/domain/learn/moon-lab";
import { LAB_AYANAMSHA_DEG } from "@vedic-patro/domain/learn/lab-scenes";
import { illustration, midnight } from "@vedic-patro/design-tokens";
import type { LabFrame, LabSim } from "./lab-sim";

const DEG = Math.PI / 180;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Ecliptic longitude → unit direction in the scene (y up). */
const dirAt = (lonDeg: number, out = new THREE.Vector3()) => out.set(Math.cos(lonDeg * DEG), 0, -Math.sin(lonDeg * DEG));

/** A name drawn once into a canvas and shown at a constant size on screen. */
function textSprite(text: string, color: string, height: number): THREE.Sprite {
  const font = typeof document !== "undefined" ? getComputedStyle(document.body).fontFamily : "sans-serif";
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d")!;
  const px = 44;
  g.font = `600 ${px}px ${font}`;
  canvas.width = Math.ceil(g.measureText(text).width) + 24;
  canvas.height = Math.ceil(px * 1.6);
  g.font = `600 ${px}px ${font}`;
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, canvas.width / 2, canvas.height / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, sizeAttenuation: false }));
  sprite.scale.set((height * canvas.width) / canvas.height, height, 1);
  return sprite;
}

function disposeTree(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material | undefined;
    if (mat) {
      (mat as THREE.SpriteMaterial).map?.dispose();
      mat.dispose();
    }
  });
}

/** A band between two radii, cut into `n` equal parts starting at `startLon`, each part named. */
function band(n: number, names: readonly string[], inner: number, outer: number, color: string, labelColor: string, labelHeight: number) {
  const group = new THREE.Group();
  const mat = () => new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false });
  for (const r of [inner, outer]) {
    const pts = Array.from({ length: 361 }, (_, i) => dirAt(i).multiplyScalar(r));
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat()));
  }
  const ticks: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const lon = LAB_AYANAMSHA_DEG + (i * 360) / n;
    ticks.push(dirAt(lon).multiplyScalar(inner), dirAt(lon).multiplyScalar(outer));
    const label = textSprite(names[i] ?? "", labelColor, labelHeight);
    label.position.copy(dirAt(lon + 180 / n).multiplyScalar((inner + outer) / 2));
    group.add(label);
  }
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticks), mat()));
  return group;
}

const MAX_TICKS = 31;
const ARC_POINTS = 96;

export function LabBelts({
  frame,
  sim,
  rashiNames,
  nakshatraNames,
}: {
  frame: MutableRefObject<LabFrame>;
  sim: MutableRefObject<LabSim>;
  rashiNames: readonly string[];
  nakshatraNames: readonly string[];
}) {
  const base = visualScale(1).sunDistance;
  const rashi = useMemo(
    () => band(12, rashiNames, base * 1.22, base * 1.32, midnight.saffron, illustration.amber77, 0.045),
    [rashiNames, base],
  );
  const nakshatra = useMemo(
    () => band(27, nakshatraNames, base * 1.35, base * 1.43, illustration.sky65, illustration.sky67, 0.032),
    [nakshatraNames, base],
  );
  useEffect(() => () => disposeTree(rashi), [rashi]);
  useEffect(() => () => disposeTree(nakshatra), [nakshatra]);

  const lines = useMemo(() => {
    const line = (color: string, n: number, opacity: number) =>
      new THREE.Line(
        new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
      );
    const ticks = new THREE.LineSegments(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_TICKS * 2 * 3), 3)),
      new THREE.LineBasicMaterial({ color: midnight.gold, transparent: true, opacity: 0.9, depthWrite: false }),
    );
    return { sun: line(midnight.gold, 2, 0.75), moon: line(illustration.sky67, 2, 0.75), arc: line(midnight.gold, ARC_POINTS, 0.95), ticks };
  }, []);
  useEffect(() => () => Object.values(lines).forEach(disposeTree), [lines]);

  const rings = useRef<THREE.Group>(null);
  const tmp = useRef({ d: new THREE.Vector3(), c: new THREE.Vector3() });

  useFrame(() => {
    const s = sim.current;
    const f = frame.current;
    const L = s.layers;
    const { d, c } = tmp.current;
    if (rings.current) rings.current.position.lerpVectors(f.sun, f.earth, smooth(s.blend));
    rashi.visible = L.rashi;
    nakshatra.visible = L.nakshatra;

    const reach = base * (L.nakshatra ? 1.43 : 1.32);
    const sightline = (l: THREE.Line, on: boolean, toward: THREE.Vector3) => {
      l.visible = on;
      if (!on) return;
      d.subVectors(toward, f.earth).normalize();
      const p = l.geometry.getAttribute("position") as THREE.BufferAttribute;
      p.setXYZ(0, f.earth.x, f.earth.y, f.earth.z);
      // Where the ray from the Earth meets the belt's outer circle (the belt is centred on the frame's centre).
      const centre = rings.current?.position ?? f.earth;
      c.subVectors(f.earth, centre);
      const b = c.dot(d);
      const t = -b + Math.sqrt(Math.max(0, b * b - (c.lengthSq() - reach * reach)));
      c.copy(f.earth).addScaledVector(d, t);
      p.setXYZ(1, c.x, c.y, c.z);
      p.needsUpdate = true;
      l.geometry.computeBoundingSphere();
    };
    sightline(lines.sun, L.sunLine, f.sun);
    sightline(lines.moon, L.moonLine, f.moon);

    lines.arc.visible = lines.ticks.visible = L.tithiArc;
    if (!L.tithiArc) return;
    const r = visualScale(s.bodySize).moonDistance * 0.55;
    const { sunLon, elongation } = f.state;
    const arc = lines.arc.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < ARC_POINTS; i++) {
      dirAt(sunLon + (elongation * i) / (ARC_POINTS - 1), d).multiplyScalar(r).add(f.earth);
      arc.setXYZ(i, d.x, d.y, d.z);
    }
    arc.needsUpdate = true;
    lines.arc.geometry.computeBoundingSphere();
    const tk = lines.ticks.geometry.getAttribute("position") as THREE.BufferAttribute;
    const n = Math.min(MAX_TICKS, Math.floor(elongation / 12) + 1);
    for (let i = 0; i < n; i++) {
      dirAt(sunLon + i * 12, d);
      c.copy(d).multiplyScalar(r * 0.9).add(f.earth);
      tk.setXYZ(i * 2, c.x, c.y, c.z);
      c.copy(d).multiplyScalar(r * 1.1).add(f.earth);
      tk.setXYZ(i * 2 + 1, c.x, c.y, c.z);
    }
    lines.ticks.geometry.setDrawRange(0, n * 2);
    tk.needsUpdate = true;
    lines.ticks.geometry.computeBoundingSphere();
  });

  return (
    <>
      <group ref={rings}>
        <primitive object={rashi} />
        <primitive object={nakshatra} />
      </group>
      <primitive object={lines.sun} />
      <primitive object={lines.moon} />
      <primitive object={lines.arc} />
      <primitive object={lines.ticks} />
    </>
  );
}
