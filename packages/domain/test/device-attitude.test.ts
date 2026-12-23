import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";

import { cameraEulerFromQuaternion, deviceOrientationToCameraQuaternion } from "../src/astronomy/sky3d/device-attitude.ts";
import { almucantarStepForFov, verticalCapDeg } from "../src/astronomy/sky3d/sky-geometry.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≉ ${b}`);

test("phone upright facing north looks at the north horizon, level", () => {
  const e = cameraEulerFromQuaternion(deviceOrientationToCameraQuaternion(0, 90, 0, 0, new THREE.Quaternion()));
  near(e.yaw, 0);
  near(e.pitch, 0);
  near(e.roll, 0);
});

test("turned into landscape, the camera rolls with the screen but still faces the same way", () => {
  const e = cameraEulerFromQuaternion(deviceOrientationToCameraQuaternion(0, 90, 0, 90, new THREE.Quaternion()));
  near(e.yaw, 0);
  near(e.pitch, 0);
  near(Math.abs(e.roll), Math.PI / 2);
});

test("wide sky: 10° almucantars, verticals stop at the 80° ring", () => {
  assert.equal(almucantarStepForFov(120), 600);
  assert.equal(verticalCapDeg(900), 80);
  assert.equal(verticalCapDeg(300), 85);
});
