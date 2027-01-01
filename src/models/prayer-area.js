import * as THREE from 'three';
import { prayerY, upperCourtY } from './western-wall.js';

// Local coordinates run south along the wall and west into the plaza.
export function furnishPrayerArea(builder, wallPoint, angle) {
  const { box, boxBetween, material, cylinder, part, brightStone, recess, bronze, gold } = builder;
  const [originX, originZ] = wallPoint(0);
  const face = (t, d) => [originX + t * Math.cos(angle) + d * Math.sin(angle),
    originZ - t * Math.sin(angle) + d * Math.cos(angle)];
  const enamel = material(0xe4dfd0);
  const pewter = material(0xb7b9b5);
  const iron = material(0x474744, 0.6, 0.24);
  const walnut = material(0x714831);
  const linen = material(0xdfcdad);
  const books = [recess, material(0x593235), material(0x263c4b)];
  function block(surface, t, d, y, width, height, depth) {
    const [x, z] = face(t, d);
    box(surface, x, prayerY + y, z, width, height, depth, angle);
  }

  function screen(from, to, count, height) {
    const at = i => from.map((v, axis) => THREE.MathUtils.lerp(v, to[axis], i / count));
    for (let i = 0; i <= count; i++) {
      const [x, z] = at(i);
      box(iron, x, prayerY + height / 2, z, 0.09, height, 0.09, angle);
      box(gold, x, prayerY + height, z, 0.12, 0.09, 0.12, angle);
      if (!i) continue;
      for (const y of [0.15, height - 0.08]) {
        boxBetween(iron, at(i - 1), at(i), prayerY + y, 0.07, 0.085);
      }
      boxBetween(linen, at(i - 1), at(i), prayerY + height / 2, height - 0.23, 0.04, i % 2 ? 1 : 0.92);
    }
  }
  screen(face(32, 0.65), face(32, 47), 29, 1.63);
  for (const [start, end] of [[10, 16], [20, 34], [38, 47]]) {
    screen(face(start, 47), face(end, 47), Math.ceil((end - start) / 1.6), 1.24);
  }

  // Open-backed chairs in small banks with cross aisles and a clear strip at the stones.
  for (const d of [6, 8, 14, 16, 24, 26, 34, 36]) {
    for (const t of [10, 17, 25, 36, 42]) {
      for (let i = 0; i < 5; i++) {
        if ((t + d + i) % 9 === 0) continue;
        const s = t + i * 0.66;
        const chair = t === 17 || t === 36 ? iron : pewter;
        block(chair, s, d, 0.45, 0.46, 0.065, 0.47);
        block(chair, s, d + 0.21, 0.77, 0.46, 0.22, 0.052);
        for (const side of [-0.19, 0.19]) {
          block(chair, s + side, d + 0.21, 0.4, 0.043, 0.8, 0.05);
          block(chair, s + side, d - 0.19, 0.22, 0.043, 0.44, 0.05);
        }
      }
      if (d % 10 === 6 || d === 8) continue;
      block(walnut, t + 1, d - 0.89, 0.94, 1.05, 0.09, 0.58);
      block(bronze, t + 1, d - 0.89, 0.46, 0.13, 0.92, 0.13);
      block(walnut, t + 1, d - 0.89, 0.07, 0.7, 0.12, 0.46);
      block(books[1], t + 1, d - 0.85, 1.02, 0.23, 0.07, 0.32);
    }
  }

  for (const t of [11.4, 14.1, 21.5, 24.2, 26.9, 29.6, 40, 42.7, 45.4]) {
    block(brightStone, t, 46.55, 0.9, 2.68, 1.8, 0.26);
    for (const side of [-1.28, 1.28]) block(brightStone, t + side, 46.28, 0.9, 0.14, 1.8, 0.44);
    for (let row = 0; row < 4; row++) {
      const y = 0.27 + row * 0.36;
      block(walnut, t, 46.27, y, 2.42, 0.055, 0.44);
      for (let i = 0; i < 15; i++) {
        const h = 0.22 + ((i + row) % 4) * 0.028;
        block(books[(row + Math.floor(i / 4)) % 3], t - 1.1 + 0.155 * i, 46.25,
          y + h / 2 + 0.025, 0.144, h, 0.3);
      }
    }
    block(brightStone, t, 46.3, 1.75, 2.69, 0.14, 0.7);
  }

  const shade = new THREE.ConeGeometry(1, 1, 10);
  for (const t of [12, 22, 26.5, 31, 41, 45.5]) {
    const [x, z] = face(t, 43.1);
    cylinder(iron, x, prayerY + 1.4, z, 0.07, 2.8);
    cylinder(brightStone, x, prayerY + 0.09, z, 0.56, 0.18);
    part(shade, enamel, x, prayerY + 2.72, z, 2.07, 0.78, 2.07);
    cylinder(enamel, x, prayerY + 3.12, z, 0.14, 0.13);
  }
  for (const [t, d] of [[10, 50], [47, 50], [4, 16], [46, 4]]) {
    const [x, z] = face(t, d);
    cylinder(iron, x, prayerY + 5.5, z, 0.17, 11);
    cylinder(bronze, x, prayerY + 0.62, z, 0.36, 1.24);
    block(iron, t, d, 10.8, 2.95, 0.14, 0.15);
    for (let i = -2; i <= 2; i++) {
      block(iron, t + i * 0.58, d, 11.1, 0.52, 0.44, 0.29);
      block(enamel, t + i * 0.58, d - 0.15, 11.1, 0.44, 0.36, 0.03);
    }
  }

  // The mapped building above the upper landing has a tall exposed basement.
  // Follow its east frontage, keeping the landing clear in front of the doors.
  const frontage = [[-225.9, 125.2], [-218.1, 164.8]];
  const [[x0, z0], [x1, z1]] = frontage;
  const heading = Math.atan2(x1 - x0, z1 - z0);
  const length = Math.hypot(x1 - x0, z1 - z0);
  function bay(surface, along, out, y, width, height, depth) {
    box(surface, x0 + along * Math.sin(heading) + out * Math.cos(heading), upperCourtY + y,
      z0 + along * Math.cos(heading) - out * Math.sin(heading), depth, height, width, heading);
  }
  for (const y of [0.32, 4.86, 9.76]) bay(brightStone, length / 2, 0.13, y, length, 0.26, 0.48);
  for (let i = 0; i < 10; i++) {
    const center = (i + 0.5) * length / 10;
    bay(brightStone, center - length / 20, 0.11, 2.44, 0.48, 4.88, 0.49);
    bay(brightStone, center, 0.14, 3.83, 3.22, 0.27, 0.53);
    bay(walnut, center, 0.1, 1.86, 2.8, 3.72, 0.24);
    for (const side of [-0.63, 0.63]) {
      bay(iron, center + side, 0.23, 2.13, 1.12, 2.78, 0.07);
      bay(bronze, center + side, 0.28, 2.14, 1.12, 0.08, 0.09);
    }
    bay(brightStone, center, 0.1, 6.2, 1.92, 0.19, 0.49);
    bay(iron, center, 0.08, 7.43, 1.65, 2.31, 0.19);
    for (let bar = -2; bar <= 2; bar++) bay(bronze, center + bar * 0.3, 0.21, 7.43, 0.05, 2.31, 0.05);
  }
}
