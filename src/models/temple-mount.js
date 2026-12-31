import * as THREE from 'three';
import { ashlarTexture, masonryTexture, pavedSurface, pavingTexture } from '../core/stone-textures.js';
import { templeMountDeckY, templeMountOutline } from './site-plan.js';
import { bench } from './ground.js';
import { createWesternWall, westernFace } from './western-wall.js';

export function createTempleMount(builder, detail) {
  const group = new THREE.Group();
  group.name = 'Temple Mount platform and retaining walls';
  const { use, boxBetween, slab, solid, material, flushParts, brightStone, random } = builder;
  use(group);
  const ancientStone = material(0xc9b48d);
  ancientStone.map = ashlarTexture();
  const distantStone = material(0xc9b48d);
  distantStone.color.multiplyScalar(0.86);
  distantStone.map = masonryTexture();
  const paving = material(0xc8baa4);
  const pavers = pavingTexture();

  const enclosure = templeMountOutline;
  const winding = THREE.ShapeUtils.isClockWise(enclosure.map(p => new THREE.Vector2(...p))) ? -1 : 1;

  // Continuous retaining walls sit below the planted and paved esplanade.
  slab(enclosure, -0.18, 46.8, material(0xae997b));
  slab(enclosure, 0.045, 0.4, paving);
  pavedSurface(group, enclosure, templeMountDeckY, 0xd0c3aa, pavers, 9.7);
  const perimeter = new Map();
  for (let edge = 1; edge < enclosure.length; edge++) {
    const a = enclosure[edge - 1];
    const b = enclosure[edge];
    if ([a, b].every(([x, z]) => x < -131 && x > -148 && z >= westernFace[0][1] && z <= westernFace[1][1])) continue;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 0.02) continue;
    const dx = (b[0] - a[0]) / length;
    const dz = (b[1] - a[1]) / length;
    const outward = (t, o) => [a[0] + t * dx + dz * o * winding, a[1] + t * dz - dx * o * winding];
    const [mx, mz] = outward(length / 2, 4);
    const base = bench(mx, mz, Math.abs(dx)*length+8, Math.abs(dz)*length+8, -20);
    const startY = Math.min(-2, base.bottom);
    const key = `${Math.floor(mx / 130)},${Math.floor(mz / 130)}`;
    if (!perimeter.has(key)) perimeter.set(key, { anchor: [mx, 0, mz], walls: [new THREE.Group(), new THREE.Group()] });
    const { walls } = perimeter.get(key);
    use(walls[0]);
    for (let y = startY + 0.6, row = 0; y < 1.1; y += 1.09, row++) {
      const step = y > -8.3 ? 2.4 : 4.7;
      for (let t = (row % 2 ? -0.5 : 0) * step; t < length; t += step) {
        const start = Math.max(0, t) + 0.018;
        const end = Math.min(length, t + step) - 0.018;
        if (end <= start) continue;
        boxBetween(ancientStone, outward(start, 0.16), outward(end, 0.16), y, 1.05, 0.39, 0.71 + random() * 0.27);
      }
    }
    flushParts();
    use(walls[1]);
    const height = 0.88 - startY;
    const simpleWall = new THREE.BoxGeometry(length, height, 0.41);
    const uv = simpleWall.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * length / 16, uv.getY(i) * height / 8.72);
    }
    const [x, z] = outward(length / 2, 0.19);
    solid(simpleWall, distantStone, x, (startY + 0.88) / 2, z, -Math.atan2(dz, dx));
    use(group);
    boxBetween(brightStone, a, b, 0.94, 0.45, 1.12);
    flushParts();
  }
  for (const { anchor, walls } of perimeter.values()) {
    detail.add(group, anchor, [[298, walls[0]], [Infinity, walls[1]]]);
  }
  use(group);

  const westernWall = createWesternWall(builder);
  group.add(westernWall.wall, westernWall.notes);
  return { group, westernWall };
}
