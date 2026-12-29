import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { TouchOrbit } from "../src/kit/learn/sphere3d/sim/touch-orbit.ts";

const settle = (o: TouchOrbit) => {
  for (let i = 0; i < 200; i++) o.update();
};

test("a sideways drag turns the camera about the target and keeps its distance", () => {
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(0, 0, 10);
  const o = new TouchOrbit(cam);
  o.turn(100, 0, 400);
  settle(o);
  assert.ok(Math.abs(cam.position.length() - 10) < 1e-9);
  // Dragging right swings the camera left (theta falls), as OrbitControls does.
  assert.ok(cam.position.x < -1, `x=${cam.position.x}`);
  assert.ok(Math.abs(cam.position.y) < 1e-9);
});

test("an up/down drag stops short of the poles", () => {
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(0, 0, 10);
  const o = new TouchOrbit(cam);
  o.turn(0, 100000, 400);
  settle(o);
  assert.ok(cam.position.y < 10 && cam.position.y > 9.99);
});

test("zoom holds to the distance limits and ignores bad factors; a disabled controller does nothing", () => {
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(0, 0, 10);
  const o = new TouchOrbit(cam);
  o.minDistance = 4;
  o.zoom(0.1);
  o.update();
  assert.ok(Math.abs(cam.position.length() - 4) < 1e-9);
  o.zoom(0);
  o.zoom(Number.NaN);
  o.update();
  assert.ok(Math.abs(cam.position.length() - 4) < 1e-9);
  o.enabled = false;
  o.turn(500, 0, 400);
  o.zoom(3);
  settle(o);
  assert.ok(Math.abs(cam.position.z - 4) < 1e-9);
});
