import * as THREE from 'three';
import { createModelBuilder } from '../src/core/modeling.js';
import { bench } from '../src/models/ground.js';

// A projecting archivolt with a clear centre. Local +Z faces the plaza.
function archivolt(radius, thickness, depth, coarse = false) {
  const outline = new THREE.Shape();
  outline.absarc(0, 0, radius + thickness, 0, Math.PI, false);
  outline.absarc(0, 0, radius, Math.PI, 0, true);
  return new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: coarse?8:24 });
}

export function rebuiltHurvaScene({coarse=false}={}) {
  const b = createModelBuilder();
  const { use, box, cylinder, part, material, flushParts } = b;
  const hall = new THREE.Scene();
  hall.name = 'representative';
  hall.userData = { landmark: 'hurva', reconstruction: true };
  const pad = bench(-431, 265, 36, 24);
  // OSM way 45081545 includes the lower western wing. Centre the dome
  // over the square prayer hall at the eastern end, not over the whole lot.
  use(hall);
  const stone = material(0xfff6df);
  stone.userData.masonry = [5, 4];
  const trim = material(0xfff9ea);
  const tower = material(0xfffaec);
  tower.userData.masonry = [1, 4.5];
  const ledge = material(0xd4bf9f);
  const iron = material(0x283137, 0.59, 0.32);
  const glass = material(0x233c50, 0.29);
  const oak = material(0x634632);
  const ruby = material(0x983a36);
  const blue = material(0x334e88);
  const disc = new THREE.CircleGeometry(1, coarse?8:24);
  const opening = new THREE.Shape();
  opening.moveTo(-1, 0);
  opening.lineTo(1, 0);
  opening.absarc(0, 0, 1, 0, Math.PI, false);
  const fan = new THREE.ShapeGeometry(opening,coarse?8:12);
  const hood = archivolt(1, 0.14, 0.12,coarse);
  const bay = archivolt(7.05, 0.64, 0.82,coarse);
  const bead = archivolt(7.68, 0.15, 0.91,coarse);

  // Transform the window details into the same instancing batches on all sides.
  function windowAt(x, y, z, a, r, h, door = false) {
    const dx = Math.cos(a),
      dz = -Math.sin(a);
    function detail(shape, surface, u, v, w, sx, sy, sz) {
      part(shape, surface, x + u * dx - w * dz, y + v, z + u * dz + w * dx, sx, sy, sz, a);
    }
    const fill = door ? oak : glass;
    detail(b.unitBox, fill, 0, h / 2, 0.03, 2 * r, h, 0.08);
    detail(fan, fill, 0, h, 0.075, r, r, 1);
    detail(hood, trim, 0, h, 0.08, r, r, 1);
    if(coarse)return;
    for (const side of [-1, 1]) {
      detail(b.unitBox, trim, side * 1.07 * r, h / 2, 0.11, 0.14 * r, h, 0.18);
      detail(b.unitBox, iron, side * r * 0.38, h / 2, 0.09, 0.042, h, 0.045);
    }
    detail(b.unitBox, ledge, 0, 0, 0.13, 2.45 * r, 0.13, 0.31);
    detail(b.unitBox, iron, 0, h, 0.09, 2 * r, 0.065, 0.06);
    if (door) detail(b.unitBox, iron, 0, h / 2, 0.1, 0.065, h, 0.06);
    else {
      detail(b.unitBox, iron, 0, h * 0.55, 0.09, 2 * r, 0.035, 0.04);
      for (const i of [-1, 0, 1])
        detail(
          disc,
          i === 0 ? ruby : blue,
          i * r * 0.53,
          h + r * (i === 0 ? 0.61 : 0.29),
          0.103,
          r * 0.19,
          r * 0.19,
          1,
        );
    }
  }

  const base = pad.bottom - pad.top;
  box(b.ashlar, -6, base / 2, 0, 34, -base, 21.8);
  box(stone, 0, 6.3, 0, 21.8, 12.6, 21.8);
  box(stone, -16.85, 4.14, 0, 11.9, 8.28, 21.6);
  box(trim, -16.85, 8.35, 0, 12.1, 0.21, 21.9);
  for (let i = 0; i < 3; i++) windowAt(-22.82, 2.3, i * 5.5 - 5.5, -Math.PI / 2, 0.85, 2.6);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      windowAt(-13.1 - i * 3.75, 3.4, side * 10.82, side === 1 ? 0 : Math.PI, 0.63, 2);

    for (const z of [-9.14, 9.14]) {
      box(tower, side * 9.14, 7.15, z, 3.88, 14.3, 3.88);
      box(ledge, side * 9.14, 10.22, z, 4.08, 0.22, 4.08);
      box(trim, side * 9.14, 14.35, z, 4.09, 0.24, 4.09);
    }
  }
  // Pale stone infill around the arch, set behind its raised mouldings.
  const infill = new THREE.Shape();
  infill.moveTo(-7.2, 0);
  infill.absarc(0, 0, 7.2, Math.PI, 0, true);
  infill.lineTo(7.2, 7.2);
  infill.lineTo(-7.2, 7.2);
  infill.closePath();
  const spandrel = new THREE.ExtrudeGeometry(infill, { depth: 0.08, bevelEnabled: false, curveSegments: coarse?8:24 });
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 2;

    const s = Math.sin(a),
      c = Math.cos(a);
    part(spandrel, trim, s * 10.89, 5.43, c * 10.89, 1, 1, 1, a);
    for (const [shape, finish] of [
      [bay, trim],
      [bead, ledge],
    ])
      part(shape, finish, s * 10.3, 5.43, c * 10.3, 1, 1, 1, a);
    for (const u of [-9.14, 9.14]) {
      windowAt(c * u + s * 11.1, 11.4, -s * u + c * 11.1, a, 0.39, 1.23);
      if (i === 1) windowAt(c * u + s * 11.1, 0.12, -s * u + c * 11.1, a, 0.67, 2.23, true);
    }
    for (const u of [-4.35, 0, 4.35]) {
      const x = c * u + s * 10.92,
        z = -s * u + c * 10.92;
      windowAt(x, 0.58, z, a, 0.88, 1.5);
      windowAt(x, 4.95, z, a, 0.94, u === 0 ? 2.85 : 2.35);
    }
    box(trim, s * 10.95, 3.86, c * 10.95, 14.4, 0.18, 0.38, a);
    // Trefoil of round stained-glass lights under the large arch.
    for (const [u, v] of [
      [0, 10.96],
      [-0.47, 10.15],
      [0.47, 10.15],
    ]) {
      const x = c * u + s * 10.96,
        z = -s * u + c * 10.96;
      part(disc, trim, x, v, z, 0.52, 0.52, 1, a);
      part(disc, glass, x + s * 0.02, v, z + c * 0.02, 0.43, 0.43, 1, a);
      for (let j = 0; !coarse&&j < 6; j++) {
        const t = (j * Math.PI) / 3;
        part(
          disc,
          blue,
          x + c * 0.27 * Math.cos(t) + s * 0.04,
          v + 0.27 * Math.sin(t),
          z - s * 0.27 * Math.cos(t) + c * 0.04,
          0.106,
          0.106,
          1,
          a,
        );
      }
      part(disc, ruby, x + s * 0.05, v, z + c * 0.05, 0.15, 0.15, 1, a);
    }
  }

  // The east terrace meets the higher north lane directly. Steps descend
  // into the square at its low south end.
  const retaining = material(0xc9b396);
  retaining.userData.masonry = [4, 1.25];
  box(retaining, 12.03, -2.2, 0, 2.4, 4.4, 21.96);
  box(trim, 12.1, 0.035, 0, 2.45, 0.15, 22);
  for (let i = 0; i <= 52; i+=coarse?6:1) {
    const z = -10.9 + i * 0.35;
    box(iron, 13.18, 0.59, z, 0.045, 0.96, 0.045);
  }
  for (const y of [0.24, 1.06]) box(iron, 13.18, y, -1.8, 0.065, 0.065, 18.3);
  const count = 22,
    run = 0.36,
    rise = 0.18;
  const handrail = new THREE.BoxGeometry(count * Math.hypot(run, rise), 0.068, 0.068);
  handrail.rotateZ(-Math.atan2(rise, run));
  for (const z of [7.43, 10.73])
    part(handrail, iron, 13.3 + (count * run) / 2, 1.07 - ((count + 1) * rise) / 2, z, 1, 1, 1);
  for (let i = 0; i < count; i++) {
    const x = 13.3 + run * (i + 0.5),
      y = 0.1 - rise * (i + 1);
    box(ledge, x, y - 1.06, 9.08, run + 0.006, 2.12, 3.36);
    box(trim, x, y - 0.04, 9.08, run + 0.018, 0.08, 3.4);
    for (const z of [7.43, 10.73]) {
      box(iron, x, y + 0.49, z, 0.052, 0.98, 0.052);
    }
  }
  const round = new THREE.CylinderGeometry(1, 1, 1, coarse?32:72);
  const ring = (surface, y, r, h) => part(round, surface, 0, y, 0, r, h, r);
  ring(trim, 14.55, 8.75, 4.3);
  ring(ledge, 13.13, 9.76, 0.32);
  ring(trim, 13.31, 9.78, 0.08);
  ring(ledge, 16.49, 8.84, 0.11);
  ring(trim, 16.68, 8.91, 0.26);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const rib = a + Math.PI / 12;
    box(trim, 8.75 * Math.sin(rib), 14.96, 8.75 * Math.cos(rib), 0.29, 3.3, 0.24, rib);
    windowAt(8.77 * Math.sin(a), 13.35, 8.77 * Math.cos(a), a, 0.56, 2.04);
  }
  const rail = new THREE.TorusGeometry(9.6, 0.036, coarse?4:6, coarse?32:144);
  rail.rotateX(Math.PI / 2);
  for (const y of [13.46, 14.26]) part(rail, iron, 0, y, 0, 1, 1, 1);
  const loop = new THREE.TorusGeometry(0.155, 0.015, 5, 12);
  for (let i = 0; i < 144; i+=coarse?6:1) {
    const a = (i * Math.PI) / 72,
      mid = a + Math.PI / 144;
    cylinder(iron, 9.6 * Math.sin(a), 13.82, 9.6 * Math.cos(a), 0.035, 1);
    if(!coarse)part(loop, iron, 9.6 * Math.sin(mid), 13.87, 9.6 * Math.cos(mid), 1, 1.85, 1, mid);
    if (i % 6 === 0) box(ledge, 9.12 * Math.sin(a), 12.84, 9.12 * Math.cos(a), 0.16, 0.51, 1.03, a);
  }
  const dome = new THREE.SphereGeometry(1, coarse?32:72, coarse?16:32, 0, Math.PI * 2, 0, Math.PI / 2);
  part(dome, material(0xfaf8ed), 0, 16.76, 0, 8.78, 7.32, 8.78);
  flushParts();
  return hall;
}
