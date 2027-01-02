import * as THREE from 'three';
import { createModelBuilder } from '../src/core/modeling.js';
import { bench } from '../src/models/ground.js';

export function dormitionScene() {
  const scene = new THREE.Scene();
  scene.name = 'representative';
  scene.userData = { landmark: 'dormition', reconstruction: true };
  const { use, box, cylinder, part, material, flushParts, limestone, ashlar } = createModelBuilder();
  const gray = material(0x656d72);
  const bronze = material(0xb58239, 0.53, 0.45);
  const conicalRoof = new THREE.ConeGeometry(1, 1, 16);
  function cross(x,y,z,size) {
    box(bronze, x, y + size / 2, z, 0.11, size, 0.12);
    box(bronze, x, y + size * 0.66, z, size * 0.63, 0.11, 0.14);
  }
  use(scene);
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
  return scene;
}

export function waterTowerScene() {
  const scene = new THREE.Scene();
  scene.name = 'representative';
  scene.userData = { landmark: 'scopus-water-tower', reconstruction: true };
  const { use, box, cylinder, material, flushParts, limestone, ashlar, brightStone } = createModelBuilder();
  const gray = material(0x656d72);
  use(scene);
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
  return scene;
}

export function originalHurvaScene() {
  const scene = new THREE.Scene();
  scene.name = 'original';
  scene.userData = { landmark: 'hurva', reconstruction: true };
  const { use, box, cylinder, part, flushParts, limestone, ashlar, marble, recess, brightStone } = createModelBuilder();
  const vault = new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const arch = new THREE.Shape();
  arch.moveTo(-0.5, 0);
  arch.lineTo(0.5, 0);
  arch.lineTo(0.5, 0.54);
  arch.absarc(0, 0.54, 0.5, 0, Math.PI);
  arch.closePath();
  const window = new THREE.ShapeGeometry(arch, 12);
  use(scene);
  const hurvaPad = bench(-431, 265, 27.7, 22.6);
  const hurvaY = hurvaPad.top;
  box(ashlar, -431, hurvaPad.center, 265, 27.7, hurvaPad.height, 22.6);
  box(brightStone, -431, hurvaY + 8.6, 265, 27.7, 17.2, 22.6);
  cylinder(limestone, -431, hurvaY + 20.6, 265, 17.2, 6.7);
  part(vault, marble, -431, hurvaY + 23.6, 265, 9.15, 6.72, 9.15);
  for (let i = -1; i <= 1; i++) part(window, recess, -431 + i * 6.6, hurvaY + 5.6, 276.38, 3.15, 6.6, 1);

  flushParts();
  return scene;
}
