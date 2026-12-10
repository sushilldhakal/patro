/**
 * The sankranti page's parts of the Sun-centred scene, drawn over the
 * solar-year scene's Sun, orbit, Earth and sight line (../solar-year/YearParts):
 * the sidereal ring with its twelve sankranti boundaries, the selected month's
 * 30° arc and its entry and exit points, the arc the Sun has covered this
 * month, the tropical ring with the equinox and solstice markers, and the
 * ayanamsha arc between the same numbered longitude on the two rings. No part
 * computes astronomy of its own: angles come from ./sank-sim, the Sun's place
 * from @vedic-patro/domain.
 */
import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Line2 } from "three/examples/jsm/lines/Line2.js";
import { siderealSun } from "@vedic-patro/domain/learn/sankranti-lab";
import { apsides } from "@vedic-patro/domain/learn/seasons";
import { Anchor, Dot, Fade, GLine } from "../celestial-sphere/SphereScene";
import { blank, sample, setLine, shows } from "../celestial-sphere/sphere-kit";
import type { LabelRegistry, SphereLayerKey, SphereSim } from "../celestial-sphere/sphere-sim";
import { RING_SID, RING_TROP, earthWorld, worldAt } from "../solar-year/year-sim";
import { SANK_COLORS as C, sidZero, tropZero, type SankState } from "./sank-sim";

const DEG = Math.PI / 180;
const SEL_N = 48;
const PROG_N = 64;
const OFF_N = 48;

type Props = {
  sim: MutableRefObject<SphereSim>;
  sk: MutableRefObject<SankState>;
  registry: LabelRegistry;
  glow: THREE.Texture;
};

const on = (s: SphereSim, part: string, layer?: SphereLayerKey) => s.space && shows(s, part, layer);
const arc = (r: number, from: number, to: number, n: number, h = 0) => sample(n, (t) => worldAt(from + (to - from) * t, r, h));

/** A ring of twelve 30° signs turned to its zero; label anchors for names and degrees. */
function Ring({ sim, r, color, angle, part, layer, prefix, boundaries, registry, glow }: Omit<Props, "sk"> & { r: number; color: string; angle: () => number; part: string; layer: SphereLayerKey; prefix: string; boundaries: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.rotation.y = angle() * DEG;
  });
  const ring = useMemo(() => arc(r, 0, 360, 240), [r]);
  const ticks = useMemo(() => Array.from({ length: 12 }, (_, k) => [...worldAt(k * 30, r - 0.45), ...worldAt(k * 30, r + 0.45)]), [r]);
  const out = r > RING_TROP ? 1.15 : -1.1;
  return (
    <Fade on={() => on(sim.current, part, layer)}>
      <group ref={g}>
        <GLine points={ring} color={color} width={1.8} opacity={0.85} glow />
        {ticks.map((p, k) => (
          <GLine key={k} points={p} color={color} width={k === 0 ? 3.2 : 1.4} opacity={k === 0 ? 1 : 0.75} />
        ))}
        {boundaries ? Array.from({ length: 12 }, (_, k) => <Dot key={k} position={worldAt(k * 30, r)} color={color} size={k === 0 ? 0.2 : 0.13} glow={glow} />) : null}
        {Array.from({ length: 12 }, (_, k) => (
          <Anchor key={`n${k}`} id={`${prefix}-name-${k}`} registry={registry} position={worldAt(k * 30 + 15, r + out * 0.55)} />
        ))}
        {Array.from({ length: 12 }, (_, k) => (
          <Anchor key={`d${k}`} id={`${prefix}-deg-${k}`} registry={registry} position={worldAt(k * 30, r + out * 1.25)} />
        ))}
      </group>
    </Fade>
  );
}

/** The selected solar month: its 30° arc and its entry (sankranti) and exit points, on the sidereal ring. */
function Selected({ sim, sk, registry, glow }: Props) {
  const g = useRef<THREE.Group>(null);
  const line = useRef<Line2[]>([]);
  const entry = useRef<THREE.Group>(null);
  const exit = useRef<THREE.Group>(null);
  const drawn = useRef(-1);
  useFrame(() => {
    const s = sim.current;
    const { sys, rashi } = sk.current;
    if (g.current) g.current.rotation.y = sidZero(sys, s.timeMs) * DEG;
    if (drawn.current === rashi) return;
    drawn.current = rashi;
    setLine(line.current, arc(RING_SID, rashi * 30, rashi * 30 + 30, SEL_N, 0.04));
    entry.current?.position.set(...worldAt(rashi * 30, RING_SID, 0.05));
    exit.current?.position.set(...worldAt(rashi * 30 + 30, RING_SID, 0.05));
  });
  return (
    <Fade on={() => on(sim.current, "sSel")}>
      <group ref={g}>
        <GLine points={blank(SEL_N)} color={C.sid} width={8} opacity={0.55} glow lineRef={line} />
        <group ref={entry}>
          <Dot position={[0, 0, 0]} color={C.sun} size={0.3} glow={glow} />
          <Anchor id="s-entry" registry={registry} position={[0, 0.9, 0]} />
        </group>
        <group ref={exit}>
          <Dot position={[0, 0, 0]} color={C.sid} size={0.22} glow={glow} />
          <Anchor id="s-exit" registry={registry} position={[0, 0.9, 0]} />
        </group>
      </group>
    </Fade>
  );
}

/** The arc the Sun has covered since this month's sankranti, just inside the sidereal ring. */
function Progress({ sim, sk, registry }: Omit<Props, "glow">) {
  const g = useRef<THREE.Group>(null);
  const line = useRef<Line2[]>([]);
  const tip = useRef<THREE.Group>(null);
  const last = useRef(Number.NaN);
  useFrame(() => {
    const s = sim.current;
    if (!on(s, "sProgress")) return;
    const { sys } = sk.current;
    if (g.current) g.current.rotation.y = sidZero(sys, s.timeMs) * DEG;
    const lon = siderealSun(s.timeMs, sys);
    if (Math.abs(lon - last.current) < 0.005) return;
    last.current = lon;
    const from = Math.floor(lon / 30) * 30;
    setLine(line.current, arc(RING_SID - 0.4, from, Math.max(from + 0.01, lon), PROG_N, 0.02));
    tip.current?.position.set(...worldAt((from + lon) / 2, RING_SID - 1.3));
  });
  return (
    <Fade on={() => on(sim.current, "sProgress")}>
      <group ref={g}>
        <GLine points={blank(PROG_N)} color={C.sun} width={4.5} glow lineRef={line} />
        <group ref={tip}>
          <Anchor id="s-progress" registry={registry} position={[0, 0, 0]} />
        </group>
      </group>
    </Fade>
  );
}

/** Equinox and solstice markers: tropical 0°, 90°, 180°, 270°. */
function Seasons({ sim, sk, registry, glow }: Props) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.rotation.y = tropZero(sk.current.sys, sim.current.timeMs) * DEG;
  });
  return (
    <Fade on={() => on(sim.current, "sSeason", "seasons")}>
      <group ref={g}>
        {[0, 90, 180, 270].map((l, i) => (
          <group key={l} position={worldAt(l, RING_TROP)}>
            <GLine points={[...worldAt(l, -0.7), ...worldAt(l, 0.7)]} color={C.trop} width={3} />
            <Dot position={[0, 0, 0]} color={C.trop} size={0.24} glow={glow} />
            <Anchor id={`s-season-${i}`} registry={registry} position={worldAt(l, -1.4, 0.4)} />
          </group>
        ))}
      </group>
    </Fade>
  );
}

/** The ayanamsha between the same numbered longitude on the two rings (e.g. 0°: equinox → Mesha). */
function Offsets({ sim, sk, registry }: Omit<Props, "glow">) {
  const lines = [useRef<Line2[]>([]), useRef<Line2[]>([])];
  const mids = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const spokes = [useRef<Line2[]>([]), useRef<Line2[]>([])];
  useFrame(() => {
    const s = sim.current;
    if (!on(s, "sOffset", "trails")) return;
    const { sys, offsets } = sk.current;
    const t0 = tropZero(sys, s.timeMs);
    const s0 = sidZero(sys, s.timeMs);
    const r = (RING_TROP + RING_SID) / 2;
    for (let i = 0; i < 2; i++) {
      const l = offsets[i];
      const show = l !== undefined;
      for (const ln of [...lines[i]!.current, ...spokes[i]!.current]) ln.visible = show;
      if (!show) {
        mids[i]!.current?.position.set(0, -999, 0);
        continue;
      }
      // Angles grow anticlockwise in the star frame; the sidereal zero lies ahead of the tropical one by the ayanamsha.
      const a = t0 + l;
      const b = s0 + l;
      const end = b < a - 180 ? b + 360 : b > a + 180 ? b - 360 : b;
      setLine(lines[i]!.current, arc(r, a, end, OFF_N, 0.06));
      setLine(spokes[i]!.current, [...worldAt(end, 2.4), ...worldAt(end, RING_SID + 0.5)]);
      mids[i]!.current?.position.set(...worldAt((a + end) / 2, r + 0.9, 0.3));
    }
  });
  return (
    <Fade on={() => on(sim.current, "sOffset", "trails")}>
      {[0, 1].map((i) => (
        <group key={i}>
          <GLine points={blank(OFF_N)} color={C.arc} width={4} glow lineRef={lines[i]} />
          <GLine points={[0, 0, 0, 1, 0, 0]} color={C.sid} width={1.4} opacity={0.6} dashed lineRef={spokes[i]} />
          <group ref={mids[i]}>
            <Anchor id={`s-offset-${i}`} registry={registry} position={[0, 0, 0]} />
          </group>
        </group>
      ))}
    </Fade>
  );
}

/** Perihelion and aphelion of the shown year on the Earth's orbit (pages that list "sApsis"). */
function Apsides({ sim, registry, glow }: Omit<Props, "sk">) {
  const pts = useRef<(THREE.Group | null)[]>([]);
  const year = useRef(NaN);
  useFrame(() => {
    const y = new Date(sim.current.timeMs).getUTCFullYear();
    if (y === year.current || !on(sim.current, "sApsis")) return;
    year.current = y;
    const ap = apsides(y);
    pts.current[0]?.position.set(...earthWorld(ap.perihelion));
    pts.current[1]?.position.set(...earthWorld(ap.aphelion));
  });
  return (
    <Fade on={() => on(sim.current, "sApsis", "seasons")}>
      {["peri", "aph"].map((k, i) => (
        <group key={k} ref={(g) => void (pts.current[i] = g)}>
          <Dot position={[0, 0, 0]} color={C.arc} size={0.2} glow={glow} />
          <Anchor id={`s-${k}`} registry={registry} position={[0, 0.9, 0]} />
        </group>
      ))}
    </Fade>
  );
}

export function SankParts(props: Props) {
  const { sim, sk, registry, glow } = props;
  const root = useRef<THREE.Group>(null);
  useFrame(() => {
    if (root.current) root.current.visible = sim.current.space;
  });
  return (
    <group ref={root}>
      <Ring sim={sim} r={RING_SID} color={C.sid} angle={() => sidZero(sk.current.sys, sim.current.timeMs)} part="sSid" layer="stellar" prefix="s-sid" boundaries registry={registry} glow={glow} />
      <Ring sim={sim} r={RING_TROP} color={C.trop} angle={() => tropZero(sk.current.sys, sim.current.timeMs)} part="sTrop" layer="equinox" prefix="s-trop" boundaries={false} registry={registry} glow={glow} />
      <Selected {...props} />
      <Progress sim={sim} sk={sk} registry={registry} />
      <Seasons {...props} />
      <Offsets sim={sim} sk={sk} registry={registry} />
      <Apsides sim={sim} registry={registry} glow={glow} />
    </group>
  );
}
