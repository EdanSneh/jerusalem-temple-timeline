import * as THREE from 'three';
import { qibliSite, rockShrineSite, templeMountDeckY } from '../src/models/site-plan.js';

const { x: shrineX, z: shrineZ } = rockShrineSite;

import { createModelBuilder } from '../src/core/modeling.js';

export function shrineScene() {
  const builder = createModelBuilder(126553601);
  const { use, material, random, slab, box, part, column, cylinder, boxBetween, solid, flushParts,
    unitBox, fragment, head, marble, mosaicGold, scaffoldWood } = builder;
  const group = new THREE.Scene();
  group.userData = { landmark: 'dome-of-the-rock', reconstruction: true };
  group.name = 'umayyad';
  use(group);
  // The Umayyad shrine: a low octagon and ambulatory roof around a circular drum.
  const paleMarble = material(0xefe3cb);
  const mosaicGreen = material(0x41645b);
  const mosaicTeal = material(0x597f71);
  const windowShade = material(0x253d39);
  const bronzeRoof = material(0x997341, 0.53, 0.33);
  const roofSeam = material(0xbc995b, 0.62, 0.25);
  const ambulatoryRoof = material(0x7e8272);
  const rope = material(0xcab380);
  const centerStone = material(0xaaa08a);
  const archShape = new THREE.Shape();
  archShape.moveTo(-0.5, 0);
  archShape.lineTo(0.5, 0);
  archShape.lineTo(0.5, 0.74);
  archShape.absarc(0, 0.74, 0.5, 0, Math.PI, false);
  archShape.closePath();
  const archGeometry = new THREE.ShapeGeometry(archShape, 12);

  function buildLayer(parent, bottom, top, start, finish, normal) {
    const layer = new THREE.Group();
    parent.add(layer);
    layer.userData.reveal = { bottom, top, start, finish, normal: normal?.toArray() };
    use(layer);
  }
  function octagon(radius) {
    return Array.from({ length: 8 }, (_, i) => {
      const angle = (i + 0.5) * Math.PI / 4;
      return [shrineX + radius * Math.cos(angle), shrineZ + radius * Math.sin(angle)];
    });
  }

  // Keep the construction materials on the shared esplanade.
  for (let i = 0; i < 22; i++) {
    const x = -21 + random() * 20;
    const z = -18 + random() * 12;
    box(i % 3 ? marble : scaffoldWood, x, templeMountDeckY + 0.37, z, 1.2 + random() * 2.8, 0.75, 0.7, random());
  }
  flushParts();

  buildLayer(group, 0, 5.1, 0.63, 1.42);
  for (let step = 0; step < 4; step++) {
    slab(octagon(31.4 - step * 0.75), (step + 1) * 0.55, 0.56, step % 2 ? marble : paleMarble);
  }
  part(fragment, centerStone, shrineX, 2.2, shrineZ, 13.5, 3.5, 10.2, 0.2);
  flushParts();

  buildLayer(group, 2.2, 15.45, 1.44, 3.16);
  const outline = octagon(29);
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % 8];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const length = Math.hypot(dx, dz);
    const nx = dz / length;
    const nz = -dx / length;
    const facing = Math.atan2(nx, nz);
    function edge(t, offset = 0) {
      return [a[0] + dx * t + nx * offset, a[1] + dz * t + nz * offset];
    }
    function band(start, end, y, h, depth, surface, offset = 0) {
      boxBetween(surface, edge(start, offset), edge(end, offset), y, h, depth);
    }
    const doorway = i % 2 === 1;
    if (doorway) {
      for (const [start, end] of [[0, 0.39], [0.61, 1]]) {
        band(start, end, 4.85, 5.3, 1.45, marble);
      }
      const [x, z] = edge(0.5, 0.2);
      part(archGeometry, windowShade, x, 2.24, z, 4.75, 3.4, 1, facing);
      for (const t of [0.378, 0.622]) {
        const [px, pz] = edge(t, 0.24);
        column(px, 2.2, pz, 5.2, 0.84);
      }
      band(0.35, 0.65, 7.1, 0.72, 2.5, roofSeam, 0.62);
      band(0.34, 0.66, 7.6, 0.28, 2.65, paleMarble, 0.6);
    } else {
      band(0, 1, 4.85, 5.3, 1.45, marble);
    }
    band(0, 1, 9.4, 4.3, 1.45, mosaicGreen);
    band(0, 1, 7.72, 0.25, 1.68, mosaicGold);
    band(0, 1, 11.61, 0.28, 1.7, mosaicGold);
    band(0, 1, 12.05, 0.66, 1.95, paleMarble);
    for (let bay = 0; bay < 5; bay++) {
      const t = (bay + 0.5) / 5;
      const [wx, wz] = edge(t, 0.75);
      part(archGeometry, mosaicGold, wx, 8.38, wz, 2.2, 2.08, 1, facing);
      const [ix, iz] = edge(t, 0.765);
      part(archGeometry, windowShade, ix, 8.53, iz, 1.68, 1.8, 1, facing);
      for (const offset of [-0.61, 0.61]) {
        const [ox, oz] = edge(t + offset / length, 0.79);
        box(mosaicTeal, ox, 9.34, oz, 0.15, 1.38, 0.16, facing);
      }
      const [jx, jz] = edge(t + 0.1, 0.75);
      part(unitBox, mosaicGold, jx, 10.16, jz, 0.56, 2.5, 0.065, facing);
      const [kx, kz] = edge(t + 0.09, 0.779);
      part(archGeometry, mosaicTeal, kx, 8.1, kz, 0.95, 0.78, 1, facing);
    }
  });
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    column(shrineX + 10.45 * Math.sin(angle), 2.2, shrineZ + 10.45 * Math.cos(angle), 13.1, 0.92);
  }
  flushParts();

  // The ambulatory roof spans the finished walls and inner supports.
  buildLayer(group, 11.95, 16.2, 3.18, 4.09);
  solid(new THREE.CylinderGeometry(12.2, 29.15, 4.1, 8), ambulatoryRoof, shrineX, 14.05, shrineZ, Math.PI / 8);
  buildLayer(group, 15.16, 23.93, 3.94, 5.17);
  solid(new THREE.CylinderGeometry(11.25, 11.25, 8.4, 64), mosaicGreen, shrineX, 19.45, shrineZ);
  cylinder(mosaicGold, shrineX, 16.57, shrineZ, 22.75, 0.53);
  cylinder(paleMarble, shrineX, 23.06, shrineZ, 23.05, 0.45);
  cylinder(mosaicGold, shrineX, 23.63, shrineZ, 23.42, 0.48);
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    const x = Math.sin(angle);
    const z = Math.cos(angle);
    part(archGeometry, mosaicGold, shrineX + x * 11.24, 17.08, shrineZ + z * 11.24, 2.3, 3.75, 1, angle);
    part(archGeometry, windowShade, shrineX + x * 11.28, 17.31, shrineZ + z * 11.28, 1.76, 3.36, 1, angle);
  }
  flushParts();

  // The frame rises from the completed drum before it receives its covering.
  buildLayer(group, 23.8, 36.55, 5.18, 6.45);
  const domeProfile = Array.from({ length: 24 }, (_, i) => {
    const angle = i / 23 * Math.PI / 2;
    return new THREE.Vector2(11.72 * Math.cos(angle), 12.6 * Math.sin(angle));
  });
  for (let rib = 0; rib < 24; rib++) {
    const angle = rib * Math.PI / 12;
    const line = domeProfile.map(({ x, y }) => new THREE.Vector3(
      (x + 0.015) * Math.sin(angle), y, (x + 0.015) * Math.cos(angle)));
    solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 20, 0.055, 4, false),
      roofSeam, shrineX, 23.84, shrineZ);
  }
  buildLayer(group, 23.8, 38.8, 6.06, 7.92);
  solid(new THREE.LatheGeometry(domeProfile, 80), bronzeRoof, shrineX, 23.84, shrineZ);
  cylinder(roofSeam, shrineX, 36.56, shrineZ, 1.2, 0.56);
  cylinder(roofSeam, shrineX, 37.35, shrineZ, 0.22, 1.42);
  part(head, roofSeam, shrineX, 38.05, shrineZ, 2, 2, 2);
  flushParts();

  const scaffolds = new THREE.Group();
  group.add(scaffolds);
  use(scaffolds);
  function timberBetween(ax, ay, az, bx, by, bz, width) {
    const start = new THREE.Vector3(ax, ay, az);
    const end = new THREE.Vector3(bx, by, bz);
    const beam = new THREE.Mesh(unitBox, scaffoldWood);
    const direction = end.clone().sub(start);
    beam.position.copy(start).lerp(end, 0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    beam.scale.set(width, direction.length(), width);
    beam.castShadow = beam.receiveShadow = true;
    scaffolds.add(beam);
  }
  for (const z of [-17, -11, -5]) {
    for (const x of [-40, -36]) {
      box(scaffoldWood, x, 7.5, z, 0.37, 14.7, 0.37);
      for (const y of [4.0, 8.2, 12.1]) box(rope, x, y, z, 0.52, 0.18, 0.52);
    }
    for (const y of [4.0, 8.2, 12.1]) box(scaffoldWood, -38, y, z, 4.7, 0.24, 0.48);
  }
  for (const y of [4.22, 8.42, 12.32]) {
    for (const x of [-39.5, -38.5, -37.5, -36.5]) box(scaffoldWood, x, y, -11, 0.8, 0.23, 13.5);
  }
  for (const z of [-17, -11]) {
    timberBetween(-36, 0.5, z, -36, 8.2, z + 6, 0.22);
    timberBetween(-36, 8.2, z, -36, 14.6, z + 6, 0.22);
  }
  timberBetween(-33.5, 0.2, -4.5, -35.5, 8.4, -4.5, 0.18);
  timberBetween(-33.5, 0.2, -5.5, -35.5, 8.4, -5.5, 0.18);
  for (let i = 0; i < 15; i++) box(scaffoldWood, -33.6 - i * 0.13, 0.45 + i * 0.54, -5, 0.22, 0.16, 1.18);
  box(scaffoldWood, -34.95, 4.22, -5, 2.8, 0.23, 1.55);
  flushParts();
  scaffolds.position.set(2.6, 0, 0.8);
  scaffolds.name = 'scaffold';
  return group;
}
