import * as THREE from 'three';
import { mughrabiPath, wilsonFootprint } from '../data/jerusalem-2026.js';
import { ashlarTexture, pavedSurface, pavingTexture } from '../core/stone-textures.js';
import { terrainHeight } from '../core/background.js';
import { cityHeight, inside, pointsFrom } from './site-plan.js';
import { courtHeight, foundationDepth, prayerY } from './western-wall.js';

const excavation = [[-149, 159], [-122, 158], [-118, 223], [-146, 238], [-170, 218]];
const excavationY = -23.48;

function groundAt(x, z) {
  const terrain = Math.max(terrainHeight(x, z), cityHeight(x, z) - 0.12);
  const terrace = courtHeight(x, z) ?? (inside(x, z, excavation) ? excavationY : terrain);
  return Math.max(terrain, terrace);
}

export function buildModernWesternWall(builder, group, { face, angle }) {
  const { use, material, box, boxBetween, part, slab, solid, flushParts, limestone, marble,
    recess, ashlar, joints, scaffoldWood, random } = builder;
  use(group);
  const ashlarFace = material(0xd9c8a5);
  ashlarFace.map = ashlarTexture();
  const darker = material(0x9a876a);
  const leaves = material(0x6d7750);
  const silver = material(0xb3aa98, 0.65, 0.30);
  const wood = material(0x765741);
  const roof = material(0x7f8680);
  const greenery = new THREE.IcosahedronGeometry(1, 1);

  // Low prayer-area partitions and rows of simple stands leave clear aisles.
  for (const [from, to] of [
    [[-194, 115.5], [-139.2, 106.3]], [[-203.8, 159.3], [-212.6, 113]],
    [[-179, 143.9], [-139.8, 136.2]], [[-186.2, 103.6], [-193.5, 107.4]],
  ]) {
    const span = Math.hypot(to[0] - from[0], to[1] - from[1]);
    boxBetween(silver, from, to, prayerY + 0.97, 0.073, 0.066);
    boxBetween(silver, from, to, prayerY + 0.35, 0.059, 0.054);
    for (let i = 0; i <= Math.round(span / 1.6); i++) {
      const t = i / Math.round(span / 1.6);
      box(silver, THREE.MathUtils.lerp(from[0], to[0], t), prayerY + 0.55,
        THREE.MathUtils.lerp(from[1], to[1], t), 0.063, 1.1, 0.063);
    }
  }
  for (let i = 0; i < 27; i++) {
    const x = -153.2 - i % 9 * 3.1;
    const z = 104.5 + Math.floor(i / 9) * 9.7 + Math.sin(i * 1.3) * 0.29;
    box(wood, x, prayerY + 0.46, z, 0.96, 0.12, 0.53, -0.15);
    for (const dx of [-0.4, 0.4]) box(wood, x + dx, prayerY + 0.22, z, 0.11, 0.45, 0.44);
  }
  for (let i = 0; i < 8; i++) {
    const [x, z] = face(4 + i * 4.7, 1.23);
    box(wood, x, prayerY + 0.82, z, 0.69, 1.58, 1.42, angle - Math.PI / 2);
    for (const y of [0.39, 0.83, 1.26]) box(recess, x - 0.06, prayerY + y, z, 0.69, 0.13, 1.12, angle - Math.PI / 2);
  }

  // Join the roof, retaining walls and entrance on the same mapped footprint.
  const hall = pointsFrom(wilsonFootprint);
  const roofY = -1.36;
  const roofDepth = 2.15;
  const [west, , east] = hall;
  const span = Math.hypot(east[0] - west[0], east[1] - west[1]);
  const entryAngle = -Math.atan2(east[1] - west[1], east[0] - west[0]);
  const entryX = (west[0] + east[0]) / 2;
  const entryZ = (west[1] + east[1]) / 2;
  const opening = 5.45;
  const entryTop = roofY - roofDepth - prayerY + 0.15;
  slab(hall, roofY, roofDepth, ashlar);
  pavedSurface(group, hall, roofY + 0.012, 0xc4b391, pavingTexture(), 7.2);

  const entry = new THREE.Shape();
  entry.moveTo(-span / 2, -0.5);
  entry.lineTo(-opening, -0.5);
  entry.lineTo(-opening, 3.25);
  entry.absarc(0, 3.25, opening, Math.PI, 0, true);
  entry.lineTo(opening, -0.5);
  entry.lineTo(span / 2, -0.5);
  entry.lineTo(span / 2, entryTop);
  entry.lineTo(-span / 2, entryTop);
  entry.closePath();
  const facade = new THREE.ExtrudeGeometry(entry, { depth: 2.75, bevelEnabled: false, curveSegments: 18 });
  facade.translate(0, 0, -2.75);
  solid(facade, ashlarFace, entryX, prayerY, entryZ, entryAngle);
  box(darker, entryX - 1.6, prayerY + 3.95, entryZ - 8.1, 12, 8.1, 0.88, entryAngle);

  const pierTop = roofY - roofDepth + 0.12;
  for (let i = 2; i < hall.length - 1; i++) {
    const a = hall[i];
    const b = hall[i + 1];
    const ground = Math.min(prayerY, terrainHeight(...a), terrainHeight(...b)) - 1.2;
    boxBetween(ashlarFace, a, b, (pierTop + ground) / 2, pierTop - ground, 1.25);
  }
  for (const t of [0.14, 0.86]) {
    const x = THREE.MathUtils.lerp(west[0], east[0], t);
    const z = THREE.MathUtils.lerp(west[1], east[1], t);
    const ground = Math.min(prayerY, terrainHeight(x, z)) - 0.4;
    box(ashlar, x, (prayerY + ground) / 2, z - 1.1, 4.3, prayerY - ground, 2.8, entryAngle);
  }

  flushParts();
  const walkway = new THREE.Group();
  walkway.userData.landmark = 'mughrabi-bridge';
  group.add(walkway);
  use(walkway);
  // Share cross-sections at every turn so the deck and roof meet on the same grade.
  const bridge = pointsFrom(mughrabiPath);
  const heights = [-19.65, -19.2, -18.8, -16.9, -15.8, -14.6, -12.3,
    -10.28, -7.48, -6.32, -4.55, -2.66, -0.14, 0.18];
  const normals = bridge.slice(1).map(([x, z], i) => {
    const [ax, az] = bridge[i];
    return new THREE.Vector2(z - az, ax - x).normalize();
  });
  const crossSections = bridge.map(([x, z], i) => {
    const before = normals[Math.max(0, i - 1)];
    const after = normals[Math.min(i, normals.length - 1)];
    const bisector = before.clone().add(after).normalize();
    const join = bisector.multiplyScalar(1 / Math.max(0.5, bisector.dot(after)));
    return { x, y: heights[i], z, join };
  });
  function edge(section, distance, height) {
    return new THREE.Vector3(section.x + section.join.x * distance,
      section.y + height, section.z + section.join.y * distance);
  }
  function bridgeSurface(sections, width, height, thickness, surface) {
    const vertices = [];
    const indices = [];
    for (const section of sections) {
      for (const [side, drop] of [[1, 0], [-1, 0], [-1, thickness], [1, thickness]]) {
        vertices.push(...edge(section, side * width / 2, height - drop));
      }
    }
    for (let i = 1; i < sections.length; i++) {
      for (let side = 0; side < 4; side++) {
        const a = (i - 1) * 4 + side;
        const b = (i - 1) * 4 + (side + 1) % 4;
        indices.push(a, b, b + 4, a, b + 4, a + 4);
      }
    }
    const last = (sections.length - 1) * 4;
    indices.push(0, 2, 1, 0, 3, 2, last, last + 1, last + 2, last, last + 2, last + 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    const flatFaces = geometry.toNonIndexed();
    geometry.dispose();
    flatFaces.computeVertexNormals();
    solid(flatFaces, surface, 0, 0, 0);
  }
  bridgeSurface(crossSections, 3.25, 0.05, 0.3, scaffoldWood);
  bridgeSurface(crossSections.slice(2), 3.8, 3.03, 0.21, roof);
  const [landing, next] = crossSections;
  const approach = new THREE.Vector2(landing.x - next.x, landing.z - next.z).normalize();
  for (let i = 0; i < 6; i++) {
    const distance = (i + 0.5) * 0.66;
    const x = landing.x + approach.x * distance;
    const z = landing.z + approach.y * distance;
    const top = landing.y + 0.05 - i * 0.24;
    const bottom = terrainHeight(x, z) - 1.2;
    box(limestone, x, (top + bottom) / 2, z, 3.25, top - bottom, 0.69, Math.atan2(approach.x, approach.y));
  }

  const timberGeometry = new THREE.BoxGeometry(1, 1, 1);
  function rail(from, to, width, thickness) {
    const vector = to.clone().sub(from);
    const mesh = new THREE.Mesh(timberGeometry, wood);
    mesh.position.copy(from).addScaledVector(vector, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), vector.clone().normalize());
    mesh.scale.set(width, thickness, vector.length());
    mesh.castShadow = mesh.receiveShadow = true;
    walkway.add(mesh);
  }
  for (let i = 1; i < crossSections.length; i++) {
    const from = crossSections[i - 1];
    const to = crossSections[i];
    const count = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 2.7);
    for (const side of [-1, 1]) {
      const offset = side * 1.46;
      for (const y of [0.44, 1.04]) rail(edge(from, offset, y), edge(to, offset, y), 0.105, 0.085);
      const a = edge(from, offset, 0);
      const b = edge(to, offset, 0);
      const column = i > 2 ? 2.91 : 1.14;
      for (let j = 0; j < count; j++) {
        const point = a.clone().lerp(b, j / count);
        box(wood, point.x, point.y + column / 2, point.z, 0.16, column, 0.16);
      }
      if (i % 2 === 1 || i === crossSections.length - 1) {
        // Carry the posts through the city fill into the natural hillside.
        const bottom = terrainHeight(a.x, a.z) - 1.2;
        const top = a.y - 0.16;
        if (top > bottom) {
          box(silver, a.x, (top + bottom) / 2, a.z, 0.26, top - bottom, 0.26);
        }
      }
    }
  }
  const gate = crossSections.at(-1);
  for (const side of [-1, 1]) {
    const post = edge(gate, side * 1.46, 0);
    box(wood, post.x, post.y + 1.455, post.z, 0.16, 2.91, 0.16);
  }

  flushParts();
  use(group);
  // The lower archaeological area and southern access remain distinct from the upper plaza.
  slab(excavation, excavationY, foundationDepth(excavation, excavationY, 7.25), joints);
  for (const [x, z, width, depth, height] of [
    [-149, 202, 4.8, 22, 2.5], [-161, 192, 9, 3, 1.14], [-132, 208, 6.7, 20, 1.52],
    [-150, 224, 17, 2.1, 1.54], [-159, 213, 2.38, 18, 1.29], [-128, 195, 6.12, 9.1, 2.2],
  ]) box(ashlar, x, excavationY - 0.04 + height / 2, z, width, height, depth, -0.12);
  for (let i = 0; i < 34; i++) {
    const z = 165 + i * 1.92;
    const x = -143 + Math.sin(i * 1.4) * 5.45;
    if (inside(x, z, excavation)) box(limestone, x, excavationY + 0.05, z, 4.12, 0.28, 1.72, -0.16, 0.77 + random() * 0.25);
  }
  for (const [x,z] of [[-218,111],[-235,193],[-228,201],[-211,187],[-249,195]]) {
    const y = groundAt(x, z) + 0.2;
    const ground = Math.min(y - 0.55, terrainHeight(x, z)) - 0.25;
    box(ashlar, x, (ground + y + 0.55) / 2, z, 3.2, y + 0.55 - ground, 3.2);
    box(scaffoldWood, x, y + 1.58, z, 0.25, 2.7, 0.24);
    part(greenery, leaves, x, y + 3.2, z, 1.75, 1.33, 1.68);
  }
  flushParts();
}
