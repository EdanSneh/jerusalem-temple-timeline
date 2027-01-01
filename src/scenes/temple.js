import { siteAxis as axis } from '../core/background.js';
export { createTemple } from '../models/herodian-temple.js';

export const templeStage = {
  date: 'c. 18 BCE', title: 'The Second Temple',
  summary: 'The Second Temple after Herod’s rebuilding of the sanctuary',
  defaultView: 'mount',
  views: ['mount', 'east', 'sanctuary', 'stoa', 'landscape'],
};
export const templeViews = {
  east:      { title: 'Eastern courts', position: [216, 109, 59], focus: [20, 12, -34], fov: 40 },
  sanctuary: { title: 'Sanctuary', position: [62, 52, 16], focus: [-53, 32, -33], fov: 40 },
  stoa:      { title: 'Royal Stoa', position: [118, 95, 26], focus: [-3, 10, 204], fov: 52 },
};
export const templeLabels = [
  ['Sanctuary', [-48, 60, axis], 'temple', ['mount', 'east', 'sanctuary'], 'second-temple'],
  ['Court of the Women', [58, 10, axis], 'temple', ['mount', 'east'], 'second-temple'],
  ['Nicanor Gate', [10, 24.5, axis], 'temple', ['east'], 'second-temple'],
  ['Altar court', [-19, 14.5, axis + 4], 'temple', ['sanctuary'], 'second-temple'],
  ['Royal Stoa', [-8, 27, 215], 'temple', ['mount', 'stoa'], 'royal-stoa'],
  ['Antonia Fortress', [-125, 43, -209], 'temple', ['mount'], 'antonia'],
];
