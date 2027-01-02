import * as THREE from 'three';
import { createWesternWall, createPrayerCourts } from '../models/western-wall.js';
import { hurvaView } from '../models/hurva.js';
import { approach, gates } from '../models/old-city-sites.js';
import { jerichoCircle, modernTerrainHeight } from '../core/background.js';
import { cityHeight } from '../models/site-plan.js';
import { registerWesternWallDetails } from '../models/western-wall-detail-lod.js';
import { buildModernWesternWall } from '../models/western-wall-2026.js';

const scopusY = cityHeight(980, -1563);
const { x: jerichoX, z: jerichoZ } = jerichoCircle;
const jerichoY = modernTerrainHeight(jerichoX, jerichoZ);
const [gateX,gateZ,gateHeading] = gates['jaffa-gate'];
function gatePoint(u,v,y) {
  const x=gateX+u*Math.cos(gateHeading)+v*Math.sin(gateHeading);
  const z=gateZ-u*Math.sin(gateHeading)+v*Math.cos(gateHeading);
  return [x,cityHeight(x,z)+y,z];
}
export const modernViews = {
  jaffaSigns: {title:'Jaffa Gate historic signs', position:gatePoint(-10.2,-8.75,2.65), focus:gatePoint(-6,-9.5,2.65),fov:48,minDistance:2},
  hurvaPlaza: hurvaView,
  damascus: { title: 'Damascus Gate', ...approach('damascus-gate') },
  sepulchre: { title: 'Holy Sepulchre', ...approach('holy-sepulchre') },
  eliaCircle: { title: 'Elia Kahvedjian Square', position: [-579, 22, -493], focus: [-611, 0.6, -464], fov: 50 },
  jerichoCircle: { title: 'Jericho Road circle',
    position: [jerichoX - 20, jerichoY + 27, jerichoZ - 46], focus: [jerichoX, jerichoY, jerichoZ], fov: 48 },
  chainMarket: { title: 'Chain Street', ...approach('chain-street') },
  galiciaStairs: { title: 'Galicia roof stairs', position: [-473.9,cityHeight(-473.9,124)+1.8,124], focus: [-468.6,cityHeight(-468.6,114.7)+5,114.7], fov: 65, minDistance: 2 },
  jaffaMarket: { title: 'Jaffa Gate market', position: [-674, cityHeight(-674,111.8)+1.8, 111.8], focus: [-642,cityHeight(-642,112.6)+1.8,112.6], fov: 65 },
  saintJamesGate: { title: 'Saint James gate', position: [-682.2,26.3,344.0], focus: [-677.9,26.0,344.2], fov: 67, minDistance: 2 },
  misgav: { title: 'Misgav Ladakh', position: [-295.1, 11.53, 211.9], focus: [-268, 3.5, 204.6], fov: 62 },
  aerial2026: { title: 'Old City aerial', position: [-292, 757, 1320], focus: [-281, -9, -105], fov: 47 },
  wilsonHall: { title: 'Wilson’s Arch prayer hall',position:[-158.5,-18,91.7],focus:[-157,-18,78],fov:72,minDistance:2 },
  wall2026: { title: 'Western Wall', position: [-221, 22, 174], focus: [-169, -10, 119], fov: 56 },
  sanctuary2026: { title: 'Temple Mount', position: [526, 350, 522], focus: [-4, 1, -15], fov: 37 },
  rock2026: { title: 'Dome of the Rock', position: [45, 47, 51], focus: [-56, 16, -33], fov: 39 },
  scopus2026: { title: 'Mount Scopus', position: [642, scopusY + 169, -1422],
    focus: [980, scopusY + 9, -1563], fov: 42 },
};

export const modernLabels = [
  ['Western Wall', [-146, 5.4, 110], 'modern', ['wall2026', 'wall'], 'western-wall'],
  ['Mughrabi Bridge', [-169, -7, 148], 'modern', ['wall2026', 'wall'], 'mughrabi-bridge'],
  ['Dome of the Rock', [-56, 42, -33], 'modern', ['aerial2026', 'sanctuary2026', 'mount'], 'dome-of-the-rock'],
  ['Al-Aqsa Mosque', [-28, 24, 177], 'modern', ['aerial2026', 'sanctuary2026'], 'al-aqsa'],
  ['Tower of David', [-808, 49, 193], 'modern', ['aerial2026'], 'tower-of-david'],
  ['Hurva Synagogue', [-431, cityHeight(-431, 265) + 34, 265], 'hurva', ['aerial2026', 'quarters'], 'hurva'],
  ['Church of the Holy Sepulchre', [-595, 72, -79], 'modern', ['aerial2026'], 'holy-sepulchre'],
  ['Mount of Olives Jewish cemetery', [506, cityHeight(506, 144) + 10, 144], 'modern', ['aerial2026', 'cemetery'], 'olives-cemetery'],
  ['Mount Scopus campus', [980, scopusY + 38, -1563], 'modern', ['scopus2026'], 'hebrew-university'],
];

export async function createModernJerusalem(builder, loader, detail) {
  const group = new THREE.Group();
  group.name = 'Jerusalem in 2026';
  const wall = await createWesternWall(loader, true);
  wall.wall.userData.landmark = wall.notes.userData.landmark = 'western-wall';
  if(detail)registerWesternWallDetails(wall.wall,detail);
  group.add(wall.wall, wall.notes, await createPrayerCourts(loader, true));
  buildModernWesternWall(builder, group, wall);
  return group;
}
