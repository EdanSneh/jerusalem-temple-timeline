import { MathUtils } from 'three';
import { compoundOutline } from '../data/jerusalem-2026.js';
import { terrainHeight } from '../core/background.js';

export function pointsFrom(flat) {
  const points = [];
  for (let i = 0; i < flat.length; i += 2) points.push([flat[i], flat[i + 1]]);
  return points;
}

export const templeMountOutline = pointsFrom(compoundOutline);
export const templeMountDeckY = 0.057;

// Keep the different-period reconstructions on the same sites.
export const rockShrineSite = { x: -56, z: -33 };
export const qibliSite = { x: -28.6, z: 174.2, heading: 0.17 };

export function inside(x, z, outline) {
  let hits = 0;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[i];
    const [bx, bz] = outline[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) hits++;
  }
  return hits % 2 === 1;
}

export function isOnTempleMount(x, z) {
  return x > -210 && x < 165 && z > -288 && z < 231 && inside(x, z, templeMountOutline);
}

// Relate mapped footprints and streets to the viewer's interpretive terrain.
export function cityHeight(x, z) {
  const natural = terrainHeight(x, z);
  if (isOnTempleMount(x, z)) return 0.04;
  const edge = Math.min(x + 935, -130 - x, z + 695, 611 - z);
  if (edge <= 0) return natural;
  const ridge = -17.1 + Math.min(600, Math.max(0, -x - 245)) * 0.056
    + 7.2 * Math.sin((z - 109) * 0.0042) + 2.4 * Math.cos((x + z) * 0.017);
  return MathUtils.lerp(natural, Math.max(natural, ridge), MathUtils.smoothstep(edge, 0, 75));
}
