import { bench } from './ground.js';
import { Group } from 'three';
import { terrainHeight } from '../core/background.js';

const x = 795;
const z = -1500;
const pad = bench(x - 18, z - 24, 37, 32);
const y = pad.top;
export { x, y, z };

export function createScopus(builder, detail) {
  const { use, box, part, material, flushParts, limestone, ashlar, marble, recess, unitBox, boxBetween } = builder;
  const redRoof = material(0x9b6850);
  const cloth = material(0xc8b38b);
  const estate = new Group();
  estate.name = 'Gray Hill estate and cornerstones';
  use(estate);
  box(ashlar, x - 18, pad.center, z - 24, 37, pad.height, 32);
  box(limestone, x - 18, y + 3.6, z - 24, 30, 7.2, 23);
  box(redRoof, x - 18, y + 7.32, z - 24, 31.5, 0.6, 24.3);
  box(limestone, x - 18, y + 7.92, z - 24, 31.3, 0.7, 24.18);
  box(marble, x - 18, y + 0.56, z - 10, 28, 1.1, 6.1);
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      box(recess, x - 18 + i * 5, y + 4.32, z - 24 + 11.54 * side, 1.58, 2.68, 0.11);
    }
  }
  for (let i = 0; i < 12; i++) {
    const cx = x - 36 + i % 6 * 4.05;
    const cz = z + 1 + Math.floor(i / 6) * 3.8;
    box(marble, cx, terrainHeight(cx, cz) + 0.21, cz, 2.5, 0.74, 1.52, -0.055);
  }
  flushParts();

  const opening = new Group();
  opening.name = 'Hebrew University opening';
  const variants = [240, Infinity].map((distance, level) => {
    const model = new Group();
    use(model);
    // The 1925 event used seating on the hillside and a temporary platform.
    const sx = x + 49;
    const platform = bench(sx + 4, z, 15, 23);
    const sy = platform.top;
    box(ashlar, sx + 4, platform.center, z, 15, platform.height, 23);
    box(marble, sx + 4, sy + 0.52, z, 10, 1.65, 22);
    box(cloth, sx + 3, sy + 6.85, z, 10.5, 0.26, 22.5);
    for (const dz of [-10.8, 10.8]) {
      for (const dx of [-1.7, 8.4]) box(limestone, sx + dx, sy + 3.7, z + dz, 0.42, 6.4, 0.42);
    }
    for (let row = 0; row < (level === 0 ? 10 : 5); row++) {
      const radius = 13.5 + row * (level === 0 ? 3.22 : 6.44);
      const floor = sy + row * (level === 0 ? 0.78 : 1.56) - 0.35;
      const segments = level === 0 ? 22 : 10;
      for (let i = 0; i < segments; i++) {
        const a = 2.29 + 1.7 * i / segments;
        const b = 2.29 + 1.7 * (i + 1) / segments;
        const aPoint = [sx + Math.cos(a) * radius, z + Math.sin(a) * radius];
        const bPoint = [sx + Math.cos(b) * radius, z + Math.sin(b) * radius];
        const cx = (aPoint[0] + bPoint[0]) / 2;
        const cz = (aPoint[1] + bPoint[1]) / 2;
        const rowPad = bench(cx, cz, Math.abs(aPoint[0]-bPoint[0])+2.75, Math.abs(aPoint[1]-bPoint[1])+2.75);
        const ground = Math.max(floor, rowPad.top);
        boxBetween(limestone, aPoint, bPoint, (ground + rowPad.bottom)/2, ground - rowPad.bottom, 2.75);
        if (level === 0 && (i + row) % 5 !== 1) {
          part(unitBox, i % 4 === 0 ? cloth : recess, cx, ground + 0.79, cz, 0.59, 1.09, 0.46, a - Math.PI);
          box(limestone, cx, ground + 1.46, cz, 0.39, 0.33, 0.35);
        }
      }
    }
    flushParts();
    return [distance, model];
  });
  detail.add(opening, [x + 29, y, z], variants);
  return { estate, opening };
}
