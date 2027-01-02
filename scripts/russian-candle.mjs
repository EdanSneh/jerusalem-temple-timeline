import { Scene } from 'three';
import { createModelBuilder } from '../src/core/modeling.js';
import { createTowerParts } from './tower-parts.mjs';
import { russianPad } from '../src/models/ascension-towers.js';

export function russianCandleScene(phase) {
  const scene = new Scene();
  scene.name = phase;
  scene.userData = { landmark: 'russian-ascension', reconstruction: true };
  const builder = createModelBuilder();
  const { use, box, part, cylinder, flushParts, material, limestone, marble, ashlar, recess, bronze } = builder;
  const { cap, inset, dome, apse, cross, windowOnTower } = createTowerParts(builder);
  const ivory = material(0xded0ad);
  const rusRoof = material(0x9b9d88);
  const detailed = phase === 'representative';
  use(scene);
  box(ashlar, 4, -russianPad.height / 2, 8, 34, russianPad.height, 68);
  // The slender, pale bell tower is separate from the domed church.
  box(ivory, 0, 4.4, 0, 10.35, 8.8, 10.35);
  box(ivory, 0, 26, 0, 8.7, 36, 8.7);
  box(ivory, 0, 49, 0, 7.9, 10.0, 7.9);
  part(cap, rusRoof, 0, 56.7, 0, 8.05, 5.4, 8.05);
  cylinder(bronze, 0, 59.62, 0, 0.62, 0.69);
  cross(0, 60.05, 0, bronze, 2.12);
  for (const [height, width] of [[8.55, 10.15], [18.8, 9.2], [30.8, 9.2], [43.9, 9.4], [53.8, 8.3]]) {
    box(marble, 0, height, 0, width, 0.5, width);
  }
  for (let face = 0; face < 4; face++) {
    windowOnTower(face, 4, 0, 45.75, 2.5, 4.91);
    if (detailed) {
      for (const height of [11.2, 22.5, 34.8]) windowOnTower(face, 4.37, 0, height, 1.67, 3.12);
      windowOnTower(face, 5.19, 0, 0.79, 2.65, 3.35);
    }
  }
  // The solid dome and compact cross-shaped church mass contrast with the spire.
  const cz = 22;
  box(limestone, 2, 6.0, cz, 20.6, 12, 27.7);
  box(limestone, 2, 5.8, cz, 29.2, 11.6, 12.4);
  part(apse, limestone, 2, 4.8, cz + 12.5, 6.5, 9.6, 6.5);
  box(ivory, 2, 12.15, cz, 21.3, 0.7, 28.25);
  cylinder(ivory, 2, 14.3, cz, 12.4, 4.15);
  part(dome, rusRoof, 2, 16.18, cz, 6.6, 4.56, 6.6);
  cross(2, 20.65, cz, bronze, 1.63);
  if (detailed) {
    for (const x of [-4, 2, 8]) part(inset, recess, x, 3.64, cz - 13.89, 1.83, 3.25, 1, Math.PI);
  }
  flushParts();
  return scene;
}
