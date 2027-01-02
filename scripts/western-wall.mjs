import * as THREE from 'three';
import { pavedSlab, pavingTexture } from '../src/textures/stone-textures.js';
import { createModelBuilder } from '../src/core/modeling.js';
import { lowerCourt, upperCourt, prayerY, upperCourtY, foundationDepth } from '../src/models/western-wall.js';

export function prayerCourtsScene(phase) {
  const builder = createModelBuilder();
  const modern = phase === 'courts-2026';
  const { use, material, box, joints, flushParts } = builder;
  const group = new THREE.Scene();
  group.name = 'Western Wall Plaza stone courts';
  use(group);
  const paving = material(0xcec8b9);
  const pavers = pavingTexture();
  if (modern) {
    pavers.rotation = -0.18;
    pavers.repeat.set(1.25, 1.85);
  }
  // The two courts are retained above the natural slope.
  pavedSlab(builder, lowerCourt, prayerY + 0.009, foundationDepth(lowerCourt, prayerY, 8.8) + 0.069, joints, 0xd9d3c6, pavers, 4.6);
  pavedSlab(builder, upperCourt, upperCourtY + 0.007, foundationDepth(upperCourt, upperCourtY, 7.0) + 0.047, joints, 0xcac3b8, pavers, 6.2);
  if (modern) {
    const [a, b] = upperCourt.slice(1, 3);
    const angle = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const point = (along, out) => [a[0] + along * Math.sin(angle) + out * Math.cos(angle),
      a[1] + along * Math.cos(angle) - out * Math.sin(angle)];
    for (let i = 0; i < 16; i++) {
      const top = THREE.MathUtils.lerp(upperCourtY, prayerY, i / 16);
      const [x, z] = point(38, i * 0.46 + 0.22);
      box(paving, x, top - 1.55, z, 0.48, 3.1, 55, angle, i % 2 ? 0.95 : 1);
    }
    for (const along of [11, 24, 52, 65]) {
      for (let i = 0; i < 16; i++) {
        const [x, z] = point(along, i * 0.46 + 0.22);
        const top = THREE.MathUtils.lerp(upperCourtY, prayerY, i / 16);
        box(builder.limestone, x, top - 1.12, z, 0.48, 3.14, 0.42, angle);
        box(builder.brightStone, x, top + 0.5, z, 0.48, 0.13, 0.5, angle);
      }
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const cx = -227.2 + i * 0.72;
      const top = THREE.MathUtils.lerp(upperCourtY + 0.02, prayerY + 0.14, i / 11);
      box(paving, cx, top - 1.53, 136.3, 0.74, 3.06, 44.7, -0.16);
    }
  }

  flushParts();
  return group;
}
