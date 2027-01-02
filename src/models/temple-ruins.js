import { siteAxis as axis } from '../core/background.js';

export const innerSurface = 6.87;
export const outerSurface = 3.52;
export function courtFloor(x, z) {
  if (Math.abs(z - axis) > 34 || x < -107 || x > 81) return 0.14;
  return x < 9 ? innerSurface : outerSurface;
}

export function createDestruction(group, createPeople) {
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
