import { x, y, z } from '../models/mount-scopus.js';
export { createScopus } from '../models/mount-scopus.js';

export const scopusSite = [x, z, 84];

export const scopusViews = {
  scopus: { title: 'Mount Scopus', position: [947, y + 71, -1439],
    focus: [x, y + 5, z], fov: 37 },
};
export const scopusLabels = [
  ['Gray Hill estate', [x - 17, y + 13, z - 24], 'cornerstones', ['scopus'], 'hebrew-university'],
  ['Hebrew University opening ceremony', [x + 26, y + 9, z + 2], 'university', ['scopus'], 'hebrew-university'],
];
