import { loadScenes } from './landmark.js';
import boundaries from '../data/paving-boundaries.js';
import { plazaOutline } from '../data/jerusalem-2026.js';
import { terrainHeight } from '../core/background.js';
import { inside, pointsFrom } from './site-plan.js';

export const prayerY = -19.82;
export const upperCourtY = -17.08;
export const lowerCourt = pointsFrom(plazaOutline);
export const upperCourt = boundaries.upperPrayerCourt;

const prayerWall = [[-144.6, 85.8], [-138.9, 122.6], [-134.4, 144.1]];
export const westernFace = [prayerWall[0], prayerWall.at(-1)];

export function courtHeight(x, z) {
  if (inside(x, z, lowerCourt)) return prayerY + 0.009;
  if (inside(x, z, upperCourt)) return upperCourtY + 0.007;
  return undefined;
}

export function foundationDepth(outline, top, depth) {
  const lowPoint = Math.min(...outline.map(([x, z]) => terrainHeight(x, z)));
  return Math.max(depth, top - lowPoint + 1.5);
}

export function wallLayout() {
  // Follow the bend in the mapped retaining wall so it cannot cover the stone courses.
  const runs = prayerWall.slice(1).map(([x, z], i) => {
    const [startX, startZ] = prayerWall[i];
    const length = Math.hypot(x - startX, z - startZ);
    const dx = (x - startX) / length;
    const dz = (z - startZ) / length;
    return {
      length,
      angle: -Math.atan2(dz, dx),
      point: (t, offset) => [startX + dx * t - dz * offset, startZ + dz * t + dx * offset],
    };
  });
  const [north, south] = runs;
  const length = north.length + south.length;
  const [a, b] = westernFace;
  const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  const face = (t, offset = 0) => t < north.length ? north.point(t, offset) : south.point(t - north.length, offset);
  return { runs, length, face, angle };
}

export async function createWesternWall(loader, modern = false) {
  let wall, notes;
  await loadScenes('western-wall', loader, get => {
    const scene = get(modern ? 'wall-2026' : 'wall');
    [wall, notes] = scene.children;
  })();
  const { face, angle } = wallLayout();
  return { wall, notes, face, angle };
}

export async function createPrayerCourts(loader, modern = false) {
  let courts;
  await loadScenes('western-plaza', loader, get => {
    courts = get(modern ? 'courts-2026' : 'courts');
  })();
  return courts;
}
