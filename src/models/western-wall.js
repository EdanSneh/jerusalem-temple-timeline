import * as THREE from 'three';
import { ashlarTexture, pavedSurface, pavingTexture } from '../core/stone-textures.js';
import { plazaOutline } from '../data/jerusalem-2026.js';
import { terrainHeight } from '../core/background.js';
import { inside, pointsFrom } from './site-plan.js';

export const prayerY = -19.82;
export const upperCourtY = -17.08;
export const lowerCourt = pointsFrom(plazaOutline);
export const upperCourt = [[-280, 106], [-228, 102], [-211, 189], [-228, 208], [-264, 208], [-282, 190]];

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

export function createWesternWall(builder) {
  const { use, material, box, boxBetween, part, flushParts } = builder;
  const wall = new THREE.Group();
  wall.name = 'Western Wall masonry';
  const notes = new THREE.Group();
  notes.name = 'Western Wall prayer notes';
  const paperPieces = [];
  use(wall);
  const mortar = material(0x9d937d);
  const ashlarFace = material(0xd9c8a5);
  ashlarFace.map = ashlarTexture();
  const weathered = material(0xc5b7a2);
  weathered.map = ashlarFace.map;
  const leaves = material(0x6d7750);
  const paper = material(0xeee6d7);
  const greenery = new THREE.IcosahedronGeometry(1, 1);
  let seed = 2409;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Follow the bend in the mapped retaining wall so it cannot cover the stone courses.
  const runs = prayerWall.slice(1).map(([x, z], i) => {
    const [startX, startZ] = prayerWall[i];
    const length = Math.hypot(x - startX, z - startZ);
    const dx = (x - startX) / length;
    const dz = (z - startZ) / length;
    return {
      length,
      point: (t, offset) => [startX + dx * t - dz * offset, startZ + dz * t + dx * offset],
    };
  });
  const [north, south] = runs;
  const length = north.length + south.length;
  const [a, b] = westernFace;
  const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  const face = (t, offset = 0) => t < north.length ? north.point(t, offset) : south.point(t - north.length, offset);
  for (const run of runs) {
    const a = run.point(0, 0.22), b = run.point(run.length, 0.22);
    const base = Math.min(prayerY - 1, terrainHeight(...a) - 2, terrainHeight(...b) - 2);
    boxBetween(mortar, a, b, (base + 3.45) / 2, 3.45 - base, 0.39);
  }

  let bottom = prayerY + 0.05;
  for (let row = 0; row < 28; row++) {
    const large = row < 7;
    const middle = row >= 7 && row < 12;
    const height = large ? [1.24, 1.14, 1.22, 1.19, 1.15, 1.13, 1.12][row] : middle ? 0.79 : 0.58;
    const width = large ? 4.05 : middle ? 1.87 : 1.27;
    let start = 0;
    let index = 0;
    while (start < length - 0.07) {
      const size = index === 0 ? width * (0.35 + random() * 0.65) : width * (0.6 + random() * 0.86);
      const end = Math.min(start < north.length ? north.length : length, start + size);
      if (end - start > 0.12) {
        const stone = row < 10 ? ashlarFace : weathered;
        boxBetween(stone, face(start + 0.021, 0.38), face(end - 0.021, 0.38),
          bottom + height / 2, height - 0.032, 0.27, 0.74 + random() * 0.28);
        if (large && end - start > 0.45) {
          boxBetween(stone, face(start + 0.11, 0.514), face(end - 0.11, 0.514),
            bottom + height * 0.51, height - 0.21, 0.107, 0.80 + random() * 0.22);
        }
      }
      if ((row === 4 || row === 7 || row === 10 || row === 14 || row === 22) && random() < 0.51) {
        const [x,z] = face(start, 0.59);
        const spread = 0.23 + random() * 0.38;
        part(greenery, leaves, x, bottom + height * 0.12, z, spread, 0.21 + random() * 0.25, spread * 0.82, random() * 6);
      }
      if (row < 3) {
        for (let note = start + 0.14; note < end - 0.08; note += 0.51 + random() * 0.78) {
          if (random() < 0.68) {
            const [x, z] = face(note, 0.56);
            paperPieces.push([x, bottom + (row === 0 ? 0.75 : 0.04) + random() * 0.11, z,
              0.058 + random() * 0.064, 0.035 + random() * 0.039, 0.047, angle, 0.7 + random() * 0.2]);
          }
        }
      }
      start = end;
      index++;
    }
    bottom += height;
  }

  flushParts();
  use(notes);
  for (const piece of paperPieces) box(paper, ...piece);
  flushParts();
  return { wall, notes, face, angle };
}

export function createPrayerCourts(builder) {
  const { use, material, box, slab, joints, flushParts } = builder;
  const group = new THREE.Group();
  group.name = 'Western Wall Plaza stone courts';
  use(group);
  const paving = material(0xcec8b9);
  const pavers = pavingTexture();
  // The two courts are retained above the natural slope.
  slab(lowerCourt, prayerY - 0.06, foundationDepth(lowerCourt, prayerY, 8.8), joints);
  slab(upperCourt, upperCourtY - 0.04, foundationDepth(upperCourt, upperCourtY, 7.0), joints);
  pavedSurface(group, lowerCourt, prayerY + 0.009, 0xd9d3c6, pavers, 4.6);
  pavedSurface(group, upperCourt, upperCourtY + 0.007, 0xcac3b8, pavers, 6.2);
  for (let i = 0; i < 12; i++) {
    const cx = -227.2 + i * 0.72;
    const top = THREE.MathUtils.lerp(upperCourtY + 0.02, prayerY + 0.14, i / 11);
    box(paving, cx, top - 1.53, 136.3, 0.74, 3.06, 44.7, -0.16);
  }

  flushParts();
  return group;
}
