import { loadScenes } from './landmark.js';
import { Group } from 'three';
import { terrainHeight } from '../core/background.js';

const x = 501;
const z = 147;
const ground = terrainHeight(x, z);
export { x, z, ground };

export function createCemetery(detail, loader) {
  const burialCaves = new Group();
  burialCaves.name = 'Mount of Olives burial caves';
  const cemetery = new Group();
  cemetery.name = 'Mount of Olives Jewish cemetery';
  const prepareCemetery = loadScenes('olives-cemetery', loader, get => {
    burialCaves.add(get('burial-caves'));
    detail.add(cemetery, [x, ground, z], [[155, get('representative')], [Infinity, get('distant')]]);
  });
  return { burialCaves, cemetery, prepareCemetery };
}
