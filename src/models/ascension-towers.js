import { bench } from './ground.js';
import * as THREE from 'three';
import { ascensionRidge } from '../core/background.js';

const [russianX, russianZ] = ascensionRidge.russian;
const [augustaX, augustaZ] = ascensionRidge.augusta;
const russianPad = bench(russianX + 4, russianZ + 8, 34, 68);
const russianY = russianPad.top;
const augustaPad = bench(augustaX + 10, augustaZ + 8, 48, 60);
const augustaY = augustaPad.top;
export { russianX, russianZ, russianY, augustaX, augustaZ, augustaY };

export function createAscension(builder, detail) {
  const { use, box, solid, part, cylinder, flushParts, material, limestone, marble, ashlar, recess, bronze } = builder;
  const ivory = material(0xded0ad);
  const rusRoof = material(0x9b9d88);
  const romanStone = material(0xba9e73);
  const redTiles = material(0x7c6156);
  const metal = material(0x616d66);

  const roundArch = new THREE.Shape();
  roundArch.moveTo(-0.5, 0);
  roundArch.lineTo(0.5, 0);
  roundArch.lineTo(0.5, 0.62);
  roundArch.absarc(0, 0.62, 0.5, 0, Math.PI);
  roundArch.closePath();
  const inset = new THREE.ShapeGeometry(roundArch, 10);
  const cap = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
  const dome = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const apse = new THREE.CylinderGeometry(1, 1, 1, 16);
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.5, 0);
  gableShape.lineTo(0.5, 0);
  gableShape.lineTo(0, 1);
  gableShape.closePath();
  const gable = new THREE.ExtrudeGeometry(gableShape, { depth: 1, bevelEnabled: false });

  function assemble(name, x, pad, z, offset, width, length, build) {
    const y = pad.top;
    const group = new THREE.Group();
    group.name = name;
    const variants = [335, Infinity].map((distance, level) => {
      const model = new THREE.Group();
      model.position.set(x, y, z);
      use(model);
      box(ashlar, offset, -pad.height / 2, 8, width, pad.height, length);
      build(level === 0);
      flushParts();
      return [distance, model];
    });
    detail.add(group, [x, y + 22, z], variants);
    return group;
  }

  function cross(x, y, z, surface, size) {
    box(surface, x, y + size * 0.5, z, 0.14 * size, size, 0.15 * size);
    box(surface, x, y + size * 0.67, z, 0.66 * size, 0.12 * size, 0.15 * size);
  }

  function windowOnTower(face, extent, offset, bottom, width, height) {
    const angle = face * Math.PI / 2;
    const x = Math.sin(angle) * extent + Math.cos(angle) * offset;
    const z = Math.cos(angle) * extent - Math.sin(angle) * offset;
    part(inset, recess, x, bottom, z, width, height, 1, angle);
  }

  const russian = assemble('Russian Orthodox Church of the Ascension', russianX, russianPad, russianZ, 4, 34, 68, detailed => {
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
  });

  const augusta = assemble('Augusta Victoria Church of the Ascension', augustaX, augustaPad, augustaZ, 10, 48, 60, detailed => {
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
  });

  return { russian, augusta };
}
