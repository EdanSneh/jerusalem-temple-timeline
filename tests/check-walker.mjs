import assert from 'node:assert/strict';
import { Scene, Mesh, BoxGeometry, Vector3, PerspectiveCamera } from 'three';
import { createWalker } from '../src/core/camera/walker.js';
import { createLandmarkTransition } from '../src/transitions/landmarks.js';

const scene = new Scene();
const floor = new Mesh(new BoxGeometry(150, 2, 150));
floor.position.y = -1;
scene.add(floor);
const walker = createWalker(scene);
const spawn = () => walker.place(new Vector3(0, 1.725, 0));
function advance(keys, frames = 60) {
  let p;
  for (let i = 0; i < frames; i++) p = walker.step(new Set(keys), 0, 1 / 60);
  return p;
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.1, actual + ' vs ' + expected);
const air = new Vector3(3, 20, -4);
assert.ok(walker.place(air).distanceTo(air) < 1e-8);
near(advance([], 30).y, 13.9);
near(advance([], 24).y, 1.725);
// A long fall reaches the speed cap and still lands on the surface.
walker.place(new Vector3(0, 400, 0));
const high = advance([], 150);
near(high.y - advance([], 60).y, 104);
near(advance([], 90).y, 1.725);
near(spawn().y, 1.725);
near(advance(['KeyW']).z, -9);
spawn();
assert.ok(advance(['KeyW', 'ShiftLeft']).z < -35);
spawn();
walker.jump();
const apex = advance([], 24);
assert.ok(apex.y > 2.9);
walker.jump();
near(advance([], 18).y, 1.725);
const wall = new Mesh(new BoxGeometry(6, 4, 0.2));
wall.position.set(0, 2, -4);
scene.add(wall);
spawn();
near(advance(['KeyW', 'ShiftRight']).z, -3.56);
scene.remove(wall);
const roof = new Mesh(new BoxGeometry(10, 4, 10));
roof.position.y = 2;
scene.add(roof);
near(walker.place(new Vector3(0, 2, 0)).y, 5.725);
roof.position.y = 8;
near(spawn().y, 1.725);
roof.position.y = 2;
const animation = createLandmarkTransition([{ group: roof, depth: 4 }]);
animation.animate(0);
spawn();
for (let i = 1; i <= 110; i++) {
  animation.animate(i / 60);
  near(advance([], 1).y, 5.725 + roof.userData.rise.y);
}
animation.reset();
scene.remove(roof);
walker.rebuild();
near(advance([]).y, 1.725);
walker.free();
console.log('Human walk, sprint, jump, wall, moving roof and gravity passed');

// Drive the real key handler and physics without letting any timers elapse.
const { bindMovement } = await import('../src/core/camera/movement.js');
const camera = new PerspectiveCamera();
camera.position.set(0, 1.725, 0);
const button = { addEventListener(_, handler) { this.toggle = handler; }, setAttribute() {} };
const canvas = { addEventListener() {}, focus() {} };
globalThis.document = Object.assign(new EventTarget(), {
  querySelector: selector => selector === '#movement-mode' ? button : { textContent: '' },
  closest: () => null,
});
globalThis.window = new EventTarget();
let frame;
globalThis.requestAnimationFrame = callback => { frame = callback; return 1; };
globalThis.cancelAnimationFrame = () => { frame = undefined; };
const movement = bindMovement({
  object: camera, domElement: canvas, target: new Vector3(), getDistance: () => 1, getAzimuthalAngle: () => 0, update() {},
}, scene, () => {});
const space = (type, repeat = false) => document.dispatchEvent(
  Object.assign(new Event(type, { cancelable: true }), { code: 'Space', key: ' ', repeat }),
);
await button.toggle();
assert.ok(movement.human);
const initialHeight = camera.position.y;
space('keydown');
assert.ok(frame, 'The first press must schedule physics immediately');
frame(performance.now() + 16);
assert.ok(camera.position.y > initialHeight, 'The camera rises on the first frame');
space('keydown', true);
assert.ok(movement.human, 'Holding Space must not toggle flight');
space('keyup');
const airborneHeight = camera.position.y;
space('keydown');
assert.ok(!movement.human, 'The second press switches to flight');
assert.equal(camera.position.y, airborneHeight);
assert.equal(frame, undefined);
console.log('Immediate jump, held Space and double-tap flight passed');
