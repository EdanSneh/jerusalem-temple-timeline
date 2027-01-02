import * as THREE from 'three';
import { createModelBuilder } from '../src/core/modeling.js';
import { createTowerParts } from './tower-parts.mjs';
import { augustaPad } from '../src/models/ascension-towers.js';

export function augustaScene(phase) {
  const scene = new THREE.Scene();
  scene.name = phase;
  scene.userData = { landmark: 'augusta-victoria', reconstruction: true };
  const builder = createModelBuilder();
  const detailed = phase === 'representative';
  const { use, box, solid, part, flushParts, material, limestone, marble, ashlar, recess, bronze } = builder;
  const { cap, inset, dome, apse, cross, windowOnTower } = createTowerParts(builder);
  const romanStone = material(0xba9e73);
  const redTiles = material(0x7c6156);
  const metal = material(0x616d66);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.5, 0);
  gableShape.lineTo(0.5, 0);
  gableShape.lineTo(0, 1);
  gableShape.closePath();
  const gable = new THREE.ExtrudeGeometry(gableShape, { depth: 1, bevelEnabled: false });

  use(scene);
  box(ashlar, 10, -augustaPad.height / 2, 8, 48, augustaPad.height, 60);
  // Warm sandstone, a broad square shaft, and grouped Romanesque belfry openings.
  box(romanStone, 0, 8.3, 0, 13.6, 16.6, 13.6);
  box(romanStone, 0, 27.7, 0, 12.2, 25, 12.2);
  box(romanStone, 0, 44.8, 0, 13.3, 10.6, 13.3);
  box(marble, 0, 49.9, 0, 14.45, 1.34, 14.45);
  part(cap, metal, 0, 54.0, 0, 14.1, 7.1, 14.1);
  cross(0, 57.55, 0, bronze, 1.8);
  for (const [height, width] of [[15.95, 13.83], [38.9, 12.74], [41.15, 13.82]]) box(limestone, 0, height, 0, width, 0.51, width);
  for (let face = 0; face < 4; face++) {
    for (const offset of [-2.65, 0, 2.65]) windowOnTower(face, 6.69, offset, 42.65, 2.12, 4.4);
    if (detailed) {
      windowOnTower(face, 6.83, 0, 0.92, 3.05, 4.38);
      windowOnTower(face, 6.13, 0, 27, 1.26, 3.18);
    }
  }
  const cx = 21;
  const cz = 11;
  box(romanStone, cx, 7, cz, 24, 14.0, 35);
  box(limestone, cx, 14, cz, 24.42, 0.73, 35.6);
  for (const side of [-1, 1]) {
    const roofPlane = new THREE.BoxGeometry(13.35, 0.41, 35.8).rotateZ(-side * 0.31);
    solid(roofPlane, redTiles, cx + 6.3 * side, 16.05, cz);
  }
  for (const z of [cz - 17.65, cz + 17.05]) {
    part(gable, romanStone, cx, 14.28, z, 24.02, 3.99, 0.68);
  }
  part(apse, romanStone, cx, 5.6, cz + 18.3, 7.9, 11.2, 7.9);
  part(dome, redTiles, cx, 11.18, cz + 18.3, 8, 3.32, 8);
  if (detailed) {
    for (let i = 0; i < 5; i++) {
      const z = cz - 12 + i * 5.55;
      part(inset, recess, cx + 12.035, 6.0, z, 1.81, 3.9, 1, Math.PI / 2);
    }
  }
  flushParts();
  return scene;
}
