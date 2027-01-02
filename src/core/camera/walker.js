import { Box3, Matrix4, Ray, Vector3 } from 'three';
import R from '../../vendor/rapier.js';

await R.init();

export const eyeHeight = 1.7;
const halfHeight = 0.9;
const radius = 0.31;
const skin = 0.025;
const down = { x: 0, y: -1, z: 0 };
const patchRadius = 22;

// Extract only nearby visible triangles. Keep actual holes in arches and
// stepped surfaces, including the individual transforms of instanced masonry.
function nearbyGeometry(scene, center) {
  const groups = new Map();
  const bounds = new Box3();
  const instance = new Matrix4();
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3();
  const left = center.x - patchRadius,
    right = center.x + patchRadius;
  const near = center.z - patchRadius,
    far = center.z + patchRadius;
  function append(geometry, matrix, motion) {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    bounds.copy(geometry.boundingBox).applyMatrix4(matrix);
    if (bounds.max.x < left || bounds.min.x > right || bounds.max.z < near || bounds.min.z > far) return;
    // Ignore trim, leaves and other tiny details.
    if (bounds.max.x - bounds.min.x < 0.18 && bounds.max.z - bounds.min.z < 0.18) return;
    const { position } = geometry.attributes,
      index = geometry.index;
    const count = index?.count ?? position.count;
    const read = (v, i) => v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(matrix);
    let vertices = groups.get(motion);
    for (let i = 0; i < count; i += 3) {
      read(a, i);
      read(b, i + 1);
      read(c, i + 2);
      if (
        Math.max(a.x, b.x, c.x) < left ||
        Math.min(a.x, b.x, c.x) > right ||
        Math.max(a.z, b.z, c.z) < near ||
        Math.min(a.z, b.z, c.z) > far
      )
        continue;
      if (!vertices) groups.set(motion, (vertices = []));
      vertices.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
  }
  function visit(node, motion) {
    if (!node.visible || node.userData.noCollision) return;
    motion = node.userData.rise ?? motion;
    if (node.isInstancedMesh) {
      for (let i = 0; i < node.count; i++) {
        node.getMatrixAt(i, instance);
        append(node.geometry, instance.premultiply(node.matrixWorld), motion);
      }
    } else if (node.isMesh) append(node.geometry, node.matrixWorld, motion);
    for (const child of node.children) visit(child, motion);
  }
  scene.updateMatrixWorld(true);
  visit(scene, null);
  return groups;
}

export function createWalker(scene) {
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const body = world.createCollider(R.ColliderDesc.capsule(halfHeight - radius, radius));
  const controller = world.createCharacterController(skin);
  controller.enableAutostep(0.43, 0.19, false);
  controller.enableSnapToGround(0.46);
  controller.setMaxSlopeClimbAngle(Math.PI * 0.3);
  controller.setMinSlopeSlideAngle(Math.PI * 0.32);
  const center = new Vector3();
  const position = new Vector3();
  const solids = [];
  let grounded = false,
    velocity = 0;
  // From inside a closed solid the first upward crossing is an exit.
  // A downward-facing underside (e.g. a bridge) leaves the camera below it.
  function exitHeight(groups) {
    const feet = position.clone();
    feet.y -= halfHeight;
    const ray = new Ray(feet, new Vector3(0, 1, 0));
    const a = new Vector3(),
      b = new Vector3(),
      c = new Vector3(),
      hit = new Vector3();
    let nearest = Infinity,
      exit = false;
    for (const vertices of groups.values()) {
      for (let i = 0; i < vertices.length; i += 9) {
        a.fromArray(vertices, i);
        b.fromArray(vertices, i + 3);
        c.fromArray(vertices, i + 6);
        if (!ray.intersectTriangle(a, b, c, false, hit) || hit.y >= nearest) continue;
        nearest = hit.y;
        exit = b.sub(a).cross(c.sub(a)).y > 0;
      }
    }
    return exit ? nearest : null;
  }
  function rebuild() {
    center.copy(position);
    for (const { collider } of solids) world.removeCollider(collider, false);
    solids.length = 0;
    const groups = nearbyGeometry(scene, center);
    for (const [motion, vertices] of groups) {
      const indices = new Uint32Array(vertices.length / 3);
      for (let i = 0; i < indices.length; i++) indices[i] = i;
      const collider = world.createCollider(R.ColliderDesc.trimesh(new Float32Array(vertices), indices));
      solids.push({ collider, motion, start: motion?.y, offset: 0 });
    }
    world.step();
    return groups;
  }
  function place(eye) {
    position.copy(eye);
    position.y -= eyeHeight - halfHeight;
    const groups = rebuild();
    const exit = exitHeight(groups);
    if (exit !== null) position.y = exit + halfHeight + skin;
    // A solid can also intersect the side of the capsule. Move up just
    // enough to find clearance, leaving unobstructed camera poses intact.
    const rotation = body.rotation();
    for (let i = 0; i < 600; i++) {
      if (!world.intersectionWithShape(position, rotation, body.shape, undefined, undefined, body)) break;
      position.y += 0.15;
    }
    const floor = world.castRay(
      new R.Ray(position, down),
      halfHeight + skin + 0.01,
      true,
      undefined,
      undefined,
      body,
    );
    grounded = Boolean(floor);
    velocity = 0;
    body.setTranslation(position);
    return eyePosition();
  }
  function eyePosition() {
    return new Vector3(position.x, position.y + eyeHeight - halfHeight, position.z);
  }
  // Follow the smooth rise only. The horizontal and vertical shake is visual.
  function platforms() {
    let changed = false,
      lift = 0;
    for (const solid of solids) {
      if (!solid.motion) continue;
      const offset = solid.motion.y - solid.start;
      const dy = offset - solid.offset;
      if (!dy) continue;
      solid.offset = offset;
      solid.collider.setTranslation({ x: 0, y: offset, z: 0 });
      changed = true;
      if (dy <= 0) continue;
      const origin = { x: position.x, y: position.y - halfHeight + dy + 0.1, z: position.z };
      const distance = solid.collider.castRay(new R.Ray(origin, down), dy + 0.2, true);
      if (distance >= 0) lift = Math.max(lift, dy + 0.1 - distance + skin);
    }
    if (lift > 0) {
      position.y += lift;
      body.setTranslation(position);
      velocity = Math.max(velocity, 0);
    }
    if (changed) world.step();
  }
  function step(keys, yaw, seconds) {
    if (Math.max(Math.abs(position.x - center.x), Math.abs(position.z - center.z)) > patchRadius - 6)
      rebuild();
    platforms();
    if (!seconds) return eyePosition();
    const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 36 : 9;
    const dtTotal = Math.min(0.1, seconds);
    const steps = Math.max(1, Math.ceil(dtTotal * 90));
    const dt = dtTotal / steps,
      distance = (speed * dt) / Math.max(1, Math.hypot(forward, right));
    const x = (right * Math.cos(yaw) - forward * Math.sin(yaw)) * distance;
    const z = (-right * Math.sin(yaw) - forward * Math.cos(yaw)) * distance;
    for (let i = 0; i < steps; i++) {
      // Keep the jump arc up to its apex, then accelerate the descent.
      const gravity = velocity > 0 ? 16 : 48;
      velocity = Math.max(-104, velocity - gravity * dt);
      const y = velocity * dt;
      controller.computeColliderMovement(body, { x, y, z });
      const delta = controller.computedMovement();
      // A capsule can sink into a seam between large terrain triangles.
      // Sweep the center of the soles through the same downward movement.
      let landed = false;
      if (delta.y < 0) {
        const ray = new R.Ray(
          {
            x: position.x + delta.x,
            y: position.y - halfHeight + 0.05,
            z: position.z + delta.z,
          },
          down,
        );
        const hit = world.castRay(ray, 0.05 + skin - delta.y, true, undefined, undefined, body);
        if (hit) {
          delta.y = 0.05 + skin - hit.timeOfImpact;
          landed = true;
        }
      }
      position.add(delta);
      position.x = Math.max(Math.min(-2698, center.x), Math.min(Math.max(2698, center.x), position.x));
      position.z = Math.max(Math.min(-2648, center.z), Math.min(Math.max(2648, center.z), position.z));
      body.setTranslation(position);
      grounded = (landed || controller.computedGrounded()) && velocity <= 0;
      if (grounded || (velocity > 0 && delta.y < y * 0.5)) velocity = 0;
    }
    return eyePosition();
  }
  function jump() {
    if (grounded) {
      velocity = 6.6;
      grounded = false;
    }
  }
  return {
    get grounded() {
      return grounded;
    },
    place,
    step,
    jump,
    rebuild,
    free: () => world.free(),
  };
}
