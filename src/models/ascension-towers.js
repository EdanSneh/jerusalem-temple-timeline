import { createLandmark } from './landmark.js';
import { bench } from './ground.js';
import { ascensionRidge } from '../core/background.js';

const [russianX, russianZ] = ascensionRidge.russian;
const [augustaX, augustaZ] = ascensionRidge.augusta;
export const russianPad = bench(russianX + 4, russianZ + 8, 34, 68);
const russianY = russianPad.top;
export const augustaPad = bench(augustaX + 10, augustaZ + 8, 48, 60);
const augustaY = augustaPad.top;
export { russianX, russianZ, russianY, augustaX, augustaZ, augustaY };

export function createAscension(detail, loader) {
  const russian = createLandmark('russian-ascension', 'Russian Orthodox Church of the Ascension',
    [russianX, russianY, russianZ], detail, 335, 22, loader);
  const augusta = createLandmark('augusta-victoria', 'Augusta Victoria Church of the Ascension',
    [augustaX, augustaY, augustaZ], detail, 335, 22, loader);
  return {
    russian: russian.group, augusta: augusta.group,
    prepareRussian: russian.prepare, prepareAugusta: augusta.prepare,
  };
}
