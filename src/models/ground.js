import { terrain, terrainHeight } from '../core/background.js';
import { shrineTerrace } from '../data/jerusalem-2026.js';
import {
  cityHeight,
  inside,
  isOnTempleMount,
  pointsFrom,
  templeMountDeckY,
  templeMountOutline,
} from './site-plan.js';
import { prayerY, upperCourtY, lowerCourt, upperCourt } from './western-wall.js';

export const cityGrid = { width: 805, depth: 1306, columns: 117, rows: 162, x: -532.5, z: -42 };
export function substrateHeight(x, z) {
  return (isOnTempleMount(x, z) ? terrainHeight(x, z) : cityHeight(x, z)) - 0.12;
}
const terrace = pointsFrom(shrineTerrace);

// Extrema of the clipped PlaneGeometry triangles occur at grid vertices,
// footprint corners, or intersections of the edges (including cell diagonals).
function sampleGrid(rect, grid, height, visit) {
  const dx = grid.width / grid.columns,
    dz = grid.depth / grid.rows;
  const west = (grid.x ?? 0) - grid.width / 2,
    north = (grid.z ?? 0) - grid.depth / 2;
  const left = Math.max(0, (rect.minX - west) / dx);
  const right = Math.min(grid.columns, (rect.maxX - west) / dx);
  const top = Math.max(0, (rect.minZ - north) / dz);
  const bottom = Math.min(grid.rows, (rect.maxZ - north) / dz);
  const sample = (i, j) => height(west + i * dx, north + j * dz);
  for (let i = Math.floor(left); i < right; i++) {
    for (let j = Math.floor(top); j < bottom; j++) {
      const nw = sample(i, j),
        ne = sample(i + 1, j),
        sw = sample(i, j + 1),
        se = sample(i + 1, j + 1);
      const u0 = Math.max(0, left - i),
        u1 = Math.min(1, right - i);
      const v0 = Math.max(0, top - j),
        v1 = Math.min(1, bottom - j);
      for (const u of [u0, u1]) {
        for (const v of [v0, v1])
          visit(
            u + v <= 1 ? nw * (1 - u - v) + ne * u + sw * v : se * (u + v - 1) + ne * (1 - v) + sw * (1 - u),
          );
        if (1 - u >= v0 && 1 - u <= v1) visit(ne * u + sw * (1 - u));
      }
      for (const v of [v0, v1]) if (1 - v >= u0 && 1 - v <= u1) visit(ne * (1 - v) + sw * v);
    }
  }
}

export function footprint(x, z, width, depth) {
  return { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 };
}

function overlaps(r, polygon) {
  if (inside(r.minX, r.minZ, polygon)) return true;
  return polygon.some(([x, z], i) => {
    const [bx, bz] = polygon[(i + 1) % polygon.length];
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return true;
    for (const edge of [r.minX, r.maxX]) {
      if (x < edge === bx < edge) continue;
      const at = z + ((bz - z) * (edge - x)) / (bx - x);
      if (at >= r.minZ && at <= r.maxZ) return true;
    }
    for (const edge of [r.minZ, r.maxZ]) {
      if (z < edge === bz < edge) continue;
      const at = x + ((bx - x) * (edge - z)) / (bz - z);
      if (at >= r.minX && at <= r.maxX) return true;
    }
    return false;
  });
}

export function grade(rect, year, terrainAt = terrainHeight) {
  let low = Infinity,
    high = -Infinity;
  const visit = (y) => {
    low = Math.min(low, y);
    high = Math.max(high, y);
  };
  sampleGrid(rect, terrain, terrainAt, visit);
  if (year >= 1886) sampleGrid(rect, cityGrid, substrateHeight, visit);
  if (rect.maxX < -300 || rect.minX > 180 || rect.minZ > 250 || rect.maxZ < -300) return { low, high };
  if (year >= -20 && overlaps(rect, templeMountOutline)) visit(templeMountDeckY);
  if (year >= 1301 && overlaps(rect, terrace)) visit(3.111);
  if (year >= 1967) {
    if (overlaps(rect, lowerCourt)) visit(prayerY + 0.009);
    if (overlaps(rect, upperCourt)) visit(upperCourtY + 0.007);
  }
  return { low, high };
}

// Native scenes use absolute coordinates. Give each building a level base
// and extend its masonry down to the lowest triangle beneath it.
export function bench(x, z, width, depth, year = 2026) {
  const { low, high } = grade(footprint(x, z, width, depth), year);
  const top = high + 0.025;
  const bottom = low - 0.35;
  return { top, bottom, center: (top + bottom) / 2, height: top - bottom };
}
