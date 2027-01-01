import { qibliSite, rockShrineSite } from '../models/site-plan.js';

export { createDome } from '../models/umayyad-mount.js';

export const domeStage = {
  date: '691–715 CE', title: 'Umayyad Jerusalem',
  summary: 'The Dome of the Rock and Al-Aqsa Mosque on the Temple Mount',
  defaultView: 'shrine',
  views: ['mount', 'shrine', 'mosque', 'crew', 'landscape'],
};
export const domeViews = {
  shrine:    { title: 'The shrine', position: [54, 52, 63], focus: [-54, 17, -30], fov: 39 },
  mosque:    { title: 'Al-Aqsa Mosque', position: [73, 70, 88], focus: [qibliSite.x, 9, qibliSite.z - 4], fov: 39 },
  crew:      { title: 'Work crews', position: [23, 22, 45], focus: [-34, 10, -10], fov: 44 },
};
export const domeLabels = [
  ['Dome of the Rock', [rockShrineSite.x, 40, rockShrineSite.z], 'dome', ['mount', 'shrine'], 'dome-of-the-rock'],
  ['Al-Aqsa Mosque', [qibliSite.x, 25, qibliSite.z], 'dome', ['mount', 'mosque'], 'al-aqsa'],
  ['Umayyad work crews', [-22, 9, 1], 'dome', ['shrine', 'crew']],
];
