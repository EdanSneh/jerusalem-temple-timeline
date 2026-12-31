import { bench } from './ground.js';
import * as THREE from 'three';
import { terrainHeight } from '../core/background.js';
import { masonryTexture, pavedSurface, pavingTexture } from '../core/stone-textures.js';
import { prayerY, westernFace } from './western-wall.js';

const [northFace, southFace] = westernFace;
const wallX = z => northFace[0] + (z - northFace[1]) * (southFace[0] - northFace[0]) / (southFace[1] - northFace[1]);

export function createOldCity(builder, detail) {
  const { use, box, boxBetween, slab, solid, part, material, flushParts, random,
    limestone, joints, retainingStone, brightStone, ashlar, recess, roof } = builder;
  const group = new THREE.Group();
  const lane = new THREE.Group();
  const mughrabi = new THREE.Group();
  group.name = 'Old City streets and quarter edges';
  lane.name = 'Historic prayer lane';
  mughrabi.name = 'Mughrabi Quarter';

  const flagstone = material(0xcbb797);
  const coursedStone = material(0xd4c3a4);
  coursedStone.map = masonryTexture();
  use(lane);
  const laneOutline = [[wallX(93) - 5.65, 93], [wallX(93), 93], [wallX(121), 121], [wallX(121) - 5.28, 121]];
  slab(laneOutline, prayerY - 0.03, 9.2, joints);
  pavedSurface(lane, laneOutline, prayerY, 0xcbbda5, pavingTexture(), 4.3);
  flushParts();

  function mughrabiRow(centerX, centerZ) {
    const buildings = Array.from({ length: 5 }, (_, index) => {
      const offset = (index - 2) * 13.9;
      return { x: centerX + index % 2 * 2.1 + offset * 0.17, z: centerZ + offset, top: prayerY + 0.36,
        width: 11.35 + random() * 3.0, depth: 11.2 + random() * 2.9, height: 5.5 + random() * 5.7, tint: 0.74 + random() * 0.22 };
    });
    const variants = [285, Infinity].map((distance, level) => {
      const model = new THREE.Group();
      use(model);
      buildings.forEach(({ x, z, top, width, depth, height, tint }, i) => {
        const bottom = Math.min(top - 0.35, bench(x, z, width, depth, 1886).bottom);
        box(ashlar, x, (top+bottom)/2, z, width, top-bottom, depth, 0, tint);
        box(level === 0 ? coursedStone : limestone, x, top + height / 2, z, width, height, depth, 0, tint);
        box(brightStone, x, top + height + 0.32, z, width + 0.52, 0.62, depth + 0.52, 0, tint);
        if (i % 4 === 0) {
          const dome = level === 0 ? cityDome : cityDomeLow;
          part(dome, limestone, x + 0.7, top + height + 0.63, z - 1.0, 3.15, 2.24, 3.15);
        }
        if (level === 0) {
          for (const sign of [-1, 1]) {
            for (const dx of [-3.05, 0, 3.05]) {
              box(recess, x + dx, top + height - 2.04, z + sign * (depth / 2 + 0.016), 0.92, 1.47, 0.055);
              box(retainingStone, x + dx, top + height - 2.89, z + sign * (depth / 2 + 0.12), 1.32, 0.25, 0.33);
            }
            box(recess, x + 0.9, top + 1.15, z + sign * (depth / 2 + 0.021), 1.53, 2.28, 0.065);
          }
          if (i % 3 === 0) {
            box(roof, x, top + 2.7, z + depth / 2 + 1.2, 6.8, 0.25, 2.7);
            for (const dx of [-3.1, 3.1]) box(ashlar, x + dx, top + 1.35, z + depth / 2 + 2.3, 0.24, 2.7, 0.24);
          }
        }
      });
      flushParts();
      return [distance, model];
    });
    const block = new THREE.Group();
    mughrabi.add(block);
    detail.add(block, [centerX, buildings[0].top + 5, centerZ], variants);
    return block;
  }

  const cityDome = new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  const cityDomeLow = new THREE.SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2);
  const mughrabiBlocks = [-154, -172, -191, -210, -230, -250]
    .map(x => mughrabiRow(x, 114 + (Math.abs(x) % 5)));

  use(group);
  // Later streets occupy terraces above the low ground beside the Western Wall.
  function quarterHeight(x, z) {
    const land = terrainHeight(x, z);
    const northern = z < 32;
    const slope = northern ? -14 + (z + 102) * 0.036 : -9 + (-x - 285) * 0.076;
    return Math.max(land, slope);
  }

  // The raised eastern stretch of Chain Street approaches the gate above arched supports.
  const bridgeArch = new THREE.Shape();
  bridgeArch.moveTo(-7, 0);
  bridgeArch.lineTo(-4.75, 0);
  bridgeArch.lineTo(-4.75, 4.6);
  bridgeArch.absarc(0, 4.6, 4.75, Math.PI, 0, true);
  bridgeArch.lineTo(4.75, 0);
  bridgeArch.lineTo(7, 0);
  bridgeArch.lineTo(7, 11.5);
  bridgeArch.lineTo(-7, 11.5);
  bridgeArch.closePath();
  const bridgeGeometry = new THREE.ExtrudeGeometry(bridgeArch, { depth: 6.1, bevelEnabled: false, curveSegments: 11 });
  for (let i = 0; i < 14; i++) {
    const x = -347 + i * 13.7;
    const z = 25;
    const y = THREE.MathUtils.lerp(quarterHeight(-347, z) + 0.8, -0.56, i / 13);
    if (i > 5) {
      const ground = Math.min(prayerY, bench(x, z, 13.9, 6.1, 1886).bottom);
      box(ashlar, x, (ground + y - 11.1) / 2, z, 13.9, y - 11.1 - ground, 6.1);
      solid(bridgeGeometry, limestone, x, y - 11.45, z - 3.05);
    } else {
      const bottom = Math.min(y - 1.5, bench(x, z, 13.9, 5.9, 1886).bottom);
      box(ashlar, x, (bottom + y) / 2, z, 13.9, y - bottom, 5.9);
    }
    box(flagstone, x, y + 0.11, z, 13.8, 0.25, 6.35);
  }
  const gate = new THREE.Shape();
  gate.moveTo(-4.1, 0);
  gate.lineTo(-2.15, 0);
  gate.lineTo(-2.15, 2.85);
  gate.absarc(0, 2.85, 2.15, Math.PI, 0, true);
  gate.lineTo(2.15, 0);
  gate.lineTo(4.1, 0);
  gate.lineTo(4.1, 7.5);
  gate.lineTo(-4.1, 7.5);
  gate.closePath();
  solid(new THREE.ExtrudeGeometry(gate, { depth: 2.95, bevelEnabled: false, curveSegments: 13 }),
    limestone, wallX(25) - 2.6, 0.1, 25.8, Math.PI / 2);
  flushParts();

  return { group, lane, mughrabi, mughrabiBlocks };
}
