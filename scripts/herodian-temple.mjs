import * as THREE from 'three';
import { siteAxis as axis } from '../src/core/background.js';
import { createModelBuilder } from '../src/core/modeling.js';

export function herodianScene() {
  const builder = createModelBuilder(1960356975);
  const { use, material, random, part, box, pave, boxBetween, column, stairsEast, flushParts,
    limestone, brightStone, courtStone, joints, roof, roofHighlight, gold, bronze, recess, ashlar,
    cloth, tunic, head, skin, shaft } = builder;
  const group = new THREE.Group();
  const enclosures = new THREE.Group();
  const wallSections = [];
  use(group);

  function beginWallSection(x, z, { start, drop, tiltX = 0, tiltZ = 0 }) {
    flushParts();
    const pivot = new THREE.Group();
    const wall = new THREE.Group();
    pivot.position.set(x, 0, z);
    wall.position.set(-x, 0, -z);
    pivot.add(wall);
    enclosures.add(pivot);
    wallSections.push({ pivot, start, drop, tiltX, tiltZ });
    use(wall);
    return pivot;
  }

  function resumeCourt() {
    flushParts();
    use(group);
  }

  pave(-109, 109, -188, 211, 0.11, { width: 8 });
  pave(-124, 124, -87, 18, 0.245, { width: 4.5 });

  function porticoZ(xBack, xFront, zMin, zMax) {
    const depth = Math.abs(xFront - xBack);
    const length = (zMax - zMin) / 4;
    for (let i = 0; i < 4; i++) {
      const start = zMin + i * length;
      const zMid = start + length / 2;
      beginWallSection(xFront, zMid, { start: 2.45 + i * 0.16, drop: 17, tiltZ: Math.sign(xBack) * 0.92 });
      box(limestone, xBack, 4.1, zMid, 1.9, 8.2, length);
      for (let z = zMin + 2; z < zMax - 1; z += 5.6) {
        if (z >= start && z < start + length) column(xFront, 0.25, z, 7.7);
      }
      box(brightStone, xFront, 8.42, zMid, 1.7, 1.05, length);
      box(roof, (xFront + xBack) / 2, 9.17, zMid, depth + 2.6, 0.8, length);
      box(roofHighlight, xFront, 9.59, zMid, 1.3, 0.22, length);
    }
  }
  porticoZ(128, 117, -210, 199);
  porticoZ(-128, -116, -165, 204);
  beginWallSection(-4, -209, { start: 2.9, drop: 15, tiltX: -0.88 });
  box(limestone, -4, 4.2, -218, 241, 8.4, 2);
  for (let x = -121; x < 114; x += 5.8) column(x, 0.25, -207, 7.7);
  box(brightStone, -4, 8.45, -207, 241, 1, 1.8);
  box(roof, -4, 9.3, -212, 243, 1, 13);

  // Royal Stoa, expressed as a raised central nave with lower flanking aisles.
  const stoa = { x: -3, z: 219, span: 252 };
  beginWallSection(stoa.x, stoa.z, { start: 2.77, drop: 29, tiltX: 0.76 }).userData.landmark = 'royal-stoa';
  box(limestone, stoa.x, 0.7, stoa.z, stoa.span + 4, 1.4, 29);
  box(limestone, stoa.x, 6.2, 232.8, stoa.span, 10.8, 2.2);
  for (const [z, height] of [[205, 10.5], [212.8, 15.4], [225.3, 15.4]]) {
    for (let x = -126; x < 122; x += 5.35) column(x, 1.4, z, height, 1.6);
    box(brightStone, stoa.x, height + 2.04, z, stoa.span, 1.28, 2.25);
  }
  box(roof, stoa.x, 12.73, 208.7, stoa.span + 2, 0.95, 9.3);
  box(roof, stoa.x, 12.73, 230.2, stoa.span + 2, 0.95, 8.8);
  for (const z of [212.8, 225.3]) {
    box(limestone, stoa.x, 18.0, z, stoa.span, 1.75, 1.7);
    for (let x = -124; x < 122; x += 5.35) box(recess, x + 0.7, 17.95, z, 2.5, 0.76, 1.77);
  }
  box(roof, stoa.x, 19.44, 219, stoa.span + 2, 1.15, 16.3);
  box(roofHighlight, stoa.x, 20.05, 219, stoa.span + 2, 0.28, 1.5);

  // The court axis is centered at Z = -33, with the Temple facing east.
  const north = axis - 34;
  const south = axis + 34;
  const innerHeight = 6.7;
  const outerHeight = 3.35;

  function cappedWall(x1, z1, x2, z2, base, height) {
    boxBetween(limestone, [x1, z1], [x2, z2], base + height / 2, height, 1.9);
    boxBetween(brightStone, [x1, z1], [x2, z2], base + height + 0.2, 0.4, 2.3);
  }
  function towerGate(x, z, base, outerWidth, opening, height, trim) {
    const pier = (outerWidth - opening) / 2;
    for (const side of [-1, 1]) {
      const offset = side * (opening + pier) / 2;
      box(brightStone, x, base + height / 2, z + offset, 6.5, height, pier);
      box(limestone, x + 3.45, base + height * 0.47, z + side * (opening / 2 + 0.45), 0.7, height * 0.91, 0.9);
    }
    box(trim, x, base + height * 0.84, z, 6.8, height * 0.19, outerWidth + 0.25);
    box(brightStone, x, base + height, z, 7.45, 1.2, outerWidth + 1);
    box(limestone, x, base + height + 0.85, z, 6.55, 0.55, outerWidth);
  }

  resumeCourt();
  box(limestone, -49, innerHeight / 2, axis, 116, innerHeight, 68);
  box(joints, 45, outerHeight / 2, axis, 72, outerHeight, 68);
  pave(-107, 9, north, south, innerHeight + 0.08, { width: 3.7 });
  pave(9, 81, north, south, outerHeight + 0.08, { width: 3.7 });
  for (const z of [north, south]) {
    beginWallSection(-13, z, { start: z === north ? 2.02 : 2.27, drop: 20, tiltX: z === north ? -0.7 : 0.7 });
    cappedWall(-107, z, 9, z, innerHeight, 7.3);
    cappedWall(9, z, 81, z, outerHeight, 5.6);
    for (const x of [-74, -37, -6]) {
      box(brightStone, x, innerHeight + 4.5, z, 6.5, 9, 3.7);
      box(limestone, x, innerHeight + 9.1, z, 7.1, 0.6, 4.1);
    }
  }
  beginWallSection(-107, axis, { start: 2.12, drop: 18, tiltZ: 0.78 });
  cappedWall(-107, north, -107, south, innerHeight, 7.3);
  for (const sign of [-1, 1]) {
    const edge = axis + sign * 34;
    beginWallSection(48, axis + sign * 19, { start: 2.28 + sign * 0.1, drop: 15, tiltX: sign * 0.4 });
    cappedWall(81, axis + sign * 6, 81, edge, outerHeight, 5.6);
    cappedWall(9, axis + sign * 7, 9, edge, innerHeight, 7.2);
    for (const x of [17, 73]) {
      const z = axis + sign * 26;
      for (const dx of [-5.8, 5.8]) cappedWall(x + dx, z - 5.5, x + dx, z + 5.5, outerHeight, 3.4);
      cappedWall(x - 5.8, z - sign * 5.5, x + 5.8, z - sign * 5.5, outerHeight, 3.4);
    }
  }
  resumeCourt();
  stairsEast(92, axis, 15, 0.2, outerHeight + 0.1, 10.5, 12);
  stairsEast(20, axis, 16, outerHeight + 0.18, innerHeight + 0.12, 10.7, 15);
  beginWallSection(81, axis, { start: 2.68, drop: 22, tiltZ: -0.72 });
  towerGate(81, axis, outerHeight + 0.1, 17, 8.3, 12.8, limestone);
  beginWallSection(9, axis, { start: 2.28, drop: 27, tiltZ: 0.68 });
  towerGate(8.8, axis, innerHeight + 0.1, 19.4, 8.8, 14.5, bronze);
  box(bronze, 7.3, innerHeight + 4, axis - 4.1, 3.3, 7.9, 0.28, 0.2);
  box(bronze, 7.3, innerHeight + 4, axis + 4.1, 3.3, 7.9, 0.28, -0.2);

  // Soreg boundary. The central east route stays open.
  beginWallSection(-10, axis, { start: 2.37, drop: 5, tiltX: 0.04 });
  for (const z of [axis - 44, axis + 44]) {
    box(limestone, -10.5, 0.61, z, 219, 1.05, 0.55);
    for (let x = -118; x < 98; x += 3.7) box(brightStone, x, 0.81, z, 0.52, 1.48, 0.67);
  }
  for (const x of [-120, 99]) {
    for (let z = axis - 44; z <= axis + 44; z += 3.65) {
      if (x > 0 && Math.abs(z - axis) < 9) continue;
      box(limestone, x, 0.6, z, 0.55, 1.04, 3.62);
      box(brightStone, x, 0.81, z, 0.67, 1.48, 0.5);
    }
  }

  // Sanctuary massing, with a broad front, a narrower rear and a deep entrance.
  flushParts();
  const sanctuaryBase = innerHeight + 4.3;
  const hallPivot = new THREE.Group();
  const templeHall = new THREE.Group();
  hallPivot.position.set(-69, sanctuaryBase, axis);
  templeHall.position.copy(hallPivot.position).negate();
  hallPivot.add(templeHall);
  group.add(hallPivot);
  use(templeHall);
  stairsEast(-34, axis, 39, innerHeight + 0.17, sanctuaryBase, 8.7, 12);
  box(brightStone, -70.5, sanctuaryBase - 1.2, axis, 59, 2.4, 47);
  box(brightStone, -76.5, sanctuaryBase + 19.5, axis, 39.5, 39, 32.5);
  box(limestone, -76.5, sanctuaryBase + 3.5, axis, 42, 7, 35.1);
  box(brightStone, -75.5, sanctuaryBase + 39.6, axis, 42.5, 1.55, 35.5);
  box(courtStone, -75.5, sanctuaryBase + 40.6, axis, 40.8, 0.55, 33.6);
  const frontX = -49;
  for (const side of [-1, 1]) {
    box(brightStone, frontX, sanctuaryBase + 21.5, axis + side * 14.5, 15.5, 43, 19.1);
    for (const offset of [8.4, 14.8, 21.4]) {
      box(limestone, frontX + 7.96, sanctuaryBase + 18.7, axis + side * offset, 0.9, 35.4, 1.57);
      box(gold, frontX + 8.51, sanctuaryBase + 19.1, axis + side * offset, 0.24, 33.6, 0.63);
    }
    box(gold, frontX + 7.85, sanctuaryBase + 13.1, axis + side * 5.06, 0.52, 26.2, 1);
    box(limestone, frontX + 8, sanctuaryBase + 1.2, axis + side * 14.5, 1.8, 2.4, 19.3);
  }
  box(recess, -52.5, sanctuaryBase + 13.3, axis, 0.7, 26.6, 10.5);
  for (const side of [-1, 1]) {
    box(bronze, -51.8, sanctuaryBase + 11.9, axis + side * 3.05, 0.7, 23.8, 3.65);
    for (let y = 2.2; y < 22.8; y += 2.7) {
      box(gold, -51.41, sanctuaryBase + y, axis + side * 3.05, 0.18, 0.32, 3.53);
    }
  }
  box(gold, frontX + 8, sanctuaryBase + 25.8, axis, 0.65, 1.15, 11.5);
  box(brightStone, frontX, sanctuaryBase + 34.4, axis, 16.5, 17.2, 48.3);
  for (const y of [28.15, 36.9, 42.3, 44.0]) {
    box(y === 36.9 ? gold : limestone, frontX, sanctuaryBase + y, axis, 17.3, y === 44 ? 1.5 : 0.7, 49.4);
  }
  box(brightStone, frontX, sanctuaryBase + 45.15, axis, 16.4, 1.5, 47.6);
  for (let z = axis - 22; z <= axis + 22; z += 2) {
    part(shaft, gold, frontX + 7.8, sanctuaryBase + 46.28, z, 0.32, 1.05, 0.32);
  }
  for (const side of [-1, 1]) {
    for (let x = -92; x < -59; x += 5.4) {
      box(limestone, x, sanctuaryBase + 18.2, axis + side * 16.4, 1.35, 32.7, 0.9);
    }
    box(gold, -76.3, sanctuaryBase + 35.9, axis + side * 16.57, 40.1, 0.38, 0.41);
  }
  flushParts();
  use(group);

  // Altar and ramp in the court east of the sanctuary.
  box(limestone, -21.5, innerHeight + 1.03, axis + 3.8, 12.5, 2.06, 12.8);
  box(brightStone, -21.5, innerHeight + 2.67, axis + 3.8, 10.8, 1.22, 11.2);
  box(ashlar, -21.5, innerHeight + 3.34, axis + 3.8, 9.8, 0.12, 10.2);
  for (const x of [-26.2, -16.8]) for (const z of [axis - 0.95, axis + 8.55]) {
    box(brightStone, x, innerHeight + 3.63, z, 1.05, 0.66, 1.05);
  }
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(12, 0);
  rampShape.lineTo(0, 2.1);
  rampShape.closePath();
  const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(rampShape, { depth: 4.4, bevelEnabled: false }), limestone);
  ramp.rotateY(-Math.PI / 2);
  ramp.position.set(-19.3, innerHeight + 0.14, axis + 9.5);
  ramp.castShadow = ramp.receiveShadow = true;
  group.add(ramp);

  // The Antonia is shown as approximate massing at the northwest corner.
  beginWallSection(-125, -208, { start: 3.06, drop: 43, tiltZ: 0.35 }).userData.landmark = 'antonia';
  box(limestone, -125, 11.6, -208, 55, 23.2, 59);
  box(brightStone, -125, 23.5, -208, 57, 1.1, 61);
  for (const [x, z, height] of [[-146, -230, 30], [-104, -230, 30], [-146, -185, 30], [-104, -185, 37]]) {
    box(limestone, x, height / 2, z, 13.5, height, 13.5);
    box(brightStone, x, height, z, 14.7, 1, 14.7);
    for (const edge of [-1, 1]) {
      for (let step = -4.7; step <= 5; step += 3.15) {
        box(brightStone, x + step, height + 1.15, z + edge * 6.65, 1.55, 1.9, 1.45);
        box(brightStone, x + edge * 6.65, height + 1.15, z + step, 1.45, 1.9, 1.55);
      }
    }
  }

  // Small figures provide a reference for scale.
  resumeCourt();
  const robeMaterials = cloth.map(color => material(color));
  function person(x, ground, z) {
    const size = 0.9 + random() * 0.23;
    const color = robeMaterials[Math.floor(random() * robeMaterials.length)];
    part(tunic, color, x, ground + 0.7 * size, z, size, size, size);
    part(head, skin, x, ground + 1.48 * size, z, size, size, size);
  }
  [
    [68, 3.46, -46], [68.9, 3.46, -48], [51, 3.46, -34], [49.5, 3.46, -32],
    [26, 3.46, -22], [31, 3.46, -53], [15, 5.0, -33], [-1, 6.9, -40],
    [-12, 6.9, -47], [-29, 6.9, -52], [97, 0.34, -31], [108, 0.13, -42],
  ].forEach(([x, y, z]) => person(x, y, z));
  for (let i = 0; i < 44; i++) {
    const x = (random() - 0.5) * 212;
    const z = 28 + random() * 172;
    person(x, 0.21, z);
  }

  flushParts();

  const scene = new THREE.Scene();
  scene.name = 'herodian';
  scene.userData = { landmark: 'second-temple', reconstruction: true };
  group.name = 'court';
  enclosures.name = 'enclosures';
  hallPivot.name = 'sanctuary';
  for (const { pivot, ...motion } of wallSections) pivot.userData.motion = motion;
  scene.add(group, enclosures);
  return scene;
}
