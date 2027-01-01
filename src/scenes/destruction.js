import { siteAxis as axis } from '../core/background.js';
export { createDestruction } from '../models/temple-ruins.js';

export const destructionStage = {
  date: '70 CE', title: 'Destruction of the Temple',
  summary: 'Roman forces advance on the walls and sanctuary',
  defaultView: 'ruins',
  views: ['mount', 'ruins', 'roman', 'landscape'],
};
export const destructionViews = {
  ruins:     { title: 'Ruins', position: [122, 77, 75], focus: [-36, 8, -30], fov: 45 },
  roman:     { title: 'Roman troops', position: [19, 42, 32], focus: [-29, 12, -32], fov: 44 },
};
export const destructionLabels = [
  ['Ruins of the sanctuary', [-65, 13, axis], 'destruction', ['mount', 'ruins'], 'second-temple'],
  ['Roman troops', [-22, 12, -16], 'destruction', ['ruins', 'roman']],
];
