import * as THREE from 'three';
import { furnishPrayerArea } from './prayer-area.js';
import { buildWilsonPrayerHall } from './wilson-prayer-hall.js';
import { mughrabiPath, wilsonFootprint } from '../data/jerusalem-2026.js';
import { ashlarTexture, masonryTexture, pavedSlab, pavingTexture } from '../textures/stone-textures.js';
import { terrainHeight } from '../core/background.js';
import { cityHeight, inside, pointsFrom } from './site-plan.js';
import { courtHeight, foundationDepth, lowerCourt, prayerY } from './western-wall.js';

const excavation = [[-149, 159], [-122, 158], [-118, 223], [-146, 238], [-170, 218]];
const excavationY = -23.48;

function groundAt(x, z) {
  const terrain = Math.max(terrainHeight(x, z), cityHeight(x, z) - 0.12);
  return courtHeight(x, z) ?? (inside(x, z, excavation) ? excavationY : terrain);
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

  furnishPrayerArea(builder, face, angle);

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
  pavedSlab(builder, hall, roofY + 0.012, roofDepth + 0.012, ashlar, 0xc4b391, pavingTexture(), 7.2);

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
  const coursed = material(0xd8c4a4);
  coursed.map = masonryTexture();
  coursed.map.repeat.set(0.15, 0.26);
  solid(facade, coursed, entryX, prayerY, entryZ, entryAngle);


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

  // Work in the plane of the hall facade, with positive depth facing the court.
  const local = (u, depth) => [entryX + u * Math.cos(entryAngle) + depth * Math.sin(entryAngle),
    entryZ - u * Math.sin(entryAngle) + depth * Math.cos(entryAngle)];
  function trim(surface, u, y, depth, w, h, d, tint = 1) {
    const [x, z] = local(u, depth);
    box(surface, x, prayerY + y, z, w, h, d, entryAngle, tint);
  }
  const iron = material(0x474744);
  const glass = material(0x36434b);
  const cutStone = material(0xe4d6bc);
  cutStone.map = ashlarFace.map;

  function archRing(center, plane, spring, radius, width, count) {
    // Each voussoir is a wedge in the vertical facade, including a projecting key.
    const section = Math.PI / count;
    const wedge = new THREE.Shape();
    const half = section * 0.485;
    for (const [i, [r, a]] of [[radius, -half], [radius + width, -half],
      [radius + width, half], [radius, half]].entries()) {
      wedge[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a));
    }
    const ring = [];
    for (let i = 0; i < count; i++) {
      const points = wedge.getPoints().map(p => p.rotateAround(new THREE.Vector2(), (i + 0.5) * section));
      ring.push(new THREE.Shape(points));
    }
    const stone = new THREE.ExtrudeGeometry(ring, { depth: 0.24, bevelEnabled: false });
    const [x, z] = local(center, plane - 0.04);
    solid(stone, limestone, x, prayerY + spring, z, entryAngle);
    trim(marble, center, spring + radius + width / 2, plane + 0.15, 0.63, width + 0.18, 0.26);
  }
  function windows(start, count, pitch, y, plane) {
    for (let i = 0; i < count; i++) {
      const u = start + i * pitch;
      trim(darker, u, y, plane + 0.045, 1.57, 2.33, 0.16);
      trim(glass, u, y, plane + 0.14, 1.26, 2.05, 0.06);
      trim(cutStone, u, y - 1.15, plane + 0.18, 1.79, 0.16, 0.52);
      for (let j = -2; j <= 2; j++) trim(iron, u + j * 0.24, y, plane + 0.21, 0.045, 2.06, 0.06);
      trim(iron, u, y, plane + 0.22, 1.33, 0.06, 0.06);
    }
  }
  archRing(0, 0, 3.25, opening, 0.68, 25);
  for (const side of [-1, 1]) {
    trim(cutStone, side * (opening + 0.34), 1.62, 0.06, 0.68, 3.25, 0.32);
    trim(cutStone, side * 8.75, 4.7, 0.23, 1.32, 9.4, 1.04);
    trim(limestone, side * 8.75, 9.43, 0.24, 1.62, 0.33, 1.25);
  }
  windows(-8, 5, 4, 12.1, 0);
  trim(cutStone, 0, 15.9, 0.16, span, 0.35, 0.68);
  trim(limestone, 0, 18.64, 0, span, 0.54, 0.62);

  flushParts();
  buildWilsonPrayerHall(builder,group,hall,{entryX,entryZ,entryAngle});
  use(group);

  // Recessed gallery west of Wilson's Arch, with a railed terrace and shade roof.
  const pitch = 4.35;
  const bayCount = 10;
  const plane = 6.85;
  const right = -span / 2;
  const bay = new THREE.Shape();
  bay.moveTo(-pitch / 2, -0.35);
  bay.lineTo(-1.63, -0.35);
  bay.absarc(0, 1.76, 1.63, Math.PI, 0, true);
  bay.lineTo(1.63, -0.35);
  bay.lineTo(pitch / 2, -0.35);
  bay.lineTo(pitch / 2, 5.25);
  bay.lineTo(-pitch / 2, 5.25);
  bay.closePath();
  const front = new THREE.ExtrudeGeometry(bay, { depth: 1.1, bevelEnabled: false, curveSegments: 10 });
  for (let i = 0; i < bayCount; i++) {
    const u = right - (i + 0.5) * pitch;
    const [x, z] = local(u, plane - 1.1);
    part(front, coursed, x, prayerY, z, 1, 1, 1, entryAngle, 0.95 + (i % 3) * 0.024);
    for (const side of [-1, 1]) trim(limestone, u + side * 1.84, 0.88, plane, 0.42, 1.76, 0.24);
    trim(recess, u, 1.67, plane - 4.8, 3.42, 3.36, 0.2);
    trim(iron, u, 1.52, plane - 4.66, 0.1, 3.04, 0.1);
    trim(iron, u, 5.97, plane, pitch, 0.08, 0.09);
    for (let j = 0; j < 10; j++) trim(iron, u - pitch / 2 + pitch * j / 10, 5.56, plane, 0.045, 0.85, 0.05);
    if (i < 4) trim(iron, u, 6.64, plane - 0.12, 0.13, 2.92, 0.13);
  }
  const width = pitch * bayCount;
  const center = right - width / 2;
  trim(cutStone, center, 4.97, plane - 2.45, width, 0.63, 5.44);
  trim(cutStone, center, -0.29, plane - 2.5, width, 0.58, 5.12);
  trim(ashlarFace, center, 5.35, plane - 8.85, width, 14.3, 8);
  trim(limestone, center, 12.56, plane - 8.85, width + 0.46, 0.37, 8.44);
  windows(right - width + pitch / 2, bayCount, pitch, 9.85, plane - 4.85);
  for (const u of [right, right - width]) {
    trim(cutStone, u, 2.41, plane - 2.4, 0.36, 5.06, 5.04);
    trim(limestone, u, 12.91, plane - 8.85, 0.29, 0.57, 8.34);
  }
  for (const depth of [plane - 4.8, plane - 12.9]) {
    trim(limestone, center, 12.91, depth, width, 0.57, 0.29);
  }
  // Shallow barrel canopy with a projecting lip and narrow ribs.
  const canopy = new THREE.CylinderGeometry(4, 4, pitch * 4, 16, 1, true, -0.7, 1.4);
  canopy.rotateX(-Math.PI / 2);
  canopy.rotateY(Math.PI / 2);
  const cover = material(0xbabcb5);
  cover.side = THREE.DoubleSide;
  const [cx, cz] = local(right - pitch * 2, plane - 2.4);
  solid(canopy, cover, cx, prayerY + 5.0, cz, entryAngle);
  const rib = new THREE.TorusGeometry(4.02, 0.065, 6, 20, 1.4);
  rib.rotateZ(Math.PI / 2 - 0.7);
  rib.rotateY(Math.PI / 2);
  for (let i = 0; i <= 8; i++) {
    const [x, z] = local(right - pitch * i / 2, plane - 2.4);
    part(rib, iron, x, prayerY + 5, z, 1, 1, 1, entryAngle);
  }

  // Protect the drop to the excavations along the actual edge of the paving.
  const lip = lowerCourt.slice(9, 18); // South landing to the turn beside the wall.
  for (let i = 1; i < lip.length; i++) {
    const a = lip[i - 1], b = lip[i];
    boxBetween(limestone, a, b, prayerY + 0.22, 0.6, 0.44);
    boxBetween(cutStone, a, b, prayerY + 0.55, 0.12, 0.51);
    boxBetween(iron, a, b, prayerY + 1.12, 0.08, 0.09);
    const posts = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.5);
    for (let j = 0; j < posts; j++) {
      box(iron, THREE.MathUtils.lerp(a[0], b[0], j / posts), prayerY + 0.86,
        THREE.MathUtils.lerp(a[1], b[1], j / posts), 0.07, 0.55, 0.07);
    }
  }
  flushParts();
  const walkway = new THREE.Group();
  walkway.name = 'modern-bridge';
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
  // Pale cladding under the timber passage on the plaza side.
  const panels = material(0xbcb7a9);
  const skirt = crossSections.slice(3, 12);
  const facing = [];
  for (let i = 1; i < skirt.length; i++) {
    const a = edge(skirt[i - 1], 1.49, -0.22), b = edge(skirt[i], 1.49, -0.22);
    const c = a.clone().setY(excavationY - 1), d = b.clone().setY(excavationY - 1);
    facing.push(...a, ...b, ...c, ...c, ...b, ...d);
    const count = Math.ceil(a.distanceTo(b) / 2.3);
    for (let j = 0; j < count; j++) {
      const p = a.clone().lerp(b, j / count);
      box(wood, p.x, (p.y + c.y) / 2, p.z, 0.15, p.y - c.y, 0.15);
    }
  }
  const facingGeometry = new THREE.BufferGeometry();
  facingGeometry.setAttribute('position', new THREE.Float32BufferAttribute(facing, 3));
  facingGeometry.computeVertexNormals();
  panels.side = THREE.DoubleSide;
  solid(facingGeometry, panels, 0, 0, 0);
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
        if (i > 2) {
          const heading = -Math.atan2(b.z - a.z, b.x - a.x);
          for (let k = 1; k < 5; k++) {
            const slat = a.clone().lerp(b, (j + k / 5) / count);
            box(scaffoldWood, slat.x, slat.y + 1.47, slat.z, 0.23, 2.8, 0.08, heading);
          }
        }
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
  for (const [x,z] of [[-210, 112], [-235, 193], [-228, 201], [-216, 184], [-249, 195]]) {
    const y = groundAt(x, z) + 0.2;
    const ground = Math.min(y - 0.55, terrainHeight(x, z)) - 0.25;
    box(ashlar, x, (ground + y + 0.55) / 2, z, 3.2, y + 0.55 - ground, 3.2);
    box(scaffoldWood, x, y + 1.58, z, 0.25, 2.7, 0.24);
    part(greenery, leaves, x, y + 3.2, z, 1.75, 1.33, 1.68);
  }
  flushParts();
}
