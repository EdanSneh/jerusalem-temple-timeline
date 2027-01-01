import { loadScenes } from './landmark.js';
import { bench } from './ground.js';
import { Group } from 'three';

const x = 795;
const z = -1500;
export const pad = bench(x - 18, z - 24, 37, 32);
const y = pad.top;
export { x, y, z };

export function createScopus(detail, loader) {
  const estate = new Group();
  estate.name = 'Gray Hill estate and cornerstones';
  const opening = new Group();
  opening.name = 'Hebrew University opening';
  const prepareScopus = loadScenes('hebrew-university', loader, get => {
    estate.add(get('cornerstone'));
    detail.add(opening, [x + 29, y, z], [[240, get('opening')], [Infinity, get('opening-distant')]]);
  });
  return { estate, opening, prepareScopus };
}
