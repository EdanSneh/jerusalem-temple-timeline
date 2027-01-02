import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { moveCamera, turnInPlace } from '../src/core/camera/movement.js';

const camera = new PerspectiveCamera();
const orbit = new OrbitControls(camera);
function travel(keys, frames = 1, x = 0, z = 80) {
  orbit.target.set(0, 0, 0);
  camera.position.set(x, 60, z);
  orbit.update();
  const offset = camera.position.clone();
  const held = new Set(Array.isArray(keys) ? keys : [...keys].map(key => 'Key' + key));
  for (let i = 0; i < frames; i++) moveCamera(orbit, held, 1 / frames);
  assert.ok(camera.position.clone().sub(orbit.target).distanceTo(offset) < 1e-8);
  return orbit.target.clone();
}
function check(actual, x, z, y = 0) {
  assert.ok(actual.distanceTo(new Vector3(x, y, z)) < 1e-8);
}
check(travel('W'), 0, -66);
check(travel('S'), 0, 66);
check(travel('D'), 66, 0);
check(travel('A'), -66, 0);
check(travel('W', 60, 80, 0), -66, 0);
check(travel('D', 30, 80, 0), 0, -66);
check(travel('WASD'), 0, 0);
check(travel('W', 60, 0, 1000), 0, -360);
check(travel('WD', 120), 66 / Math.SQRT2, -66 / Math.SQRT2);
assert.ok(travel('W', 1, 0, 10).length() < travel('W').length());
check(travel(['Space'], 60), 0, 0, 66);
check(travel(['ShiftLeft']), 0, 0, -66);
check(travel(['ShiftRight']), 0, 0, -66);
check(travel(['ShiftLeft', 'ShiftRight']), 0, 0, -66);
check(travel(['Space', 'ShiftRight']), 0, 0);
check(travel(['KeyW', 'Space'], 60, 80, 0), -66 / Math.SQRT2, 0, 66 / Math.SQRT2);
console.log('WASD, Space and Shift direction, speed, diagonal travel and orbit framing passed');

camera.position.set(0, 0, 100);
orbit.target.set(0, 0, 0);
orbit.update();
const origin = camera.position.clone();
for (const [dx, dy] of [[Math.PI / 2, 0], [0, 1], [0, -1]]) {
  turnInPlace(orbit, dx, dy);
  assert.ok(camera.position.distanceTo(origin) < 1e-8);
  assert.ok(Math.abs(orbit.getDistance() - 100) < 1e-8);
  if (dy > 0) assert.ok(camera.getWorldDirection(new Vector3()).y > 0.8);
}
check(camera.getWorldDirection(new Vector3()), -1, 0);
moveCamera(orbit, new Set(['KeyW']), 1);
check(camera.position, -66, 100);
console.log('In-place turns, upward look and movement on the new heading passed');
