import * as THREE from 'three';
import { parvisGrade } from '../models/holy-sepulchre-grading.js';
import { addTerrainTiles } from './terrain.js';

// X increases eastward and Z increases southward.
export const siteAxis = -33;
export const ascensionRidge = {
  russian: [1075, -123],
  augusta: [1202, -1070],
};
export const churchSites = {
  mary: { x: 453, z: -126, width: 25, length: 32, bench: 42 },
  nations: { x: 353, z: -169, width: 29, length: 52, bench: -25 },
};
// Locally grade the coarse hillside grid around flat basins and the citadel.
// Heights use the existing valley/ridge at each center, in viewer coordinates.
const terraces = [
  ...Object.values(churchSites).map(site => ({ ...site, circular: true })),
  { x: -133, z: 823, width: 46, length: 56, bench: -17 },
  { x: -900, z: 811, width: 43, length: 106, bench: 1 },
  { x: -113, z: 332, width: 52, length: 42, bench: -22 },
];
const kidron = z => 270 + Math.sin(z * 0.0024) * 48 + z * 0.055;

export const sharedViews = {
  mount: { title: 'Temple Mount', position: [598, 454, 678], focus: [8, -16, 7], fov: 34 },
  landscape: { title: 'Landscape', position: [-645, 360, 628], focus: [80, -8, -29], fov: 40 },
};
export const landscapeLabels = [
  ['Kidron Valley', [kidron(161), -61, 161], null, ['landscape']],
  ['Mount of Olives', [982, 106, -105], null, ['landscape']],
];

const gaussian = (x, z, cx, cz, rx, rz) =>
  Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
const westernValley = z => -210 + Math.sin(z * 0.003) * 58;
export function mountBedrock(x, z) {
  const crest = -49 + 15 * Math.sin((z + 36) / 171);
  const ridge = 31.8 * Math.exp(-(((x - crest) / 98) ** 2 + ((z + 83) / 247) ** 2));
  return Math.min(-0.95, -32.1 + ridge - Math.max(0, z - 29) * 0.043
    + Math.sin(z * 0.029) * Math.cos(x * 0.036) * 1.35);
}

function elevation(x, z) {
  const belowMount = Math.max((Math.abs(x) - 148) / 94, (Math.abs(z) - 236) / 119);
  const blend = THREE.MathUtils.smoothstep(belowMount, 0.04, 1.14);
  const oliveRidge = Math.max(
    122 * gaussian(x, z, 650, -40, 290, 745),
    102 * gaussian(x, z, ...ascensionRidge.russian, 374, 810),
    107 * gaussian(x, z, ...ascensionRidge.augusta, 340, 700),
  );
  const hills = oliveRidge + 76 * gaussian(x, z, -610, 114, 400, 535)
    + 152 * gaussian(x, z, 770, -1470, 540, 510)
    + 44 * gaussian(x, z, -26, 440, 155, 313)
    + 91 * gaussian(x, z, -875, -1100, 850, 480)
    + 99 * gaussian(x, z, -500, 1280, 698, 550)
    + 82 * gaussian(x, z, 1220, 710, 620, 790);
  const valleys = 69 * Math.exp(-(((x - kidron(z)) / 108) ** 2))
    + 31 * Math.exp(-(((x - westernValley(z)) / 68) ** 2))
    + 29 * gaussian(x, z, -103, 629, 450, 123);
  const texture = 9 * Math.sin(x * 0.0101 + z * 0.011) * Math.cos(z * 0.012 - x * 0.003)
    + 4.5 * Math.cos(x * 0.034 + z * 0.039) * Math.sin(z * 0.021);
  const ridge = mountBedrock(x, z);
  let ground = THREE.MathUtils.lerp(ridge, -38 + hills - valleys + texture, blend);
  for (const { x: cx, z: cz, width, length, bench, circular } of terraces) {
    if (Math.abs(x-cx) > length/2+60 || Math.abs(z-cz) > length/2+60) continue;
    const distance = circular ? Math.hypot(x-cx,z-cz) - length/2
      : Math.max(Math.abs(x-cx)-width/2, Math.abs(z-cz)-length/2);
    const terrace = 1 - THREE.MathUtils.smoothstep(distance, 9, circular ? 31 : 56);
    ground = THREE.MathUtils.lerp(ground, bench, terrace);
  }
  return ground;
}
export const terrain = { width: 5400, depth: 5300, columns: 235, rows: 232 };

export const jerichoCircle = { x: 435, z: 423 };
const gradeRadius = 115;
function gradeJericho(x, y, z) {
  const dx = x - jerichoCircle.x, dz = z - jerichoCircle.z;
  const blend = 1 - THREE.MathUtils.smoothstep(Math.hypot(dx, dz), 38, gradeRadius);
  // A gently sloping junction cut into the schematic Mount of Olives hillside.
  return THREE.MathUtils.lerp(y, -4.15 + dx * 0.067 - dz * 0.025, blend);
}

const modernGrade = (x, y, z) => parvisGrade(x, gradeJericho(x, y, z), z);
export function modernTerrainHeight(x, z) {
  return terrainHeight(x, z, modernGrade);
}

export function terrainHeight(x, z, grade = (_, y) => y) {
  const dx = terrain.width / terrain.columns;
  const dz = terrain.depth / terrain.rows;
  const column = (x + terrain.width / 2) / dx;
  const row = (z + terrain.depth / 2) / dz;
  const u = column - Math.floor(column);
  const v = row - Math.floor(row);
  const west = x - u * dx;
  const north = z - v * dz;
  const sample = (px, pz) => grade(px, elevation(px, pz), pz);
  const ne = sample(west + dx, north);
  const sw = sample(west, north + dz);
  if (u + v <= 1) return sample(west, north) * (1 - u - v) + ne * u + sw * v;
  return sample(west + dx, north + dz) * (u + v - 1) + ne * (1 - v) + sw * (1 - u);
}

export function addLandscape(scene, builder, detail, clearings) {
  const { use, solid, boxBetween, material, random, part, shaft, fragment, flushParts } = builder;
  scene.fog = new THREE.FogExp2(0xc5dce1, 0.00024);
  const landscape = new THREE.Group();
  landscape.name = 'Jerusalem landscape';
  scene.add(landscape);
  const groundGeometry = new THREE.PlaneGeometry(terrain.width, terrain.depth, terrain.columns, terrain.rows);
  groundGeometry.rotateX(-Math.PI / 2);
  const position = groundGeometry.attributes.position;
  const groundColors = new Float32Array(position.count * 3);
  const sand = new THREE.Color(0xa49a76);
  const grass = new THREE.Color(0x74865c);
  const dryRock = new THREE.Color(0xc4ad8a);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const y = elevation(x, z);
    position.setY(i, y);
    const green = THREE.MathUtils.clamp(0.46 + Math.sin(x * 0.012 + z * 0.008) * 0.23
      + Math.cos(z * 0.024 - x * 0.018) * 0.16 + (random() - 0.5) * 0.14, 0, 1);
    const bank = gaussian(x, z, kidron(z), 16, 95, 1100) * 0.48;
    color.copy(sand).lerp(grass, green).lerp(dryRock, bank).multiplyScalar(0.91 + random() * 0.17);
    color.toArray(groundColors, 3 * i);
  }
  groundGeometry.setAttribute('color', new THREE.BufferAttribute(groundColors, 3));
  groundGeometry.computeVertexNormals();
  const setTerrainGrade = addTerrainTiles(landscape, groundGeometry, terrain.columns, terrain.rows, detail, {
    regions: [{ ...jerichoCircle, radius: gradeRadius }, { x: -575, z: -48, radius: 76 }, { x: -736, z: 152, radius: 72 }, { x: -520, z: -110, radius: 29 }], height: modernGrade,
  });
  groundGeometry.dispose();
  use(landscape);

  // A dirt track follows the valley floor; short dry-stone terraces step up the hillsides.
  const trackPositions = [];
  const trackIndices = [];
  for (let i = 0; i <= 145; i++) {
    const z = -1600 + i * 23;
    const x = kidron(z) + Math.sin(z * 0.006) * 11;
    const width = 5.6 + Math.cos(z * 0.031) * 1.8;
    for (const side of [-1, 1]) {
      const px = x + width * side;
      trackPositions.push(px, terrainHeight(px, z) + 0.52, z);
    }
    if (i < 145) {
      const a = 2 * i;
      trackIndices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const path = new THREE.BufferGeometry();
  path.setAttribute('position', new THREE.Float32BufferAttribute(trackPositions, 3));
  path.setIndex(trackIndices);
  path.computeVertexNormals();
  solid(path, material(0xbaaa88), 0, 0, 0);

  const hillsideStone = material(0xb5a488);
  for (let row = 0; row < 13; row++) {
    for (let i = 0; i < 22; i++) {
      if (random() < 0.13) continue;
      const z = -475 + i * 18 + row * 1.8;
      const x = 351 + row * 14.4 + Math.sin(z * 0.009 + row * 0.28) * 14;
      if (z > -215 && z < -95 && x < 490) continue;
      const y = terrainHeight(x, z);
      const nextX = 351 + row * 14.4 + Math.sin((z + 18) * 0.009 + row * 0.28) * 14;
      const nextY = terrainHeight(nextX, z + 18);
      const low = Math.min(y, nextY) - 0.6;
      const high = Math.max(y, nextY) + 0.52;
      boxBetween(hillsideStone, [x, z], [nextX, z + 18], (high + low) / 2, high - low, 1.65,
        0.72 + random() * 0.18);
    }
  }
  flushParts();
  const treeBark = material(0x77654b);
  const foliage = material(0x89926d);
  const cypressColor = material(0x515f4e);
  const crowns = [2, 1, 0].map(level => new THREE.IcosahedronGeometry(1, level));
  const sapling = new THREE.ConeGeometry(0.77, 2, 8);
  const saplingLow = new THREE.ConeGeometry(0.77, 2, 4);
  const groves = new Map();
  const groveSize = 225;
  function plant(x, z, size, cypress = false) {
    const y = terrainHeight(x, z);
    const turn = random() * 6;
    const tint = 0.65 + random() * 0.33;
    if (clearings.some(([cx, cz, radius]) => Math.hypot(x - cx, z - cz) < radius)) return;
    const cellX = Math.floor(x / groveSize);
    const cellZ = Math.floor(z / groveSize);
    const key = `${cellX},${cellZ}`;
    if (!groves.has(key)) groves.set(key, { center: [(cellX + 0.5) * groveSize, y, (cellZ + 0.5) * groveSize], trees: [] });
    groves.get(key).trees.push({ x, y, z, size, cypress, turn, tint });
  }
  for (let i = 0; i < 420; i++) {
    const group = i % 4;
    const x = group === 0 ? 330 + random() * 396
      : group === 1 ? -295 - random() * 460
      : group === 2 ? -300 + random() * 700 : 420 + random() * 670;
    const z = group === 0 ? -550 + random() * 940
      : group === 1 ? -770 + random() * 1540
      : group === 2 ? 270 + random() * 515 : -1040 + random() * 600;
    plant(x, z, 1.3 + random() * 2.8, i % 8 === 0);
  }
  for (const [cx, cz] of [[186, 208], [174, -162], [382, -89], [340, -217], [-183, 283]]) {
    for (let i = 0; i < 21; i++) {
      const x = cx + (random() - 0.5) * 56;
      const z = cz + (random() - 0.5) * 88;
      if (Math.abs(x) < 157 && Math.abs(z) < 250) continue;
      plant(x, z, 1.95 + random() * 2.1);
    }
  }
  for (const { center, trees } of groves.values()) {
    const variants = [250, 535, Infinity].map((distance, level) => {
      const model = new THREE.Group();
      use(model);
      for (const { x, y, z, size, cypress, turn, tint } of trees) {
        if (cypress) {
          part(level === 0 ? sapling : saplingLow, cypressColor, x, y + size * 1.53, z,
            size * 0.67, size * 1.52, size * 0.67, turn, tint);
          continue;
        }
        if (level < 2) part(shaft, treeBark, x, y + size * 0.68, z, size * 0.39, size * 1.45, size * 0.39);
        const clusters = level === 0 ? 5 : level === 1 ? 2 : 1;
        for (let i = 0; i < clusters; i++) {
          const angle = turn + i * Math.PI * 2 / clusters;
          const spread = clusters === 1 ? 0 : size * 0.5;
          part(crowns[level], foliage, x + Math.cos(angle) * spread, y + (1.48 + 0.12 * (i % 3)) * size,
            z + Math.sin(angle) * spread, size * (level === 2 ? 1.24 : 0.83),
            size * 0.74, size * (level === 2 ? 1.26 : 0.86), angle, tint + (i % 3) * 0.065);
        }
      }
      flushParts();
      if (level === 2) model.children.forEach(mesh => { mesh.castShadow = false; });
      return [distance, model];
    });
    detail.add(landscape, center, variants);
  }
  use(landscape);
  for (let i = 0; i < 255; i++) {
    const x = (random() - 0.5) * 1420;
    const z = (random() - 0.5) * 1800;
    if (Math.abs(x) < 175 && Math.abs(z) < 265) continue;
    const size = 0.5 + random() ** 2 * 3.75;
    part(fragment, hillsideStone, x, terrainHeight(x, z) + size * 0.08, z,
      size, size * 0.49, size * 0.94, random() * 6, 0.71 + random() * 0.28);
  }
  flushParts();

  // Keep existing rocks and vegetation seated when the modern road cut is visible.
  const scenery = [];
  const matrix = new THREE.Matrix4();
  landscape.traverse(node => {
    if (!node.isInstancedMesh) return;
    for (let i = 0; i < node.count; i++) {
      node.getMatrixAt(i, matrix);
      const [x, y, z] = matrix.elements.slice(12, 15);
      if (Math.hypot(x - jerichoCircle.x, z - jerichoCircle.z) > gradeRadius + 34) continue;
      const offset = modernTerrainHeight(x, z) - terrainHeight(x, z);
      if (Math.abs(offset) > 0.001) scenery.push({ node, i, y, offset });
    }
  });
  let modern = false;
  return enabled => {
    if (modern === enabled) return;
    modern = enabled;
    setTerrainGrade(modern);
    for (const { node, i, y, offset } of scenery) {
      node.getMatrixAt(i, matrix);
      matrix.elements[13] = y + (modern ? offset : 0);
      node.setMatrixAt(i, matrix);
      node.instanceMatrix.needsUpdate = true;
      node.boundingBox = node.boundingSphere = null;
    }
  };
}
