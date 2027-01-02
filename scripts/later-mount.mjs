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
  // Each tile spans 2.4 x 2.4 world units, including the new
  // perimeter shell and walkable entrance reveals.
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
  const arch = new THREE.Shape();
  arch.moveTo(-0.5, 0);
  arch.lineTo(0.5, 0);
  arch.lineTo(0.5, 0.54);
  arch.absarc(0, 0.54, 0.5, 0, Math.PI);
  arch.closePath();
  const window = new THREE.ShapeGeometry(arch, 12);
  const drum = scaleUV(new THREE.CylinderGeometry(0.5, 0.5, 1, 12), Math.round(Math.PI * 13.4 / 2.4), 3.72 / 2.4);
  // The former solid hall had an inaccessible interior behind the seven
  // porch arches. Preserve its outside dimensions with a real shell.
  const halfHall = 57.25 / 2, front = -31.2, back = 35.4, plinth = 0.68, wallTop = 9.4;
  const thickness = 0.95;
  const porchEnd = -35.6 + 9.3 / 2;
  box(marble, 0, plinth / 2, (porchEnd + back) / 2, 57.25, plinth, back - porchEnd);
  for (const side of [-1, 1])
    scaledBox(ancientStone, side * (halfHall - thickness / 2), (wallTop + plinth) / 2, (front + back) / 2,
      thickness, wallTop - plinth, back - front);
  scaledBox(ancientStone, 0, (wallTop + plinth) / 2, back - thickness / 2,
    57.25 - thickness * 2, wallTop - plinth, thickness);

  function archedWall(x, left, right, opening, spring, base, top, z, depth) {
    const shape = new THREE.Shape();
    shape.moveTo(left, 0);
    shape.lineTo(-opening, 0);
    shape.lineTo(-opening, spring);
    shape.absarc(0, spring, opening, Math.PI, 0, true);
    shape.lineTo(opening, 0);
    shape.lineTo(right, 0);
    shape.lineTo(right, top - base);
    shape.lineTo(left, top - base);
    shape.closePath();
    // ExtrudeGeometry UVs are already in local metres.
    solid(scaleUV(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 13 }),
      1 / 2.4, 1 / 2.4), ancientStone, x, base, z);
  }
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 8.16;
    const left = i === 0 ? -halfHall - x : -4.08;
    const right = i === 6 ? halfHall - x : 4.08;
    // Match the previous visible doorway silhouette, but cut it through
    // the masonry instead of putting a flat grille across the opening.
    archedWall(x, left, right, 1.81, 2.30, plinth, wallTop, front, thickness);
  }
  scaledBox(ancientStone, -35.2, 4.1, 22.7, 20.4, 8.2, 22.1);
  scaledBox(ancientStone, 38.1, 3.9, 24.8, 22.7, 7.8, 25.8);
  scaledBox(roofLead, -35.2, 8.42, 22.7, 20.6, 0.63, 22.5);
  scaledBox(roofLead, 38.1, 8.06, 24.8, 23.1, 0.57, 26.3);
  // Rotate after scaling into true metre dimensions: rotating a unit box
  // before a nonuniform scale flattened the pitch and floated both roofs.
  // Extend the roof ends just over the front/back masonry gables.
  const lower = { x: 17.8, y: 10.2, angle: 0.063, w: 22.3, h: 0.66, z: 2.5, d: 67.9 };
  const upper = { x: 4.83, y: 13.15, angle: 0.14, w: 10.1, h: 0.64, z: 2.5, d: 68.1 };
  function roofHeight({ x: cx, y, angle }, x) {
    return y - (Math.abs(x) - cx) * Math.tan(angle);
  }
  function pitchedRoof(spec, side) {
    const { x, y, angle, w, h, z, d } = spec;
    const geometry = surface(boxGeometry, w * 4 / 2.4, h * 4 / 2.4, d * 4 / 2.4)
      .clone().scale(w, h, d).rotateZ(-side * angle);
    solid(geometry, roofLead, side * x, y, z);
  }
  for (const side of [-1, 1]) {
    pitchedRoof(lower, side);
    pitchedRoof(upper, side);
    scaledBox(ancientStone, side * 9.7, 11.42, 3, 0.55, 2.25, 66.27);
    for (let z = -25; z <= 29; z += 6.9) part(window, lattice, side * 10, 10.65, z, 1.18, 1.38, 1, side * Math.PI / 2);
  }
  // End gables join the original wall top to the actual planes of both
  // pitched roofs. Their top edges overlap the covering rather than
  // leaving a strip of daylight above the masonry.
  function gable(z) {
    const shape = new THREE.Shape();
    const points = [
      [-halfHall, wallTop], [-halfHall, roofHeight(lower, halfHall)],
      [-9.7, roofHeight(lower, 9.7)], [-9.7, roofHeight(upper, 9.7)],
      [0, roofHeight(upper, 0)], [9.7, roofHeight(upper, 9.7)],
      [9.7, roofHeight(lower, 9.7)], [halfHall, roofHeight(lower, halfHall)],
      [halfHall, wallTop],
    ];
    points.forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo'](x, y));
    shape.closePath();
    solid(scaleUV(new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }), 1 / 2.4, 1 / 2.4),
      ancientStone, 0, 0, z);
  }
  gable(front);
  gable(back - thickness);
  part(drum, ancientStone, 0, 13.98, 18.4, 13.4, 3.72, 13.4);
  part(vault, domeLead, 0, 15.79, 18.4, 6.85, 6.33, 6.85);
  cylinder(bronze, 0, 22.55, 18.4, 0.16, 1.05);
  box(marble, 0, plinth / 2, -35.6, 59.6, plinth, 9.3);
  // The original single 0.68 m rise exceeded the human controller's
  // step height. Add a lower stair tread from the compound pavement.
  box(marble, 0, 0.17, -40.73, 59.6, 0.34, 1.01);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 8.16;
    const half = i === 3 ? 2.8 : 2.47;
    archedWall(x, -4.08, 4.08, half, 3.0, 0.67, 0.67 + 6.39, -37.97, 0.94);
  }
  scaledBox(roofLead, 0, 7.30, -34.4, 58.05, 0.49, 8.0);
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
