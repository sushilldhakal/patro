/**
 * The real stars of the twenty-seven नक्षत्र, hung on the sky just outside the
 * belt — each group joined into its figure.
 *
 * The belt's 13°20′ segments are an idea; these are what the idea was named
 * after. Mounted inside the belt's own frame (angle 0 = मेष, +y = ecliptic
 * north), so a star at longitude λ and latitude β sits where the belt says λ is.
 *
 * `litRef` names the group to light (0 = अश्विनी) or -1 for none: with one lit,
 * that figure blazes and the rest fall back to a faint sky; with none, every
 * group shines evenly. The frame loop eases between the two, so a group brightens
 * as the Moon walks into it rather than switching on.
 */

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { NAKSHATRA_STAR_GROUPS } from "@vedic-patro/domain/learn/nakshatra-stars";
import { disposeObject } from "@vedic-patro/drawing/learn/ecliptic-wheel-geometry";

/** Just outside the नक्षत्र ring (outer edge 32), so stars never sit on its labels. */
const STAR_R = 36;
const DEG = Math.PI / 180;

type Group = { core: THREE.SpriteMaterial; glow: THREE.SpriteMaterial; line: THREE.LineBasicMaterial; level: number };

/**
 * A soft round light, built from bytes rather than a canvas so the app's GL
 * (which has no DOM) draws it the same as the browser: white at the centre,
 * falling off like a star's glare.
 */
function glareTexture(size = 64) {
  const px = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x + 0.5) / size - 0.5;
      const dy = (y + 0.5) / size - 0.5;
      const r = Math.sqrt(dx * dx + dy * dy) * 2;
      const a = r >= 1 ? 0 : Math.exp(-r * r * 6) * (1 - r);
      const o = (y * size + x) * 4;
      px[o] = px[o + 1] = px[o + 2] = 255;
      px[o + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(px, size, size, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

function starAt(lon: number, lat: number, r: number) {
  const l = lon * DEG;
  const b = lat * DEG;
  return new THREE.Vector3(r * Math.cos(b) * Math.cos(l), r * Math.sin(b), -r * Math.cos(b) * Math.sin(l));
}

export function NakshatraStars({ visible, litRef }: { visible: boolean; litRef: { readonly current: number } }) {
  const { root, groups } = useMemo(() => {
    const root = new THREE.Group();
    const map = glareTexture();
    const groups: Group[] = NAKSHATRA_STAR_GROUPS.map((g) => {
      const core = new THREE.SpriteMaterial({ map, color: 0xfff8ea, transparent: true, depthWrite: false });
      const glow = new THREE.SpriteMaterial({
        map,
        color: 0x8fb8ff,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.LineBasicMaterial({ color: 0x9fb8ff, transparent: true, depthWrite: false });
      const pts = g.stars.map(([lon, lat]) => starAt(lon, lat, STAR_R));
      g.stars.forEach(([, , mag], i) => {
        /* Brighter star, bigger light: magnitude 0 ≈ 1.6, magnitude 5 ≈ 0.55 across. */
        const r = Math.min(1.6, Math.max(0.55, 1.6 - 0.21 * mag));
        const c = new THREE.Sprite(core);
        c.position.copy(pts[i]!);
        c.scale.setScalar(r);
        const h = new THREE.Sprite(glow);
        h.position.copy(pts[i]!);
        h.scale.setScalar(r * 4);
        root.add(c, h);
      });
      if (g.links.length) {
        const geo = new THREE.BufferGeometry().setFromPoints(g.links.flatMap(([a, b]) => [pts[a]!, pts[b]!]));
        root.add(new THREE.LineSegments(geo, line));
      }
      return { core, glow, line, level: 0.6 };
    });
    return { root, groups };
  }, []);
  useEffect(
    () => () => {
      disposeObject(root);
      groups[0]?.core.map?.dispose();
    },
    [root, groups],
  );

  useFrame((state, dt) => {
    if (!visible) return;
    const lit = litRef.current;
    const k = Math.min(1, dt * 4);
    const t = state.clock.elapsedTime;
    groups.forEach((g, i) => {
      const target = lit < 0 ? 0.7 : i === lit ? 1 : 0.22;
      g.level += (target - g.level) * k;
      const lv = g.level;
      /* The lit figure breathes a little, so the eye finds it. */
      const pulse = i === lit ? 0.85 + 0.15 * Math.sin(t * 2.4) : 1;
      g.core.opacity = 0.3 + 0.7 * lv;
      g.glow.opacity = (0.05 + 0.6 * lv * lv) * pulse;
      g.line.opacity = 0.05 + 0.65 * lv * lv;
    });
  });

  return <primitive object={root} visible={visible} />;
}
