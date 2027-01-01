import { createLandmark } from './landmark.js';
import { bench } from './ground.js';
import * as THREE from 'three';
import { churchSites, terrainHeight } from '../core/background.js';

const { mary, nations } = churchSites;
export const churchPad = site => bench(site.x, site.z, site.length + 2.3, site.width + 2.5);
const maryGround = churchPad(mary).top;
const nationsGround = churchPad(nations).top;
export { mary, nations, maryGround, nationsGround };

export function createGethsemane(builder, detail, loader) {
  const { use, box, cylinder, part, column, flushParts, material, limestone, marble, ashlar } = builder;
  const cream = material(0xe4ccb2);
  const trim = material(0xf0e3d0);
  const rust = material(0x9a6651);
  const gray = material(0x647374);
  const violet = material(0x444651);
  const mosaic = material(0x978458);
  const arch = new THREE.Shape();
  arch.moveTo(-0.5, 0);
  arch.lineTo(0.5, 0);
  arch.lineTo(0.5, 0.5);
  arch.absarc(0, 0.5, 0.5, 0, Math.PI);
  arch.closePath();
  const inset = new THREE.ShapeGeometry(arch, 9).rotateY(Math.PI);
  const triangle = new THREE.Shape();
  triangle.moveTo(-0.5, 0);
  triangle.lineTo(0.5, 0);
  triangle.lineTo(0, 1);
  triangle.closePath();
  const gable = new THREE.ExtrudeGeometry(triangle, { depth: 1, bevelEnabled: false });

  function churchLevels(site, y, build) {
    const group = new THREE.Group();
    const levels = [220, Infinity].map((distance, level) => {
      const model = new THREE.Group();
      model.position.set(site.x, y, site.z);
      model.rotation.y = Math.PI / 2;
      use(model);
      const lower = terrainHeight(site.x - site.length / 2 - 9, site.z);
      const rise = Math.max(2.8, y - lower + 0.55, churchPad(site).height + 0.16);
      box(ashlar, 0, -rise / 2 + 0.16, 0, site.width + 2.5, rise, site.length + 2.3);
      for (let i = 1; i <= 6; i++) {
        const height = rise * (1 - i / 7);
        box(limestone, 0, 0.16 - rise + height / 2, -site.length / 2 - i * 1.6,
          Math.min(13, site.width * 0.62), height, 1.65);
      }
      build(level === 0);
      flushParts();
      return [distance, model];
    });
    detail.add(group, [site.x, y + 8, site.z], levels);
    return group;
  }

  const { group: magdalene, prepare: prepareMagdalene } = createLandmark(
    'mary-magdalene', 'Church of St. Mary Magdalene', [mary.x, maryGround, mary.z], detail, 220, 8, loader, Math.PI / 2,
  );

  const basilica = churchLevels(nations, nationsGround, detailed => {
    box(limestone, 0, 5.9, 2.9, 28, 11.8, 44);
    box(cream, 0, 12, 2.9, 28.75, 0.66, 44.55);
    box(trim, 0, 1.1, -21.1, 28.8, 2.2, 8.2);
    box(cream, 0, 9.15, -22.2, 29, 1.72, 5.4);
    part(gable, marble, 0, 9.7, -25.15, 29.2, 7.05, 1.6);
    part(gable, mosaic, 0, 10.33, -25.3, 23.4, 5.5, 0.17);
    const cupola = new THREE.SphereGeometry(1, detailed ? 18 : 8, detailed ? 9 : 4, 0, Math.PI * 2, 0, Math.PI / 2);
    for (const dx of [-9.4, 0, 9.4]) {
      for (const dz of [-13.12, -2.95, 7.22, 17.39]) {
        cylinder(cream, dx, 12.44, dz, 8.54, 0.89);
        part(cupola, gray, dx, 12.81, dz, 4.28, 2.1, 4.26);
      }
    }
    for (const dx of [-12, -6, 6, 12]) column(dx, 2.2, -24.4, 6.35, 1.25);
    if (detailed) {
      for (const dx of [-9, 0, 9]) part(inset, violet, dx, 2.35, -19.16, 3.68, 4.48, 1);
      for (const side of [-1, 1]) {
        for (const dz of [-10, -2, 6, 14, 21]) {
          part(inset, violet, side * 14.04, 6.49, dz, 1.5, 2.78, 1, -side * Math.PI / 2);
        }
      }
      box(rust, 0, 17.31, -24.16, 0.25, 1.45, 0.23);
      box(rust, 0, 17.53, -24.16, 1.04, 0.16, 0.23);
    }
  });
  basilica.name = 'Church of All Nations';
  return { magdalene, basilica, prepareMagdalene };
}
