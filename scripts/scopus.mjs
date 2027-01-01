import { Scene } from 'three';
import { createModelBuilder } from '../src/core/modeling.js';
import { terrainHeight } from '../src/core/background.js';
import { bench } from '../src/models/ground.js';
import { x, y, z, pad } from '../src/models/mount-scopus.js';

export function scopusScene(phase) {
  const scene = new Scene();
  scene.name = phase;
  scene.userData = { landmark: 'hebrew-university', reconstruction: true };
  const builder = createModelBuilder();
  const { use, box, material, flushParts, limestone, ashlar, marble, recess } = builder;
  use(scene);
  const redRoof = material(0x9b6850);
  box(ashlar, x - 18, pad.center, z - 24, 37, pad.height, 32);
  box(limestone, x - 18, y + 3.6, z - 24, 30, 7.2, 23);
  box(redRoof, x - 18, y + 7.32, z - 24, 31.5, 0.6, 24.3);
  box(limestone, x - 18, y + 7.92, z - 24, 31.3, 0.7, 24.18);
  box(marble, x - 18, y + 0.56, z - 10, 28, 1.1, 6.1);
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      box(recess, x - 18 + i * 5, y + 4.32, z - 24 + 11.54 * side, 1.58, 2.68, 0.11);
    }
  }
  for (let i = 0; i < 12; i++) {
    const cx = x - 36 + i % 6 * 4.05;
    const cz = z + 1 + Math.floor(i / 6) * 3.8;
    box(marble, cx, terrainHeight(cx, cz) + 0.21, cz, 2.5, 0.74, 1.52, -0.055);
  }
  flushParts();

  return scene;
}
