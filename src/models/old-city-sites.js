import * as THREE from 'three';
import { courts, retainingWalls } from '../data/old-city-courts.js';
import { cityHeight, pointsFrom } from './site-plan.js';
import { masonryTexture, pavingTexture } from '../core/stone-textures.js';

// OSM entrance thresholds (east, south), exterior bearing from +Z, frontage,
// passage depth, parapet and opening width in metres. Dimensions are approximate.
export const gates = {
  'damascus-gate': [-524.7, -437.2, -2.42, 41, 9, 12, 4.6],
  'jaffa-gate': [-790.3, 121, -2.38, 12, 10, 11, 4.4],
  'new-gate': [-918.5, -175.8, -2.56, 15, 3, 8, 5.4],
  'herods-gate': [-210.4, -586.6, -2.87, 11, 10, 10, 3.5],
  'lions-gate': [102.8, -347, 1.75, 14, 10, 11, 4],
  'dung-gate': [-162.7, 320.9, 0.157, 19, 3, 8, 6],
  'zion-gate': [-592, 539.3, -0.36, 16, 12, 10, 4],
};

export function approach(id) {
  if (id === 'al-kas') return { position: [-42, 5, 98], focus: [-31, -3, 73], fov: 49 };
  if (id === 'holy-sepulchre') {
    const y = cityHeight(-575, -60);
    return { position: [-576, y + 3, -37], focus: [-576, y + 6.8, -63], fov: 66 };
  }
  if (!Object.hasOwn(gates, id)) return;
  const [x, z, a, w] = gates[id];
  const d = Math.max(w, 25);
  const y = cityHeight(x, z);
  return { position: [x + d * Math.sin(a), y + 4, z + d * Math.cos(a)], focus: [x, y + 3.2, z], fov: 49 };
}

// Leave the original continuous wall and generic gate footprints intact before 2011.
export function atGate(x, z) {
  return Object.values(gates).some(([gx, gz, a, w, d]) => {
    const across = (x - gx) * Math.cos(a) - (z - gz) * Math.sin(a);
    const along = (x - gx) * Math.sin(a) + (z - gz) * Math.cos(a);
    return Math.abs(across) < w / 2 - 1 && along > -d - 2 && along < 7;
  });
}

function arch(radius, rise, outer, depth, rounded = false) {
  const shape = new THREE.Shape();
  shape.moveTo(-radius, 0);
  if (rounded) shape.absellipse(0, 0, radius, rise, Math.PI, 0, true);
  else {
    shape.quadraticCurveTo(-radius, rise * 0.63, 0, rise);
    shape.quadraticCurveTo(radius, rise * 0.63, radius, 0);
  }
  if (outer) {
    shape.lineTo(radius + outer, 0);
    if (rounded) shape.absellipse(0, 0, radius + outer, rise + outer, 0, Math.PI, false);
    else {
      shape.quadraticCurveTo(radius + outer, (rise + outer) * 0.63, 0, rise + outer);
      shape.quadraticCurveTo(-radius - outer, (rise + outer) * 0.63, -radius - outer, 0);
    }
  } else {
    shape.lineTo(radius, rise);
    shape.lineTo(-radius, rise);
  }
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
}

function site(parent, b, id, x, z, a) {
  const group = new THREE.Group();
  group.userData.landmark = group.name = id;
  group.position.set(x, cityHeight(x, z), z);
  group.rotation.y = a;
  parent.add(group);
  b.use(group);
  return group;
}

function gate(parent, b, id, [x, z, a, w, d, h, width], stone) {
  const group = site(parent, b, id, x, z, a);
  const { box, solid, limestone, ashlar, brightStone, recess, bronze } = b;
  const damascus = id === 'damascus-gate';
  const plain = ['new-gate', 'dung-gate'].includes(id);
  const radius = width / 2;
  const spring = plain ? 4.2 : 3.65;
  const rise = plain ? 1.65 : 2.65;
  const crown = spring + rise;
  const face = damascus ? 19 : w;
  const pier = face / 2 - radius;
  for (const side of [-1, 1]) {
    const turn = id === 'jaffa-gate' && side === -1;
    const depth = turn ? 2 : d;
    box(stone, side * (radius + pier / 2), (h - 6) / 2, -depth / 2, pier, h + 6, depth);
    if (turn) box(stone, side * (radius + pier / 2), h - 2, -d / 2, pier, 4, d);
    box(brightStone, side * (radius + 0.18), (spring - 2) / 2, 0.09, 0.36, spring + 2, 0.24);
    for (const y of [4.5, 8]) box(recess, side * (face / 2 - 1.25), y, 0.03, 0.15, 1.13, 0.08);
  }
  solid(arch(radius, rise, 0, d, plain), limestone, 0, spring, -d);
  solid(arch(radius, rise, 0.38, 0.24, plain), brightStone, 0, spring, 0.01);
  // Two recessed courses frame the opening. Folded leaves sit inside the jambs.
  solid(arch(radius + 0.4, rise + 0.4, 0.16, 0.12, plain), ashlar, 0, spring, 0.01);
  if (!plain) {
    const iron = b.material(0x403e36);
    for (const side of [-1, 1]) {
      const u = side * (radius - 0.08);
      box(iron, u, 1.82, -1.06, 0.12, 3.52, 1.76);
      for (const y of [0.44, 1.68, 3.18]) box(bronze, u - side * 0.08, y, -1.06, 0.08, 0.11, 1.79);
      for (let i = 0; i < 8; i++) box(ashlar, u - side * 0.07, 1.82, -0.29 - i * 0.22, 0.025, 3.5, 0.018);
    }
  }
  // Short returns meet the ends of the segmented city wall.
  if (id === 'zion-gate') box(stone, 9.5, 2, -0.6, 3.6, 12, 2.7);
  if (damascus) box(stone, 21.4, 2, 5, 2.6, 12, 2.7);
  if (id === 'zion-gate') {
    const chip = new THREE.IcosahedronGeometry(1, 0);
    for (let i = 0; i < 155; i++) {
      const r = 0.024 + b.random() * 0.076;
      const u = (i % 2 ? 1 : -1) * (2.65 + b.random() * 3.8);
      b.part(chip, ashlar, u, 0.62 + b.random() * 6, 0.012, r, r, 0.03);
    }
  }
  box(stone, 0, (h + crown) / 2, -d / 2, width, h - crown, d);
  function parapet(cx, front, length, height) {
    box(ashlar, cx, height - 0.23, front, length, 0.23, 0.44);
    const count = Math.round(length / 2.45);
    for (let i = 0; i < count; i++) {
      const px = cx + length * ((i + 0.5) / count - 0.5);
      box(limestone, px, height + 0.49, front - 0.46, 1.47, 1, 0.94);
      if (damascus)
        for (let j = 0; j < 3; j++)
          box(brightStone, px, height + 1.12 + j * 0.25, front - 0.46, 1.15 - j * 0.35, 0.25, 0.94);
    }
  }
  parapet(0, 0, face, h);
  if (!plain) {
    box(limestone, 0, h - 1.15, 0.46, 2.15, 2.3, 1.14);
    for (const i of [-1, 0, 1]) box(ashlar, i * 0.74, h - 2.58, 0.34, 0.28, 0.75, 0.8);
    box(recess, 0, h - 1.24, 1.04, 0.13, 0.69, 0.04);
    box(ashlar, 0, crown + 1, 0.1, 1.9, 0.76, 0.22);
    box(limestone, 0, crown + 1, 0.22, 1.68, 0.55, 0.04);
  }
  if (damascus) {
    for (const side of [-1, 1]) {
      const cx = side * 15;
      box(stone, cx, 4, -1.5, 11, 20, 15);
      parapet(cx, 6, 11, 14);
      for (const i of [-1, 0, 1]) {
        box(recess, cx + i * 3.35, 8, 6.04, 0.2, 1.58, 0.09);
        box(ashlar, cx + i * 3.35, 9, 6.1, 0.62, 0.16, 0.24);
      }
    }
  }
  if (id === 'lions-gate') {
    // Paired reliefs either side of the arch.
    for (const side of [-1, 1])
      for (const i of [3.4, 5.1]) {
        box(ashlar, side * i, 5.6, 0.12, 1.1, 0.5, 0.26);
        box(ashlar, side * (i - 0.48), 5.9, 0.13, 0.43, 0.47, 0.28);
        for (const foot of [-0.34, 0.34]) box(ashlar, side * i + foot, 5.2, 0.11, 0.18, 0.42, 0.23);
      }
  }
  if (id === 'herods-gate') {
    const medallion = new THREE.CircleGeometry(0.52, 12);
    solid(medallion, ashlar, 0, 7.35, 0.32);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      solid(
        new THREE.CircleGeometry(0.13, 8),
        limestone,
        0.29 * Math.cos(a),
        7.35 + 0.29 * Math.sin(a),
        0.34,
      );
    }
  }
  if (id === 'jaffa-gate') {
    // The passage turns northeast. Open its side and close its far end.
    box(stone, 0, 2, -d + 0.5, w, 16, 1);
  }
  b.flushParts();
  if (damascus || id === 'jaffa-gate') {
    // Follow the grade along each approach.
    const ground = (u, v) =>
      cityHeight(x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)) -
      group.position.y;
    if (damascus) {
      // Stepped northern forecourt, leaving the central approach clear.
      for (const side of [-1, 1]) {
        for (let i = 0; i < 10; i++) {
          for (let j = 0; j < 5; j++) {
            const u = side * (3.8 + j * 2.5);
            const v = 26 + i * 0.88 - j * 0.47;
            const top = ground(u, v) + 0.39 + 0.035 * i;
            box(limestone, u, top - 0.44, v, 2.49, 0.88, 0.88, 0, 0.88 + 0.025 * ((i + j) % 4));
            box(brightStone, u, top - 0.055, v - 0.42, 2.49, 0.11, 0.09);
          }
        }
        for (let i = 0; i < 17; i++) {
          const u = side * 5.1;
          const v = i + 1;
          box(ashlar, u, ground(u, v) - 0.19, v, 0.51, 1.14, 1);
          box(limestone, u, ground(u, v) + 0.42, v, 0.63, 0.14, 1);
        }
      }
    }
    const extent = damascus ? 21 : 12;
    for (const side of [-1, 1])
      for (let v = 2; v < extent - 2; v++) {
        const u = side * (damascus ? 4 : 3.7);
        const y = ground(u, v) + 0.2;
        if (damascus) {
          box(bronze, u, y + 0.48, v, 0.075, 0.96, 0.075);
          for (const dy of [0.42, 0.94])
            box(bronze, u, ground(u, v + 0.5) + 0.2 + dy, v + 0.5, 0.07, 0.07, 1.03);
        } else if (v % 2 === 0) b.cylinder(ashlar, u, y + 0.36, v, 0.34, 0.8);
      }
    b.flushParts();
  }
}

function sepulchre(parent, b, stone) {
  site(parent, b, 'holy-sepulchre', -576, -60, 0.09);
  const { box, solid, cylinder, limestone, ashlar, bronze, recess, brightStone } = b;
  const lead = b.material(0x56606b, 0.67, 0.25);
  const facade = stone.clone();
  facade.map = masonryTexture();
  facade.map.repeat.set(10, 7);
  box(facade, 0, 5, -16, 41, 22, 32);
  box(stone, 9, 4, -30, 36, 20, 21);
  box(stone, -16, 9, -5, 9, 30, 11);
  box(ashlar, -16, 24, -5, 9.5, 0.56, 11.4);
  box(b.roof, -16, 24.6, -5, 8.7, 0.66, 10.3);
  function bay(x, y, z, r, fill) {
    box(fill, x, y, z, r * 2, r * 2.6, 0.16);
    const tympanum = new THREE.Shape();
    tympanum.moveTo(-r, 0);
    tympanum.quadraticCurveTo(-r, r * 0.79, 0, r * 1.25);
    tympanum.quadraticCurveTo(r, r * 0.79, r, 0);
    solid(new THREE.ShapeGeometry(tympanum), fill, x, y + r * 1.3, z + 0.08);
    solid(arch(r + 0.29, r * 1.25 + 0.29, 0.18, 0.2), limestone, x, y + r * 1.3, z);
    solid(arch(r, r * 1.25, 0.25, 0.31), ashlar, x, y + r * 1.3, z);
    for (const side of [-1, 1]) {
      cylinder(brightStone, x + side * (r + 0.16), y, z + 0.19, 0.32, r * 2.6);
      box(limestone, x + side * (r + 0.16), y + r * 1.3, z + 0.2, 0.52, 0.31, 0.52);
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 3.38;
    bay(x, 2.44, 0.1, 2.35, side < 0 ? recess : ashlar);
    bay(x, 10.52, 0.1, 1.63, recess);
    for (const i of [-1, 0, 1]) box(bronze, x + i * 0.88, 10.5, 0.21, 0.1, 4.15, 0.12);
    bay(-16 + side * 1.86, 19.6, 0.62, 1.18, recess);
  }
  for (let j = 0; j < 2; j++) {
    box(ashlar, 0, 15.2 + j * 0.52, 0.17, 22, 0.19, 0.44);
    box(limestone, 0, 7.52 + j * 0.41, 0.18, 15, 0.13, 0.47);
  }
  for (let i = 0; i < 15; i++) box(ashlar, i - 7, 7.72, 0.34, 0.25, 0.42, 0.41);
  for (let i = 0; i < 10; i++) box(bronze, -5.42 + i * 0.45, 2.34, 0.2, 0.052, 4.8, 0.08);
  for (let i = 0; i < 3; i++) box(bronze, -3.38, 1.05 + 1.45 * i, 0.24, 4.6, 0.09, 0.09);
  box(limestone, 0, 8, 0.32, 14, 0.28, 0.79);
  for (const x of [3, 3.85]) box(bronze, x, 9.23, 0.82, 0.087, 2.39, 0.1);
  for (let i = 0; i < 6; i++) box(bronze, 3.42, 8.36 + i * 0.34, 0.84, 0.9, 0.078, 0.1);
  for (const [x, z, r, y] of [
    [-21, -20, 13, 22],
    [6, -20, 8, 23],
    [13, -1, 3.6, 11],
  ]) {
    cylinder(stone, x, (y - 6) / 2, z, 2 * r, y + 6);
    cylinder(ashlar, x, y, z, 2 * r + 0.52, 0.55);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(recess, x + r * Math.sin(a), y - r * 0.28, z + r * Math.cos(a), r * 0.17, r * 0.36, 0.14, a);
    }
    solid(new THREE.SphereGeometry(r, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), lead, x, y, z);
    cylinder(brightStone, x, y + r + 0.46, z, r * 0.3, 1.32);
    cylinder(lead, x, y + r + 1.22, z, r * 0.33, 0.27);
    box(bronze, x, y + r + 2.12, z, 0.13, 1.83, 0.13);
    box(bronze, x, y + r + 2.43, z, 1.17, 0.13, 0.13);
  }
  b.flushParts();
}

export function buildSites(parent, b) {
  const stone = b.material(0xd8c7aa);
  stone.map = masonryTexture();
  stone.map.repeat.set(3, 5);
  for (const [id, data] of Object.entries(gates)) gate(parent, b, id, data, stone);
  sepulchre(parent, b, stone);
  fountain(parent, b);
  buildCourts(parent, b);
}

// OSM ways 291836683, 291836781 and 291836782 give the centre and
// concentric radii of the basin and curbs on the approach to Al-Aqsa.
function fountain(parent, b) {
  site(parent, b, 'al-kas', -36.85, 86.4, 0);
  const { cylinder, box, solid, brightStone, limestone, ashlar, bronze } = b;
  const iron = b.material(0x24453e, 0.65, 0.35);
  const scroll = new THREE.TorusGeometry(0.135, 0.014, 5, 14);
  for (const y of [1.21, 1.67]) {
    const rail = new THREE.TorusGeometry(2.65, 0.032, 6, 72);
    rail.rotateX(Math.PI / 2);
    solid(rail, iron, 0, y, 0);
  }
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    const between = a + Math.PI / 48;
    const x = 2.65 * Math.sin(a),
      z = 2.65 * Math.cos(a);
    cylinder(iron, x, 1.43, z, 0.038, 0.62);
    cylinder(iron, x, 1.76, z, 0.075, 0.055);
    b.part(scroll, iron, 2.65 * Math.sin(between), 1.44, 2.65 * Math.cos(between), 1, 1.45, 1, between);
  }
  const water = b.material(0x488884, 0.23);
  cylinder(limestone, 0, 0.13, 0, 9.6, 0.24);
  cylinder(ashlar, 0, 0.26, 0, 8.1, 0.12);
  cylinder(brightStone, 0, 0.66, 0, 5.4, 0.82);
  cylinder(water, 0, 1.08, 0, 5.03, 0.04);
  cylinder(ashlar, 0, 1.47, 0, 0.38, 0.82);
  cylinder(brightStone, 0, 1.87, 0, 1.33, 0.17);
  cylinder(water, 0, 1.96, 0, 1.13, 0.04);
  const ring = new THREE.TorusGeometry(2.65, 0.13, 8, 64);
  ring.rotateX(Math.PI / 2);
  solid(ring, brightStone, 0, 1.11, 0);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const x = Math.sin(a),
      z = Math.cos(a);
    box(bronze, x * 2.8, 0.83, z * 2.8, 0.08, 0.09, 0.36, a);
    box(bronze, x * 2.96, 0.76, z * 2.96, 0.08, 0.15, 0.08, a);
    box(limestone, x * 4.41, 0.32, z * 4.41, 1.12, 0.19, 0.72, a);
  }
  b.flushParts();
}

function buildCourts(parent, b) {
  const positions = [],
    uv = [];
  // Subdivide long triangles to follow the hillside and keep the paving
  // scale continuous across the original edges of each mapped polygon.
  function pave(a, c, d) {
    const length = (u, v) => Math.hypot(u.x - v.x, u.y - v.y);
    const longest = Math.max(length(a, c), length(c, d), length(d, a));
    if (longest > 4) {
      if (length(c, d) === longest) [a, c, d] = [c, d, a];
      else if (length(d, a) === longest) [a, c, d] = [d, a, c];
      const mid = a.clone().lerp(c, 0.5);
      pave(a, mid, d);
      pave(mid, c, d);
      return;
    }
    for (const { x, y: z } of [a, d, c]) {
      positions.push(x, cityHeight(x, z) + 0.235, z);
      uv.push(x / 2.65, z / 2.2);
    }
  }
  for (const [, flat] of courts) {
    const ring = pointsFrom(flat).map((p) => new THREE.Vector2(...p));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(ring, [])) pave(ring[i], ring[j], ring[k]);
  }
  // Continue the stone floor under the arch even where the route is split
  // at the threshold. These triangles meet the pedestrian court at v=0.
  for (const [id, [x, z, a, , depth, , width]] of Object.entries(gates)) {
    if (id === 'dung-gate' || id === 'new-gate') continue;
    const at = (u, v) =>
      new THREE.Vector2(x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a));
    const r = width / 2;
    const left = at(-r, 0),
      right = at(r, 0);
    const back = id === 'jaffa-gate' ? -depth + 1 : -depth;
    pave(right, left, at(-r, back));
    pave(right, at(-r, back), at(r, back));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  const paving = b.material(0xe0d4bd);
  paving.map = pavingTexture();
  b.use(parent);
  b.solid(geometry, paving, 0, 0, 0);
  const iron = b.material(0x394443);
  for (const flat of retainingWalls) {
    const line = pointsFrom(flat);
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i];
      const count = Math.ceil(Math.hypot(u - x, v - z) / 1.25);
      const at = (j) => [x + ((u - x) * j) / count, z + ((v - z) * j) / count];
      for (let j = 0; j < count; j++) {
        const a = at(j),
          c = at(j + 1);
        const top = cityHeight(...at(j + 0.5)) + 0.65;
        b.boxBetween(b.limestone, a, c, top - 0.9, 1.8, 0.46);
        b.boxBetween(b.brightStone, a, c, top, 0.12, 0.56);
        b.box(iron, a[0], top + 0.42, a[1], 0.07, 0.88, 0.07);
        for (const h of [0.34, 0.82]) b.boxBetween(iron, a, c, top + h, 0.07, 0.07);
      }
    }
  }
  b.flushParts();
}
