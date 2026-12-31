import * as THREE from 'three';
import { siteAxis as axis } from '../core/background.js';

export function createDestruction(builder, createPeople) {
  const { use, random, material, slab, box, pave, stairsEast, part, fragment, paleRubble, column, flushParts } = builder;
  const group = new THREE.Group();
  use(group);
  // 70 CE: surviving foundations, damaged walls, ash and fallen masonry.
  const rubbleStone = material(0xaf9680);
  const soot = material(0x594941);
  const charredWood = material(0x49372e);
  const ruinOutline = [[-120, -115], [107, -112], [105, 87], [-118, 85]];
  slab(ruinOutline, 0.07, 0.08, material(0xb4a18d));
  const innerSurface = 6.87;
  const outerSurface = 3.52;
  function courtFloor(x, z) {
    if (Math.abs(z - axis) > 34 || x < -107 || x > 81) return 0.14;
    return x < 9 ? innerSurface : outerSurface;
  }
  const innerBedding = innerSurface - 0.18;
  const outerBedding = outerSurface - 0.18;
  box(rubbleStone, -49, innerBedding / 2, axis, 116, innerBedding, 68);
  box(soot, -70, innerBedding + 0.002, axis, 60, 0.003, 36);
  box(rubbleStone, 45, outerBedding / 2, axis, 72, outerBedding, 68);

  // Retain the Herodian slab layout, with irregular losses around the fallen sanctuary.
  const paving = material(0xc7b196);
  const wear = (x, z) => Math.sin(x * 0.34 + z * 0.21) * Math.cos(z * 0.29 - x * 0.13);
  const stoneTint = (x, z) => 0.82 + 0.18 * (Math.sin(x * 0.71 + z * 0.64) + 1) / 2;
  const surviving = (x, z) => {
    const closeToCollapse = x < -38 && Math.abs(z - axis) < 24;
    return wear(x, z) > (closeToCollapse ? 0.15 : -0.62);
  };
  const weatheredPaving = { surface: paving, gap: 0.24, tint: stoneTint, keep: surviving };
  pave(-109, 109, -188, 211, 0.11, { ...weatheredPaving, width: 8 });
  pave(-124, 124, -87, 18, 0.245, { ...weatheredPaving, width: 4.5 });
  pave(-107, 9, axis - 34, axis + 34, innerSurface - 0.09, { ...weatheredPaving, width: 3.7 });
  pave(9, 81, axis - 34, axis + 34, outerSurface - 0.09, { ...weatheredPaving, width: 3.7 });
  stairsEast(-36, axis, 37, innerSurface, 8.5, 8.7, 7);
  stairsEast(92, axis, 15, 0.2, outerSurface, 10.5, 12);
  stairsEast(20, axis, 16, outerSurface, innerSurface, 10.7, 15);
  for (const z of [axis - 34, axis + 34]) {
    for (let x = -107; x < 80; x += 4.1) {
      if (random() < 0.31) continue;
      const height = 0.55 + random() ** 2 * 4.5;
      box(rubbleStone, x, courtFloor(x, z) + height / 2, z + (random() - 0.5) * 0.7, 4, height, 1.92, 0, 0.7 + random() * 0.28);
    }
  }
  for (let i = 0; i < 510; i++) {
    const nearHall = i < 330;
    const radius = random() ** 1.35;
    const angle = random() * Math.PI * 2;
    const x = nearHall ? -64 + Math.cos(angle) * 53 * radius : (random() - 0.5) * 252;
    const z = nearHall ? axis + Math.sin(angle) * 42 * radius : (random() - 0.5) * 360;
    const size = 0.45 + random() ** 2 * (nearHall ? 5.3 : 3.4);
    const height = size * (0.3 + random() * 0.56);
    const y = courtFloor(x, z);
    part(fragment, i % 8 === 0 ? soot : i % 3 ? rubbleStone : paleRubble, x, y + height * 0.4, z,
      size, height, size * (0.65 + random() * 0.5), angle, 0.65 + random() * 0.34);
    if (i < 29) box(charredWood, x, y + 0.45, z, 2.8 + random() * 5, 0.48, 0.65, angle);
  }
  for (const [x, z, count] of [[-112, -93, 5], [114, -144, 6], [69, 211, 10], [-86, 209, 4]]) {
    for (let i = 0; i < count; i++) {
      const height = 0.7 + random() * 3.7;
      column(x + (z > 200 ? i * 5.2 : 0), 0, z + (z > 200 ? 0 : i * 5.2), height,
        height < 1.5 ? 1.2 : 1.4);
    }
  }
  for (let i = 0; i < 48; i++) {
    const x = -153 - random() * 12;
    const z = 188 + random() * 62;
    const size = 1.1 + random() * 4;
    part(fragment, rubbleStone, x, -22 + size * 0.6, z, size, size * 0.65, size, random() * 6, 0.78);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 58; i++) {
      const x = side * (113 + (i * 7.13) % 15);
      const z = -167 + (i * 21.19) % 358;
      const size = 0.7 + ((i * 0.617) % 1) ** 2 * 4.4;
      part(fragment, rubbleStone, x, 0.15 + size * 0.24, z, size, size * 0.66, size * 0.83, i * 2.4);
    }
  }
  flushParts();

  const companies = [
    { count: 16, x: -30, z: axis - 24, stride: 5.8 },
    { count: 16, x: -31, z: axis + 20, stride: 6.1 },
    { count: 12, x: 27, z: axis - 8, stride: 6.7 },
  ];
  const positions = companies.flatMap(({ count, x, z, stride }) =>
    Array.from({ length: count }, (_, i) => {
      const rank = Math.floor(i / 4);
      const file = i % 4;
      const stopX = x + rank * 2.9;
      const stopZ = z + file * 2.55;
      const height = courtFloor(stopX, stopZ) - 0.03;
      return {
        start: [stopX + stride, height, stopZ + 0.65],
        stop: [stopX, height, stopZ],
        delay: rank * 0.028 + file * 0.006,
      };
    })
  );
  // Spearmen close on the sanctuary stair, the inner court walls, and the outer portico.
  const assault = [
    {
      count: 8, strike: [0.77, 1.87], retreat: [1.63, 2.63],
      route: i => {
        const z = axis + (i < 4 ? -1 : 1) * (7.2 + (i % 4) * 3.1);
        return {
          start: [-23 - (i % 2) * 1.1, innerSurface, z],
          via: [{ at: 0.6, position: [-34, innerSurface, z] }],
          stop: [-39.2, 9.54, z],
          fallback: [-33.6, innerSurface, z],
        };
      },
    },
    ...[-1, 1].map(side => ({
      count: 8, strike: [1.01 + side * 0.05, 2.32], retreat: [2.13, 2.8],
      route: i => {
        const x = -31 + i * 5.1;
        return {
          start: [x + 1.6, innerSurface, axis + side * 23.4],
          stop: [x, innerSurface, axis + side * 30.3],
          fallback: [x, innerSurface, axis + side * 25],
        };
      },
    })),
    {
      count: 10, strike: [1.02, 2.71], retreat: [2.42, 3.15],
      route: i => {
        const z = -85 + i * 5.6;
        return {
          start: [118.4, 0.14, z],
          stop: [124.25, 0.14, z],
          fallback: [118.8, 0.14, z],
        };
      },
    },
  ].flatMap(({ count, strike, retreat, route }) => Array.from({ length: count }, (_, i) => ({
    ...route(i), delay: i % 4 * 0.035, strike, retreat,
  })));
  const romans = createPeople([...positions, ...assault], true);
  return { group, romans, courtFloor };
}
