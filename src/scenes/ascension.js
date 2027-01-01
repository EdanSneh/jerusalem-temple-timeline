import { russianX, russianZ, russianY, augustaX, augustaZ, augustaY } from '../models/ascension-towers.js';
export { createAscension } from '../models/ascension-towers.js';

export const ascensionClearings = [[russianX, russianZ, 46], [augustaX, augustaZ, 58]];
export const ascensionViews = {
  ascension: { title: 'Ascension towers', position: [22, 280, -586],
    focus: [1128, 104, -593], fov: 52 },
  russian: { title: 'Russian Candle', position: [922, russianY + 78, -43],
    focus: [russianX, russianY + 30, russianZ + 8], fov: 38 },
  augusta: { title: 'Augusta Victoria', position: [1019, augustaY + 71, -975],
    focus: [augustaX + 8, augustaY + 23, augustaZ], fov: 38 },
};
export const ascensionLabels = [
  ['Russian Candle', [russianX, russianY + 66, russianZ], 'russian', ['russian', 'ascension', 'landscape'], 'russian-ascension'],
  ['Augusta Victoria', [augustaX, augustaY + 64, augustaZ], 'augusta', ['augusta', 'ascension', 'landscape'], 'augusta-victoria'],
];
