import * as THREE from 'three';
import { shrineTerrace } from '../data/jerusalem-2026.js';
import { ashlarTexture, pavedSurface, pavingTexture } from '../core/stone-textures.js';
import { pointsFrom, qibliSite } from './site-plan.js';
import { createRockShrine } from './rock-shrine.js';

export function createLaterTempleMount(builder) {
  const group = new THREE.Group();
  group.name = 'Later buildings on the Temple Mount';
  const { use, box, boxBetween, column, cylinder, slab, solid, part, material, flushParts,
    limestone, marble, recess, brightStone, scaffoldWood, random } = builder;
  use(group);
  const ancientStone = material(0xc9b48d);
  ancientStone.map = ashlarTexture();
  const paving = material(0xc8baa4);
  const gray = material(0x656d72);
  const bronze = material(0xb58239, 0.53, 0.45);
  const grass = material(0x8b8767);
  const oliveGreen = material(0x5e694c);
  const darkGreen = material(0x465943);
  const foliage = new THREE.IcosahedronGeometry(1, 1);
  const cypress = new THREE.ConeGeometry(0.65, 2, 7);
  const vault = new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const roof = new THREE.BoxGeometry(1, 1, 1);
  const arch = new THREE.Shape();
  arch.moveTo(-0.5, 0);
  arch.lineTo(0.5, 0);
  arch.lineTo(0.5, 0.54);
  arch.absarc(0, 0.54, 0.5, 0, Math.PI);
  arch.closePath();
  const window = new THREE.ShapeGeometry(arch, 12);
  const pavers = pavingTexture();
  const sanctuary = pointsFrom(shrineTerrace);
  slab(sanctuary, 3.1, 3.08, paving);
  pavedSurface(group, sanctuary, 3.111, 0xd6cbb6, pavers, 7.4);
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
  const setShrineFinish = createRockShrine(builder, landmark('dome-of-the-rock'), 3.1);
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
  box(limestone, 0, 4.7, 2.1, 57.25, 9.4, 66.6);
  box(limestone, -35.2, 4.1, 22.7, 20.4, 8.2, 22.1);
  box(limestone, 38.1, 3.9, 24.8, 22.7, 7.8, 25.8);
  box(gray, -35.2, 8.42, 22.7, 20.6, 0.63, 22.5);
  box(gray, 38.1, 8.16, 24.8, 23.1, 0.57, 26.3);
  for (const side of [-1, 1]) {
    part(roof.clone().rotateZ(-side * 0.063), gray, 17.8 * side, 10.2, 3.0, 22.3, 0.66, 66.8);
    part(roof.clone().rotateZ(-side * 0.14), gray, 4.83 * side, 13.15, 3.0, 10.1, 0.64, 67.2);
    box(limestone, side * 9.7, 11.42, 3, 0.55, 2.25, 66.27);
    for (let z = -25; z <= 29; z += 6.9) part(window, recess, side * 10, 10.65, z, 1.18, 1.38, 1, side * Math.PI / 2);
  }
  cylinder(limestone, 0, 13.98, 18.4, 13.4, 3.72);
  part(vault, gray, 0, 15.79, 18.4, 6.85, 6.33, 6.85);
  cylinder(bronze, 0, 22.55, 18.4, 0.16, 1.05);
  box(marble, 0, 0.34, -35.6, 59.6, 0.68, 9.3);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 8.16;
    const width = 8.16;
    const half = i === 3 ? 2.8 : 2.47;
    const arc = new THREE.Shape();
    arc.moveTo(-width / 2, 0);
    arc.lineTo(-half, 0);
    arc.lineTo(-half, 3.0);
    arc.absarc(0, 3.0, half, Math.PI, 0, true);
    arc.lineTo(half, 0);
    arc.lineTo(width / 2, 0);
    arc.lineTo(width / 2, 6.39);
    arc.lineTo(-width / 2, 6.39);
    arc.closePath();
    solid(new THREE.ExtrudeGeometry(arc, { depth: 0.94, bevelEnabled: false, curveSegments: 13 }),
      ancientStone, x, 0.67, -37.97);
    part(window, recess, x, 0.72, -31.24, 3.62, 4.25, 1, Math.PI);
  }
  box(gray, 0, 7.32, -34.4, 58.05, 0.49, 8.0);
  flushParts();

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
