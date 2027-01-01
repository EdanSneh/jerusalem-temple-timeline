import { rebuiltHurva } from './hurva.js';
import { bench } from './ground.js';
import * as THREE from 'three';
import { ashlarTexture } from '../textures/stone-textures.js';
import { cityHeight } from './site-plan.js';

export function createCityLandmarks(builder) {
  const { use, box, boxBetween, cylinder, slab, solid, part, material, flushParts,
    limestone, ashlar, marble, recess, brightStone } = builder;
  const landmarks = new THREE.Group();
  landmarks.name = 'Standing Old City landmarks';
  const hurva = new THREE.Group();
  hurva.name = 'Hurva Synagogue';
  const dormition = new THREE.Group();
  dormition.name = 'Dormition Abbey';
  const scopus = new THREE.Group();
  scopus.name = 'Mount Scopus water tower';
  use(landmarks);
  const ancientStone = material(0xc9b48d);
  ancientStone.map = ashlarTexture();
  const gray = material(0x656d72);
  const bronze = material(0xb58239, 0.53, 0.45);
  const vault = new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const conicalRoof = new THREE.ConeGeometry(1, 1, 16);
  const arch = new THREE.Shape();
  arch.moveTo(-0.5, 0);
  arch.lineTo(0.5, 0);
  arch.lineTo(0.5, 0.54);
  arch.absarc(0, 0.54, 0.5, 0, Math.PI);
  arch.closePath();
  const window = new THREE.ShapeGeometry(arch, 12);
  function greyDome(x, y, z, diameter, rise) {
    cylinder(limestone, x, y + 1.45, z, diameter, 2.9);
    part(vault, gray, x, y + 2.9, z, diameter / 2 + 0.26, rise, diameter / 2 + 0.26);
  }
  function cross(x,y,z,size) {
    box(bronze, x, y + size / 2, z, 0.11, size, 0.12);
    box(bronze, x, y + size * 0.66, z, size * 0.63, 0.11, 0.14);
  }
  const sepulchreY = cityHeight(-560, -64);
  box(limestone, -551, sepulchreY + 6.3, -58, 73.8, 12.6, 39);
  box(limestone, -582, sepulchreY + 9.8, -62, 30.6, 19.6, 29.4);
  greyDome(-581, sepulchreY + 19.3, -65, 28.8, 12.5);
  greyDome(-545, sepulchreY + 13.0, -72, 17.1, 8.45);
  box(ancientStone, -542, sepulchreY + 10, -34, 13.5, 20, 12.4);
  cross(-581, sepulchreY + 34.9, -65, 2.1);
  cross(-545, sepulchreY + 24.4, -72, 1.5);
  flushParts();
  const original = new THREE.Group();
  const rebuilt = rebuiltHurva(builder);
  hurva.add(original, rebuilt);
  function setHurvaYear(year) {
    original.visible = year < 2010;
    rebuilt.visible = !original.visible;
  }
  setHurvaYear(2010);
  use(original);
  const hurvaPad = bench(-431, 265, 27.7, 22.6);
  const hurvaY = hurvaPad.top;
  box(ashlar, -431, hurvaPad.center, 265, 27.7, hurvaPad.height, 22.6);
  box(brightStone, -431, hurvaY + 8.6, 265, 27.7, 17.2, 22.6);
  cylinder(limestone, -431, hurvaY + 20.6, 265, 17.2, 6.7);
  part(vault, marble, -431, hurvaY + 23.6, 265, 9.15, 6.72, 9.15);
  for (let i = -1; i <= 1; i++) part(window, recess, -431 + i * 6.6, hurvaY + 5.6, 276.38, 3.15, 6.6, 1);

  flushParts();
  use(landmarks);

  // Visible non-residential structures reinforce the perimeter silhouette.
  function minaret(x, z, base, height) {
    box(limestone, x, base + height * 0.3, z, 3.02, height * 0.60, 3.02);
    cylinder(limestone, x, base + height * 0.73, z, 2.64, height * 0.29);
    cylinder(marble, x, base + height * 0.6, z, 3.87, 0.6);
    cylinder(gray, x, base + height * 0.885, z, 3.37, 0.41);
    part(conicalRoof, gray, x, base + height * 0.949, z, 1.17, height * 0.115, 1.17);
  }
  const citadelY = cityHeight(-796, 178);
  slab([[-826,137],[-778,142],[-759,165],[-758,218],[-794,233],[-826,212]], citadelY + 2.4, 5.2, ashlar);
  for (const [x1,z1,x2,z2] of [[-826,137,-778,142],[-778,142,-759,165],[-759,165,-758,218],
    [-758,218,-794,233],[-794,233,-826,212],[-826,212,-826,137]]) {
    boxBetween(ancientStone, [x1,z1], [x2,z2], citadelY + 6.45, 12.9, 2.25);
  }
  box(ancientStone, -780, citadelY + 11.25, 146.4, 16, 22.5, 13.2);
  box(ancientStone, -816, citadelY + 6.0, 213.4, 15, 12, 13.8);
  minaret(-807.8, 212.6, citadelY + 8.4, 20.8);
  flushParts();
  use(dormition);
  const dormitionPad = bench(-602.5, 623, 61, 41);
  const dormitionY = dormitionPad.top;
  box(ashlar, -602.5, dormitionPad.center, 623, 61, dormitionPad.height, 41);
  cylinder(limestone, -606, dormitionY + 11.3, 628, 30.0, 22.6);
  part(conicalRoof, gray, -606, dormitionY + 27.4, 628, 15.75, 10.1, 15.75);
  cross(-606, dormitionY + 31.75, 628, 1.84);
  cylinder(limestone, -628, dormitionY + 12.5, 618, 9.05, 25);
  part(conicalRoof, gray, -628, dormitionY + 28.2, 618, 4.91, 6.35, 4.91);
  box(limestone, -587, dormitionY + 4.65, 624, 28.8, 9.2, 32.7);
  box(gray, -587, dormitionY + 9.47, 624, 29.2, 0.66, 33.0);

  flushParts();
  use(landmarks);

  function gate(x, z, angle, width, height) {
    const y = cityHeight(x, z);
    const gateFace = new THREE.Shape();
    gateFace.moveTo(-0.5, 0);
    gateFace.lineTo(-0.19, 0);
    gateFace.lineTo(-0.19, 0.31);
    gateFace.absarc(0, 0.31, 0.19, Math.PI, 0, true);
    gateFace.lineTo(0.19, 0);
    gateFace.lineTo(0.5, 0);
    gateFace.lineTo(0.5, 0.87);
    gateFace.lineTo(-0.5, 0.87);
    gateFace.closePath();
    const geo = new THREE.ExtrudeGeometry(gateFace, { depth: 1, bevelEnabled: false, curveSegments: 16 });
    geo.scale(width, height, 5.1);
    solid(geo, ancientStone, x, y - 0.2, z, angle);
    for (let i = 0; i < 7; i++) {
      const dx = (i - 3) * (width - 1.0) / 7;
      box(limestone, x + Math.cos(angle) * dx, y + height * 0.9, z - Math.sin(angle) * dx,
        width / 17, height * 0.12, 1.36, angle);
    }
  }
  gate(-525, -439, -0.19, 25, 17);
  gate(97, -347, Math.PI / 2, 15.4, 11.2);
  gate(-164, 321, 0.15, 13.8, 10.1);
  gate(-792, 122, Math.PI * 0.45, 14.4, 13.9);
  const annY = cityHeight(50, -406);
  box(limestone, 50, annY + 7, -406, 23.5, 14, 32.2, -0.19);
  box(gray, 50, annY + 14.25, -406, 24.2, 0.79, 32.8, -0.19);
  part(vault, marble, 48, annY + 14.6, -415, 5.2, 4.58, 5.2);
  flushParts();
  use(scopus);
  const campusX = 980;
  const campusZ = -1563;
  const towerPad = bench(campusX, campusZ, 5.9, 5.9);
  const campusY = towerPad.top;
  cylinder(ashlar, campusX, towerPad.center, campusZ, 5.9, towerPad.height);
  cylinder(ashlar, campusX, campusY + 13.8, campusZ, 5.9, 27.6);
  cylinder(limestone, campusX, campusY + 29.5, campusZ, 9.75, 4.55);
  cylinder(gray, campusX, campusY + 32.05, campusZ, 10.1, 0.76);
  box(brightStone, campusX, campusY + 33.1, campusZ, 0.2, 1.5, 0.2);

  flushParts();
  return { landmarks, hurva, setHurvaYear, dormition, scopus };
}
