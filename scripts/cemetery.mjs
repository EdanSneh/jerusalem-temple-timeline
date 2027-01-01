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
