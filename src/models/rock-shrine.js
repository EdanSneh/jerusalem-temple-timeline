import { loadScenes } from './landmark.js';
import { shrineTileTexture } from '../textures/stone-textures.js';

export async function createRockShrine(group) {
  const materials = new Map();
  await loadScenes('dome-of-the-rock', undefined, get => {
    const scene = get('later-shrine');
    group.add(scene);
    scene.traverse(mesh => {
      if (!mesh.isMesh || !mesh.material.name) return;
      const { name } = mesh.material;
      if (!materials.has(name)) materials.set(name, new Set());
      materials.get(name).add(mesh.material);
    });
  })();
  const [tiles] = materials.get('tiles');
  const ottoman = tiles.map;
  const medieval = shrineTileTexture(false);
  // GLTFLoader can split a material between ordinary and instanced meshes.
  function recolor(name, color) {
    for (const material of materials.get(name)) material.color.setHex(color);
  }
  function setFinish(period) {
    tiles.map = period === 'medieval' ? medieval : ottoman;
    recolor('wallBody', period === 'medieval' ? 0x4e7065 : 0x2f6481);
    recolor('blue', period === 'medieval' ? 0x5a7868 : 0x35788d);
    recolor('border', period === 'medieval' ? 0xc3ad77 : 0x6199ad);
    recolor('metal', period === 'gold' ? 0xe0aa34 : 0x817f70);
  }
  setFinish('gold');
  return setFinish;
}
