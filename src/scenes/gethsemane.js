import { mary, nations, maryGround, nationsGround } from '../models/gethsemane-churches.js';
export { createGethsemane } from '../models/gethsemane-churches.js';

export const churchClearings = [[mary.x, mary.z, 26], [nations.x, nations.z, 25]];
export const gethsemaneViews = {
  magdalene: { title: 'Mary Magdalene', position: [344, maryGround + 40, -63],
    focus: [mary.x, maryGround + 12, mary.z], fov: 34 },
  nations: { title: 'Church of All Nations', position: [246, nationsGround + 32, -125],
    focus: [nations.x, nationsGround + 10, nations.z], fov: 40 },
  gethsemane: { title: 'Gethsemane', position: [219, 102, -39],
    focus: [410, (maryGround + nationsGround) / 2 + 18, -149], fov: 47 },
};
export const gethsemaneLabels = [
  ['St. Mary Magdalene', [mary.x, maryGround + 29, mary.z], 'magdalene', ['magdalene', 'gethsemane', 'landscape'], 'mary-magdalene'],
  ['Church of All Nations', [nations.x, nationsGround + 21, nations.z], 'nations', ['nations', 'gethsemane', 'landscape'], 'all-nations'],
];
