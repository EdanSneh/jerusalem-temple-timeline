import * as THREE from 'three';
import { shrineTerrace } from '../data/jerusalem-2026.js';
import { pavedSlab, pavingTexture } from '../textures/stone-textures.js';
import { pointsFrom, qibliSite } from './site-plan.js';
import { loadScenes } from './landmark.js';
import { createRockShrine } from './rock-shrine.js';

export async function createLaterTempleMount(builder) {
  const group = new THREE.Group();
  group.name = 'Later buildings on the Temple Mount';
  const { use, box, boxBetween, column, cylinder, slab, solid, part, material, flushParts,
    limestone, marble, recess, brightStone, scaffoldWood, random } = builder;
  use(group);
  const paving = material(0xc8baa4);
  const gray = material(0x656d72);
  const grass = material(0x8b8767);
  const oliveGreen = material(0x5e694c);
  const darkGreen = material(0x465943);
  const foliage = new THREE.IcosahedronGeometry(1, 1);
  const cypress = new THREE.ConeGeometry(0.65, 2, 7);
  const vault = new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const pavers = pavingTexture();
  const sanctuary = pointsFrom(shrineTerrace);
  pavedSlab(builder, sanctuary, 3.111, 3.091, paving, 0xd6cbb6, pavers, 7.4);
  function octagon(x, z, radius) {
    return Array.from({ length: 8 }, (_, i) => {
      const a = (i + 0.5) * Math.PI / 4;
      return [x + Math.cos(a) * radius, z + Math.sin(a) * radius];
    });
  }
  function landmark(id) {
    flushParts();
    const model = new THREE.Group();
    model.userData.landmark = id;
    group.add(model);
    use(model);
    return model;
  }
  const setShrineFinish = await createRockShrine(landmark('dome-of-the-rock'));
  use(group);
  function arcades(x, z, count, rotation = 0) {
    const width = (count - 1) * 3.05;
    const a = [x - width * Math.cos(rotation) / 2, z + width * Math.sin(rotation) / 2];
    const b = [x + width * Math.cos(rotation) / 2, z - width * Math.sin(rotation) / 2];
    for (let i = 0; i < count; i++) {
      column(THREE.MathUtils.lerp(a[0], b[0], i / (count - 1)), 3.08,
        THREE.MathUtils.lerp(a[1], b[1], i / (count - 1)), 4.0, 0.72);
    }
    boxBetween(limestone, a, b, 7.08, 0.65, 0.9);
  }
  arcades(-62, 38, 5, -0.16);
  landmark('western-arcade');
  arcades(-118, -37, 4, Math.PI / 2);
  flushParts();
  use(group);
  arcades(-54, -141, 4, -0.16);
  arcades(26, -64, 4, Math.PI / 2);
  for (let step = 0; step < 10; step++) box(limestone, -62, (step + 1) * 0.15, 49 - step * 1.15, 13.6, (step + 1) * 0.3, 1.19, 0.15);

  landmark('dome-of-the-chain');
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    column(-14.7 + Math.sin(a) * 5.4, 3.1, -39.9 + Math.cos(a) * 5.4, 4.8, 0.72);
  }
  cylinder(gray, -14.7, 8.02, -39.9, 12.6, 0.52);
  part(vault, gray, -14.7, 8.16, -39.9, 5.65, 4.08, 5.65);

  // The later Qibli prayer hall has a gray dome and north-facing arcaded porch.
  const qibli = new THREE.Group();
  qibli.position.set(qibliSite.x, 0, qibliSite.z);
  qibli.rotation.y = qibliSite.heading;
  group.add(qibli);
  flushParts();
  use(qibli);
  await loadScenes('al-aqsa', undefined, get => qibli.add(get('qibli')))();
  use(group);
  // Gardens and olive groves describe the open areas pictured around the sanctuary.
  for (const [cx, cz, radius, count] of [[-90, 85, 28, 16], [52, 91, 31, 19],
    [-62, -192, 30, 16], [66, -179, 49, 22], [72, 22, 27, 14], [-112, -145, 18, 10]]) {
    const outline = octagon(cx, cz, radius * 0.94);
    slab(outline, 0.17, 0.18, grass);
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2;
      const scale = Math.sqrt(random()) * radius * 0.86;
      const x = cx + Math.cos(a) * scale;
      const z = cz + Math.sin(a) * scale;
      const size = 1.5 + random() * 1.84;
      if (i % 3 === 1) part(cypress, darkGreen, x, size * 1.6, z, size * 0.66, size * 1.6, size * 0.66);
      else {
        box(scaffoldWood, x, size * 0.5, z, 0.26, size, 0.26);
        part(foliage, oliveGreen, x, size * 1.51, z, size * 1.18, size * 0.8, size * 1.12, a);
      }
    }
  }
  flushParts();
  return { group, qibli, setShrineFinish };
}
