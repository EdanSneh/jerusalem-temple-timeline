import * as THREE from 'three';
import { shrineTileTexture, shrineMarbleTexture, domeMetalTexture } from '../textures/stone-textures.js';
import { rockShrineSite } from './site-plan.js';

const { x: centerX, z: centerZ } = rockShrineSite;

export function createRockShrine(builder, group, base) {
  const { use, slab, material, box, boxBetween, part, solid, cylinder, flushParts, marble, brightStone, recess } = builder;
  use(group);
  const medieval = shrineTileTexture(false);
  const ottoman = shrineTileTexture(true);
  const tiles = material(0xffffff, 0.77);
  tiles.map = ottoman;
  const wallBody = material(0x2f6481);
  const marblePanel = material(0xffffff, 0.8);
  marblePanel.map = shrineMarbleTexture();
  const blue = material(0x35788d);
  const border = material(0x6199ad);
  const silver = material(0x69757d, 0.76, 0.18);
  const metal = material(0xce9b2e, 0.42, 0.24);
  metal.map = domeMetalTexture();
  const finial = material(0xa27736, 0.52, 0.29);
  const outline = radius => Array.from({ length: 8 }, (_, i) => {
    const a = (i + 0.5) * Math.PI / 4;
    return [centerX + Math.cos(a) * radius, centerZ + Math.sin(a) * radius];
  });
  const shrine = outline(27.35);
  slab(shrine, base + 12.15, 12.14, wallBody);
  slab(outline(27.45), base + 6.02, 6.01, marble);
  const roof = new THREE.CylinderGeometry(12.1, 27.83, 3.03, 8);
  solid(roof, silver, centerX, base + 13.7, centerZ, Math.PI / 8);
  cylinder(wallBody, centerX, base + 19.03, centerZ, 23.13, 9.2);
  cylinder(brightStone, centerX, base + 23.6, centerZ, 23.55, 0.38);
  const dome = new THREE.LatheGeometry(Array.from({ length: 24 }, (_, i) => {
    const a = i / 23 * Math.PI / 2;
    return new THREE.Vector2(11.93 * Math.cos(a), 13.74 * Math.sin(a));
  }), 80);
  solid(dome, metal, centerX, base + 23.8, centerZ);
  cylinder(finial, centerX, base + 38.1, centerZ, 0.33, 1.59);
  const crescent = new THREE.TorusGeometry(0.46, 0.09, 6, 17, Math.PI * 1.63).rotateZ(Math.PI * 0.21);
  solid(crescent, finial, centerX, base + 39.31, centerZ);

  const arch = new THREE.Shape();
  arch.moveTo(-0.5, 0);
  arch.lineTo(0.5, 0);
  arch.lineTo(0.5, 0.56);
  arch.absarc(0, 0.56, 0.5, 0, Math.PI);
  arch.closePath();
  const window = new THREE.ShapeGeometry(arch, 12);

  for (let i = 0; i < shrine.length; i++) {
    const a = shrine[i];
    const b = shrine[(i + 1) % shrine.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / length;
    const dz = (b[1] - a[1]) / length;
    const facing = Math.atan2(dz, -dx);
    const at = (t, offset) => [a[0] + dx * t + dz * offset, a[1] + dz * t - dx * offset];
    const portal = i % 2 === 1;
    const panels = portal ? [[0, 0.36], [0.64, 1]] : [[0, 1]];
    for (const [start, end] of panels) {
      boxBetween(marblePanel, at(start * length, 0.16), at(end * length, 0.16), base + 3.07, 5.64, 0.19);
    }
    boxBetween(tiles, at(0, 0.12), at(length, 0.12), base + 9.09, 5.48, 0.27);
    for (const [y, h, surface] of [[0.6, 0.23, brightStone], [6.2, 0.24, border],
      [10.7, 0.24, border], [11.72, 0.58, blue], [12.09, 0.22, brightStone]]) {
      boxBetween(surface, at(0, 0.31), at(length, 0.31), base + y, h, 0.23);
    }
    for (let j = 0; j < 6; j++) {
      const t = (j + 0.5) * length / 6;
      const [x, z] = at(t, 0.28);
      const [wx, wz] = at(t, 0.323);
      part(window, border, x, base + 6.96, z, 2.63, 2.67, 1, facing);
      part(window, recess, wx, base + 7.21, wz, 1.73, 2.18, 1, facing);
      box(brightStone, wx, base + 8.15, wz, 0.082, 1.49, 0.13, facing);
      box(brightStone, wx, base + 8.18, wz, 1.15, 0.075, 0.13, facing);
      if (j < 5) {
        const [px, pz] = at((j + 1) * length / 6, 0.288);
        box(border, px, base + 8.62, pz, 0.087, 3.45, 0.1, facing);
      }
    }
    if (portal) {
      const [x, z] = at(length / 2, 0.24);
      part(window, border, x, base + 0.04, z, 4.7, 4.39, 1, facing);
      const [dx, dz] = at(length / 2, 0.29);
      part(window, recess, dx, base + 0.10, dz, 3.73, 3.8, 1, facing);
      box(brightStone, x, base + 4.85, z, 5.38, 0.31, 1.29, facing);
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const x = Math.sin(a);
    const z = Math.cos(a);
    part(window, border, centerX + 11.58 * x, base + 16.24, centerZ + 11.58 * z, 1.91, 3.51, 1, a);
    part(window, recess, centerX + 11.61 * x, base + 16.51, centerZ + 11.61 * z, 1.23, 2.91, 1, a);
  }
  flushParts();

  function setFinish(period) {
    tiles.map = period === 'medieval' ? medieval : ottoman;
    wallBody.color.setHex(period === 'medieval' ? 0x4e7065 : 0x2f6481);
    blue.color.setHex(period === 'medieval' ? 0x5a7868 : 0x35788d);
    border.color.setHex(period === 'medieval' ? 0xc3ad77 : 0x6199ad);
    metal.color.setHex(period === 'gold' ? 0xe0aa34 : 0x817f70);
  }
  setFinish('gold');
  return setFinish;
}
