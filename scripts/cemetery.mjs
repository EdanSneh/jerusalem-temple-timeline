import { bench } from '../src/models/ground.js';
import { x, z } from '../src/models/mount-of-olives-cemetery.js';
import { Scene } from 'three';
import { createModelBuilder } from '../src/core/modeling.js';
import { terrainHeight } from '../src/core/background.js';

export function burialCaveScene() {
  // Preserve the original map's random sequence at the start of the caves.
  const builder = createModelBuilder(947641981);
  const scene = new Scene();
  scene.name = 'burial-caves';
  scene.userData = { landmark: 'olives-cemetery', reconstruction: true };
  const { use, box, random, material, flushParts, limestone, recess } = builder;
  use(scene);
  const facing = material(0xb3a386);
  for (let i = 0; i < 9; i++) {
    const cx = 454 + i % 3 * 11 + random() * 3;
    const cz = 104 + i * 9;
    const cy = terrainHeight(cx, cz) - 0.12;
    const width = 4.5 + random() * 2.3;
    // Stone surrounds suggest caves cut into the rising hillside.
    box(facing, cx + 1.95, cy + 1.0, cz, 4.5, 2.4, width);
    box(limestone, cx - 0.53, cy + 1.34, cz, 0.72, 2.99, width - 0.32);
    box(recess, cx - 0.93, cy + 0.76, cz, 0.09, 1.68, 1.32);
    box(facing, cx - 1.0, cy + 1.77, cz, 0.48, 0.42, 1.75);
  }
  flushParts();

  return scene;
}

export function cemeteryScene(phase) {
  const scene = new Scene();
  scene.name = phase;
  scene.userData = { landmark: 'olives-cemetery', reconstruction: true };
  const { use, box, material, flushParts } = createModelBuilder();
  const facing = material(0xb3a386);
  const stone = [material(0xd0b991), material(0xe1cdaa), material(0xbfac8e)];
  use(scene);
  for (let terrace = 0; terrace < 9; terrace++) {
    const cx = x - 31 + terrace * 8.5;
    for (let row = 0; row < 9; row++) {
      const cz = z - 50 + row * 12.8 + Math.sin(terrace * 0.8) * 6;
      if ((terrace === 0 || terrace > 6) && (row === 0 || row > 6)) continue;
      const cy = terrainHeight(cx, cz);
      const tone = stone[(terrace * 2 + row) % stone.length];
      box(facing, cx - 2.7, cy - 0.45, cz, 0.85, 2.5, 12.52);
      if (phase === 'representative') {
        for (let i = 0; i < 7; i++) {
          const sz = cz - 5.25 + i * 1.55;
          const sx = cx + (i % 2) * 2.55;
          const grave = bench(sx, sz, 2.54, 1.19);
          const sy = grave.top;
          box(stone[(row + i) % 3], sx, grave.center + 0.32, sz, 2.28, grave.height + 0.64, 0.97, 0.06);
          box(tone, sx, sy + 0.69, sz, 2.46, 0.13, 1.04, 0.06);
        }
      } else {
        const rowPad = bench(cx + 0.9, cz, 4.1, 10.35);
        box(tone, cx + 0.9, rowPad.center + 0.36, cz, 4.1, rowPad.height + 0.72, 10.35);
      }
    }
  }
  flushParts();
  return scene;
}
