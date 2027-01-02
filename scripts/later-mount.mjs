import * as THREE from 'three';
import { createModelBuilder } from '../src/core/modeling.js';
import { texture, surface } from './model-textures.mjs';

export function qibliScene() {
  const { use, box, cylinder, solid, part, material, flushParts,
    marble } = createModelBuilder();
  const scene = new THREE.Scene();
  use(scene);
  // Pale Jerusalem limestone and weathered ribbed lead reference the
  // restored Qibli hall, not the separately generated Umayyad scenes.
  const finish = (name, roughness, metalness = 0, color = 0xffffff) => {
    const mat = material(color, roughness, metalness);
    mat.name = name;
    mat.map = texture(name);
    return mat;
  };
  const ancientStone = finish('qibli-limestone', 0.94);
  const roofLead = finish('qibli-roof', 0.74, 0.12);
  const domeLead = finish('qibli-lead-dome', 0.68, 0.19);
  const lattice = finish('qibli-lattice', 0.94);
  const boxGeometry = new THREE.BoxGeometry();
  // Each tile spans 2.4 x 2.4 world units. Geometry, anchors and
  // per-instance transforms are unchanged; only UVs and finishes differ.
  function scaledBox(mat, x, y, z, w, h, d, geometry = boxGeometry) {
    const uvGeometry = surface(geometry, w * 4 / 2.4, h * 4 / 2.4, d * 4 / 2.4);
    part(uvGeometry, mat, x, y, z, w, h, d);
  }
  function scaleUV(geometry, u, v) {
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
    return geometry;
  }
  const bronze = material(0xb58239, 0.53, 0.45);
  const vault = scaleUV(new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), 4, 1);
  const roof = new THREE.BoxGeometry(1, 1, 1);
  const arch = new THREE.Shape();
  arch.moveTo(-0.5, 0);
  arch.lineTo(0.5, 0);
  arch.lineTo(0.5, 0.54);
  arch.absarc(0, 0.54, 0.5, 0, Math.PI);
  arch.closePath();
  const window = new THREE.ShapeGeometry(arch, 12);
  const drum = scaleUV(new THREE.CylinderGeometry(0.5, 0.5, 1, 12), Math.round(Math.PI * 13.4 / 2.4), 3.72 / 2.4);
  scaledBox(ancientStone, 0, 4.7, 2.1, 57.25, 9.4, 66.6);
  scaledBox(ancientStone, -35.2, 4.1, 22.7, 20.4, 8.2, 22.1);
  scaledBox(ancientStone, 38.1, 3.9, 24.8, 22.7, 7.8, 25.8);
  scaledBox(roofLead, -35.2, 8.42, 22.7, 20.6, 0.63, 22.5);
  scaledBox(roofLead, 38.1, 8.16, 24.8, 23.1, 0.57, 26.3);
  for (const side of [-1, 1]) {
    const lowerRoof = surface(roof, 22.3 * 4 / 2.4, 0.66 * 4 / 2.4, 66.8 * 4 / 2.4).clone().rotateZ(-side * 0.063);
    const upperRoof = surface(roof, 10.1 * 4 / 2.4, 0.64 * 4 / 2.4, 67.2 * 4 / 2.4).clone().rotateZ(-side * 0.14);
    part(lowerRoof, roofLead, 17.8 * side, 10.2, 3.0, 22.3, 0.66, 66.8);
    part(upperRoof, roofLead, 4.83 * side, 13.15, 3.0, 10.1, 0.64, 67.2);
    scaledBox(ancientStone, side * 9.7, 11.42, 3, 0.55, 2.25, 66.27);
    for (let z = -25; z <= 29; z += 6.9) part(window, lattice, side * 10, 10.65, z, 1.18, 1.38, 1, side * Math.PI / 2);
  }
  part(drum, ancientStone, 0, 13.98, 18.4, 13.4, 3.72, 13.4);
  part(vault, domeLead, 0, 15.79, 18.4, 6.85, 6.33, 6.85);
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
    const portal = new THREE.ExtrudeGeometry(arc, { depth: 0.94, bevelEnabled: false, curveSegments: 13 });
    // Extrusion UVs are already expressed in local metres. Scale the
    // stone courses rather than stretching one block over each archway.
    scaleUV(portal, 1 / 2.4, 1 / 2.4);
    solid(portal, ancientStone, x, 0.67, -37.97);
    part(window, lattice, x, 0.72, -31.24, 3.62, 4.25, 1, Math.PI);
  }
  scaledBox(roofLead, 0, 7.32, -34.4, 58.05, 0.49, 8.0);
  flushParts();

  return scene;
}

export function chainScene() {
  const { use, column, cylinder, part, material, flushParts } = createModelBuilder();
  const scene = new THREE.Scene();
  use(scene);
  const gray = material(0x656d72);
  const vault = new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    column(-14.7 + Math.sin(a) * 5.4, 3.1, -39.9 + Math.cos(a) * 5.4, 4.8, 0.72);
  }
  cylinder(gray, -14.7, 8.02, -39.9, 12.6, 0.52);
  part(vault, gray, -14.7, 8.16, -39.9, 5.65, 4.08, 5.65);

  flushParts();
  return scene;
}

export function arcadeScene() {
  const { use, column, boxBetween, flushParts, limestone } = createModelBuilder();
  const scene = new THREE.Scene();
  use(scene);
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
  arcades(-118, -37, 4, Math.PI / 2);
  flushParts();
  return scene;
}
