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
