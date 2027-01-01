import { terrainHeight } from '../core/background.js';
import { x, z, ground } from '../models/mount-of-olives-cemetery.js';
export { createCemetery } from '../models/mount-of-olives-cemetery.js';

export const cemeterySite = [x, z, 78];
export const cemeteryViews = {
  tombs: { title: 'Burial caves', position: [342, ground + 35, 191], focus: [470, ground - 8, 152], fov: 43 },
  cemetery: { title: 'Jewish cemetery', position: [285, ground + 71, 230], focus: [x, ground, z], fov: 40 },
};
export const cemeteryLabels = [
  ['Rock-cut burial caves', [466, terrainHeight(466, 145) + 4, 145], 'burials', ['tombs'], 'olives-cemetery'],
  ['Mount of Olives Jewish cemetery', [506, ground + 10, 144], 'cemetery', ['cemetery'], 'olives-cemetery'],
];
