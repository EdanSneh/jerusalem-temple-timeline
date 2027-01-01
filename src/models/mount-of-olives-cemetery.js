import { loadScenes } from './landmark.js';
import { bench } from './ground.js';
import { Group } from 'three';
import { terrainHeight } from '../core/background.js';

const x = 501;
const z = 147;
const ground = terrainHeight(x, z);
export { x, z, ground };

export function createCemetery(builder, detail, loader) {
  const { use, box, material, flushParts, limestone } = builder;
  const burialCaves = new Group();
  burialCaves.name = 'Mount of Olives burial caves';
  const prepareBurialCaves = loadScenes('olives-cemetery', loader, get => {
    burialCaves.add(get('burial-caves'));
  });
  const facing = material(0xb3a386);
  const cemetery = new Group();
  cemetery.name = 'Mount of Olives Jewish cemetery';
  const stone = [material(0xd0b991), material(0xe1cdaa), material(0xbfac8e)];
  const variants = [325, Infinity].map((distance, level) => {
    const model = new Group();
    use(model);
    for (let terrace = 0; terrace < 9; terrace++) {
      const cx = x - 31 + terrace * 8.5;
      for (let row = 0; row < 9; row++) {
        const cz = z - 50 + row * 12.8 + Math.sin(terrace * 0.8) * 6;
        if ((terrace === 0 || terrace > 6) && (row === 0 || row > 6)) continue;
        const cy = terrainHeight(cx, cz);
        const tone = stone[(terrace * 2 + row) % stone.length];
        box(facing, cx - 2.7, cy - 0.45, cz, 0.85, 2.5, 12.52);
        if (level === 0) {
          for (let i = 0; i < 7; i++) {
            const sz = cz - 5.25 + i * 1.55;
            const sx = cx + (i % 2) * 2.55;
            const grave = bench(sx, sz, 2.54, 1.19);
            const sy = grave.top;
            box(stone[(row + i) % 3], sx, grave.center + 0.32, sz, 2.28, grave.height + 0.64, 0.97, 0.06);
            box(tone, sx, sy + 0.69, sz, 2.46, 0.13, 1.04, 0.06);
          }
        } else {
          const rowPad = bench(cx + 0.9, cz, 4.1, 10.35);
          box(tone, cx + 0.9, rowPad.center + 0.36, cz, 4.1, rowPad.height + 0.72, 10.35);
        }
      }
    }
    flushParts();
    return [distance, model];
  });
  detail.add(cemetery, [x, ground, z], variants);
  return { burialCaves, cemetery, prepareBurialCaves };
}
