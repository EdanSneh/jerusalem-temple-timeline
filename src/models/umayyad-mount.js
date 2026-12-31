import * as THREE from 'three';
import { siteAxis as shrineZ } from '../core/background.js';
import { isOnTempleMount } from './site-plan.js';

const shrineX = -56;
const mosqueX = -28.6;
const mosqueNorth = 133;
const mosqueSouth = 197;
const mosqueZ = (mosqueNorth + mosqueSouth) / 2;
const mosqueWidth = 66;
export { shrineX, mosqueX, mosqueZ };

export function createDome(builder, createPeople) {
  const { use, material, random, slab, box, pave, part, column, cylinder, boxBetween, solid, flushParts,
    unitBox, fragment, head, marble, mosaicGold, scaffoldWood } = builder;
  const group = new THREE.Group();
  use(group);
  // The Umayyad shrine: a low octagon and ambulatory roof around a circular drum.
  const paleMarble = material(0xefe3cb);
  const mosaicGreen = material(0x41645b);
  const mosaicTeal = material(0x597f71);
  const windowShade = material(0x253d39);
  const bronzeRoof = material(0x997341, 0.53, 0.33);
  const roofSeam = material(0xbc995b, 0.62, 0.25);
  const ambulatoryRoof = material(0x7e8272);
  const rope = material(0xcab380);
  const centerStone = material(0xaaa08a);
  const archShape = new THREE.Shape();
  archShape.moveTo(-0.5, 0);
  archShape.lineTo(0.5, 0);
  archShape.lineTo(0.5, 0.74);
  archShape.absarc(0, 0.74, 0.5, 0, Math.PI, false);
  archShape.closePath();
  const archGeometry = new THREE.ShapeGeometry(archShape, 12);
  const sections = [];
  function buildLayer(bottom, top, start, finish, normal) {
    const layer = new THREE.Group();
    group.add(layer);
    sections.push({ layer, bottom, top, start, finish, normal });
    use(layer);
  }
  function buildInPlace({ layer, bottom, top, start, finish, normal = new THREE.Vector3(0, -1, 0) }) {
    const plane = new THREE.Plane(normal, top);
    const materials = new Map();
    layer.traverse(mesh => {
      if (!mesh.isMesh) return;
      const surface = mesh.material;
      if (!materials.has(surface)) {
        const clipped = surface.clone();
        clipped.clippingPlanes = [plane];
        clipped.clipShadows = true;
        materials.set(surface, clipped);
      }
      mesh.material = materials.get(surface);
    });
    return {
      start,
      finish,
      reveal(progress) {
        layer.visible = progress > 0;
        plane.constant = THREE.MathUtils.lerp(bottom, top, progress);
      },
    };
  }
  function octagon(radius) {
    return Array.from({ length: 8 }, (_, i) => {
      const angle = (i + 0.5) * Math.PI / 4;
      return [shrineX + radius * Math.cos(angle), shrineZ + radius * Math.sin(angle)];
    });
  }

  // Work paths and worn patches lie on top of the shared esplanade.
  const slabWidth = 8.6;
  const slabDepth = 6.4;
  function layStone(x, z) {
    const workApron = x > -43 && x < 8 && z > -25 && z < 13;
    const mosqueFootprint = Math.abs(x - mosqueX) < mosqueWidth / 2 && z > mosqueNorth && z < mosqueSouth;
    if (workApron || mosqueFootprint) return false;
    for (const dx of [-slabWidth / 2, slabWidth / 2]) {
      for (const dz of [-slabDepth / 2, slabDepth / 2]) {
        if (!isOnTempleMount(x + dx, z + dz)) return false;
      }
    }
    const atShrine = Math.hypot(x - shrineX, z - shrineZ) < 47;
    const onPath = Math.abs(z - shrineZ) < 12 || Math.abs(x - shrineX) < 9;
    const weathering = Math.sin(x * 0.28 + z * 0.19) * Math.cos(z * 0.31 - x * 0.08);
    return atShrine || onPath || weathering > -0.24;
  }
  pave(-127, 122, -196, 215, 0.085, {
    width: slabWidth,
    depth: slabDepth,
    gap: 0.26,
    surface: material(0xc6b193),
    keep: layStone,
    tint: (x, z) => 0.78 + 0.22 * (Math.sin(x * 0.58 + z * 0.71) + 1) / 2,
  });
  for (let i = 0; i < 22; i++) {
    const x = -21 + random() * 20;
    const z = -18 + random() * 12;
    box(i % 3 ? marble : scaffoldWood, x, 0.47, z, 1.2 + random() * 2.8, 0.75, 0.7, random());
  }
  flushParts();

  buildLayer(0, 5.1, 0.63, 1.42);
  for (let step = 0; step < 4; step++) {
    slab(octagon(31.4 - step * 0.75), (step + 1) * 0.55, 0.56, step % 2 ? marble : paleMarble);
  }
  part(fragment, centerStone, shrineX, 2.2, shrineZ, 13.5, 3.5, 10.2, 0.2);
  flushParts();

  buildLayer(2.2, 15.45, 1.44, 3.16);
  const outline = octagon(29);
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % 8];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const length = Math.hypot(dx, dz);
    const nx = dz / length;
    const nz = -dx / length;
    const facing = Math.atan2(nx, nz);
    function edge(t, offset = 0) {
      return [a[0] + dx * t + nx * offset, a[1] + dz * t + nz * offset];
    }
    function band(start, end, y, h, depth, surface, offset = 0) {
      boxBetween(surface, edge(start, offset), edge(end, offset), y, h, depth);
    }
    const doorway = i % 2 === 1;
    if (doorway) {
      for (const [start, end] of [[0, 0.39], [0.61, 1]]) {
        band(start, end, 4.85, 5.3, 1.45, marble);
      }
      const [x, z] = edge(0.5, 0.2);
      part(archGeometry, windowShade, x, 2.24, z, 4.75, 3.4, 1, facing);
      for (const t of [0.378, 0.622]) {
        const [px, pz] = edge(t, 0.24);
        column(px, 2.2, pz, 5.2, 0.84);
      }
      band(0.35, 0.65, 7.1, 0.72, 2.5, roofSeam, 0.62);
      band(0.34, 0.66, 7.6, 0.28, 2.65, paleMarble, 0.6);
    } else {
      band(0, 1, 4.85, 5.3, 1.45, marble);
    }
    band(0, 1, 9.4, 4.3, 1.45, mosaicGreen);
    band(0, 1, 7.72, 0.25, 1.68, mosaicGold);
    band(0, 1, 11.61, 0.28, 1.7, mosaicGold);
    band(0, 1, 12.05, 0.66, 1.95, paleMarble);
    for (let bay = 0; bay < 5; bay++) {
      const t = (bay + 0.5) / 5;
      const [wx, wz] = edge(t, 0.75);
      part(archGeometry, mosaicGold, wx, 8.38, wz, 2.2, 2.08, 1, facing);
      const [ix, iz] = edge(t, 0.765);
      part(archGeometry, windowShade, ix, 8.53, iz, 1.68, 1.8, 1, facing);
      for (const offset of [-0.61, 0.61]) {
        const [ox, oz] = edge(t + offset / length, 0.79);
        box(mosaicTeal, ox, 9.34, oz, 0.15, 1.38, 0.16, facing);
      }
      const [jx, jz] = edge(t + 0.1, 0.75);
      part(unitBox, mosaicGold, jx, 10.16, jz, 0.56, 2.5, 0.065, facing);
      const [kx, kz] = edge(t + 0.09, 0.779);
      part(archGeometry, mosaicTeal, kx, 8.1, kz, 0.95, 0.78, 1, facing);
    }
  });
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    column(shrineX + 10.45 * Math.sin(angle), 2.2, shrineZ + 10.45 * Math.cos(angle), 13.1, 0.92);
  }
  flushParts();

  // The ambulatory roof spans the finished walls and inner supports.
  buildLayer(11.95, 16.2, 3.18, 4.09);
  solid(new THREE.CylinderGeometry(12.2, 29.15, 4.1, 8), ambulatoryRoof, shrineX, 14.05, shrineZ, Math.PI / 8);
  buildLayer(15.16, 23.93, 3.94, 5.17);
  solid(new THREE.CylinderGeometry(11.25, 11.25, 8.4, 64), mosaicGreen, shrineX, 19.45, shrineZ);
  cylinder(mosaicGold, shrineX, 16.57, shrineZ, 22.75, 0.53);
  cylinder(paleMarble, shrineX, 23.06, shrineZ, 23.05, 0.45);
  cylinder(mosaicGold, shrineX, 23.63, shrineZ, 23.42, 0.48);
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    const x = Math.sin(angle);
    const z = Math.cos(angle);
    part(archGeometry, mosaicGold, shrineX + x * 11.24, 17.08, shrineZ + z * 11.24, 2.3, 3.75, 1, angle);
    part(archGeometry, windowShade, shrineX + x * 11.28, 17.31, shrineZ + z * 11.28, 1.76, 3.36, 1, angle);
  }
  flushParts();

  // The frame rises from the completed drum before it receives its covering.
  buildLayer(23.8, 36.55, 5.18, 6.45);
  const domeProfile = Array.from({ length: 24 }, (_, i) => {
    const angle = i / 23 * Math.PI / 2;
    return new THREE.Vector2(11.72 * Math.cos(angle), 12.6 * Math.sin(angle));
  });
  for (let rib = 0; rib < 24; rib++) {
    const angle = rib * Math.PI / 12;
    const line = domeProfile.map(({ x, y }) => new THREE.Vector3(
      (x + 0.015) * Math.sin(angle), y, (x + 0.015) * Math.cos(angle)));
    solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 20, 0.055, 4, false),
      roofSeam, shrineX, 23.84, shrineZ);
  }
  buildLayer(23.8, 38.8, 6.06, 7.92);
  solid(new THREE.LatheGeometry(domeProfile, 80), bronzeRoof, shrineX, 23.84, shrineZ);
  cylinder(roofSeam, shrineX, 36.56, shrineZ, 1.2, 0.56);
  cylinder(roofSeam, shrineX, 37.35, shrineZ, 0.22, 1.42);
  part(head, roofSeam, shrineX, 38.05, shrineZ, 2, 2, 2);
  flushParts();

  const scaffolds = new THREE.Group();
  group.add(scaffolds);
  use(scaffolds);
  function timberBetween(ax, ay, az, bx, by, bz, width) {
    const start = new THREE.Vector3(ax, ay, az);
    const end = new THREE.Vector3(bx, by, bz);
    const beam = new THREE.Mesh(unitBox, scaffoldWood);
    const direction = end.clone().sub(start);
    beam.position.copy(start).lerp(end, 0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    beam.scale.set(width, direction.length(), width);
    beam.castShadow = beam.receiveShadow = true;
    scaffolds.add(beam);
  }
  for (const z of [-17, -11, -5]) {
    for (const x of [-40, -36]) {
      box(scaffoldWood, x, 7.5, z, 0.37, 14.7, 0.37);
      for (const y of [4.0, 8.2, 12.1]) box(rope, x, y, z, 0.52, 0.18, 0.52);
    }
    for (const y of [4.0, 8.2, 12.1]) box(scaffoldWood, -38, y, z, 4.7, 0.24, 0.48);
  }
  for (const y of [4.22, 8.42, 12.32]) {
    for (const x of [-39.5, -38.5, -37.5, -36.5]) box(scaffoldWood, x, y, -11, 0.8, 0.23, 13.5);
  }
  for (const z of [-17, -11]) {
    timberBetween(-36, 0.5, z, -36, 8.2, z + 6, 0.22);
    timberBetween(-36, 8.2, z, -36, 14.6, z + 6, 0.22);
  }
  timberBetween(-33.5, 0.2, -4.5, -35.5, 8.4, -4.5, 0.18);
  timberBetween(-33.5, 0.2, -5.5, -35.5, 8.4, -5.5, 0.18);
  for (let i = 0; i < 15; i++) box(scaffoldWood, -33.6 - i * 0.13, 0.45 + i * 0.54, -5, 0.22, 0.16, 1.18);
  box(scaffoldWood, -34.95, 4.22, -5, 2.8, 0.23, 1.55);
  flushParts();
  scaffolds.position.set(2.6, 0, 0.8);
  const mosqueCrew = createAqsa(builder, createPeople, buildLayer);
  const buildLayers = sections.map(buildInPlace);
  const scaffold = buildInPlace({ layer: scaffolds, bottom: 0.14, top: 15, start: 1.13, finish: 2.26 });

  const builders = createPeople(Array.from({ length: 30 }, (_, i) => {
    const angle = 0.05 + i * 0.205;
    const radius = 32.6 + (i % 4) * 2.7;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const approach = radius + 7 + (i % 5) * 1.1;
    return {
      start: [shrineX + x * approach, 0.06, shrineZ + z * approach],
      stop: [shrineX + x * radius, 0.06, shrineZ + z * radius],
      delay: (i % 10) * 0.048, cargo: i % 3 ? 'stone' : 'timber',
    };
  }), false);
  const scaffoldCrew = createPeople(Array.from({ length: 3 }, (_, i) => ({
    start: [-26.8 + i * 0.8, 0.06, -4.2 + i * 1.35],
    via: [
      { at: 0.22, position: [-30.92, 0.2, -4.2] },
      { at: 0.64, position: [-31.92, 4.32, -4.2] },
      { at: 0.78, position: [-35.1, 4.33, -4.75] },
    ],
    stop: [-36.4, 4.33, -8.1 - i * 2.65],
    delay: i * 0.15,
  })), false);
  group.add(builders.group, scaffoldCrew.group, mosqueCrew.group);

  function reset() {
    for (const layer of buildLayers) layer.reveal(1);
    scaffold.reveal(0);
    builders.group.visible = false;
    scaffoldCrew.group.visible = false;
    mosqueCrew.group.visible = true;
    mosqueCrew.update(1, 0, false);
  }

  return { group, buildLayers, scaffold, builders, scaffoldCrew, mosqueCrew, shrineX, shrineZ, reset };
}

function createAqsa(builder, createPeople, buildLayer) {
  const { material, box, column, part, solid, cylinder, flushParts, limestone, ashlar, scaffoldWood } = builder;
  const length = mosqueSouth - mosqueNorth;
  const floor = 0.66;
  const eaves = 8.6;
  const naveEaves = 12;
  const naveHalfWidth = 7.6;
  const naveRise = 3.05;
  const aisleRoof = material(0x686b65, 0.73, 0.15);
  const domeRoof = material(0x707876, 0.54, 0.31);
  const seam = material(0x4d514b);
  const paleStone = material(0xcfb98e);

  // A broad columned prayer hall at the southern edge of the platform.
  buildLayer(0, floor, 8.1, 8.92);
  box(ashlar, mosqueX, floor / 2, mosqueZ, mosqueWidth + 0.6, floor, length);
  box(limestone, mosqueX, 0.18, mosqueNorth - 1.3, mosqueWidth + 1, 0.36, 2.65);
  box(paleStone, mosqueX, 0.49, mosqueNorth - 0.67, mosqueWidth + 0.8, 0.34, 1.34);
  flushParts();

  buildLayer(floor, 15.05, 8.95, 11.18);
  const wallHeight = eaves - floor;
  for (const x of [mosqueX - mosqueWidth / 2, mosqueX + mosqueWidth / 2]) {
    for (let row = 0; row < 6; row++) {
      const blocks = row % 2 ? 11 : 12;
      const span = length / blocks;
      for (let i = 0; i < blocks; i++) {
        box(limestone, x, floor + (row + 0.5) * wallHeight / 6, mosqueNorth + (i + 0.5) * span,
          0.93, wallHeight / 6 - 0.026, span - 0.043, 0, 0.86 + ((i * 7 + row * 11) % 13) / 90);
      }
    }
    box(paleStone, x, eaves - 0.12, mosqueZ, 1.24, 0.27, length + 0.25);
  }
  box(limestone, mosqueX, floor + wallHeight / 2, mosqueSouth - 0.56, mosqueWidth, wallHeight, 1.13);
  const bays = [[-33, -26.5], [-26.5, -20.25], [-20.25, -14], [-14, -7.6],
    [-7.6, 7.6], [7.6, 14], [14, 20.25], [20.25, 26.5], [26.5, 33]];
  for (const [left, right] of bays) {
    const mid = (left + right) / 2;
    const halfOpening = left < 0 && right > 0 ? 4.05 : 1.98;
    const spring = left < 0 && right > 0 ? 3.23 : 2.96;
    const arch = new THREE.Shape();
    arch.moveTo(left, 0);
    arch.lineTo(mid - halfOpening, 0);
    arch.lineTo(mid - halfOpening, spring);
    arch.absarc(mid, spring, halfOpening, Math.PI, 0, true);
    arch.lineTo(mid + halfOpening, 0);
    arch.lineTo(right, 0);
    arch.lineTo(right, wallHeight);
    arch.lineTo(left, wallHeight);
    arch.closePath();
    solid(new THREE.ExtrudeGeometry(arch, { depth: 1.35, bevelEnabled: false, curveSegments: 12 }),
      paleStone, mosqueX, floor, mosqueNorth);
  }
  for (const x of [-26.5, -20.25, -14, -7.6, 7.6, 14, 20.25, 26.5]) {
    const height = Math.abs(x) === naveHalfWidth ? naveEaves - floor : eaves - floor + 0.55;
    for (let z = mosqueNorth + 6.5; z < mosqueSouth - 3; z += 7.6) {
      column(mosqueX + x, floor, z, height, 1.05);
    }
  }
  // A taller central nave with a clerestory and stone gables.
  for (const side of [-1, 1]) {
    box(limestone, mosqueX + side * naveHalfWidth, eaves + 0.28, mosqueZ, 0.95, 0.65, length);
    box(paleStone, mosqueX + side * naveHalfWidth, naveEaves - 0.25, mosqueZ, 1.08, 0.53, length);
    for (let z = mosqueNorth + 3.6; z < mosqueSouth; z += 5.4) {
      box(limestone, mosqueX + side * naveHalfWidth, 10.26, z, 0.95, 2.55, 3.85);
    }
  }
  const gable = new THREE.Shape();
  gable.moveTo(-naveHalfWidth, 0);
  gable.lineTo(naveHalfWidth, 0);
  gable.lineTo(naveHalfWidth, naveEaves - eaves);
  gable.lineTo(0, naveEaves + naveRise - eaves);
  gable.lineTo(-naveHalfWidth, naveEaves - eaves);
  gable.closePath();
  const gableGeometry = new THREE.ExtrudeGeometry(gable, { depth: 1.1, bevelEnabled: false });
  for (const z of [mosqueNorth, mosqueSouth - 1.1]) solid(gableGeometry, paleStone, mosqueX, eaves, z);
  flushParts();

  // The timber frame is seated on the finished supports before roofing starts.
  const roofRun = mosqueWidth / 2 - naveHalfWidth + 0.52;
  const aisleRise = 1.02;
  function slopedPiece(run, rise, thickness, depth, side) {
    return new THREE.BoxGeometry(Math.hypot(run, rise), thickness, depth)
      .rotateZ(-side * Math.atan2(rise, run));
  }

  buildLayer(eaves - 0.18, 15.3, 11.18, 12.23);
  for (const side of [-1, 1]) {
    const naveRafter = slopedPiece(naveHalfWidth, naveRise, 0.29, 0.38, side);
    const aisleRafter = slopedPiece(roofRun, aisleRise, 0.22, 0.33, side);
    for (let z = mosqueNorth + 2; z < mosqueSouth; z += 3.8) {
      part(naveRafter, scaffoldWood, mosqueX + side * naveHalfWidth / 2, naveEaves + naveRise / 2, z, 1, 1, 1);
      part(aisleRafter, scaffoldWood, mosqueX + side * (naveHalfWidth + roofRun / 2), eaves + aisleRise / 2, z, 1, 1, 1);
      if (side === 1) box(scaffoldWood, mosqueX, naveEaves, z, naveHalfWidth * 2 + 0.5, 0.29, 0.36);
    }
  }
  flushParts();

  // The covering advances along the roof, leaving the rafters visible ahead of it.
  buildLayer(-mosqueSouth - 0.5, -mosqueNorth + 0.55, 12.23, 13.74, new THREE.Vector3(0, 0, 1));
  for (const side of [-1, 1]) {
    const naveSheet = slopedPiece(naveHalfWidth + 0.48, naveRise + 0.195, 0.23, length + 1, side);
    const aisleSheet = slopedPiece(roofRun, aisleRise, 0.23, length + 1, side);
    const naveSeam = slopedPiece(naveHalfWidth + 0.48, naveRise + 0.195, 0.065, 0.09, side);
    const aisleSeam = slopedPiece(roofRun, aisleRise, 0.065, 0.09, side);
    const naveX = mosqueX + side * (naveHalfWidth + 0.48) / 2;
    const aisleX = mosqueX + side * (naveHalfWidth + roofRun / 2);
    const naveY = naveEaves + naveRise * 0.5 + 0.25;
    const aisleY = eaves + aisleRise * 0.5 + 0.23;
    part(naveSheet, aisleRoof, naveX, naveY, mosqueZ, 1, 1, 1);
    part(aisleSheet, aisleRoof, aisleX, aisleY, mosqueZ, 1, 1, 1);
    for (let z = mosqueNorth; z <= mosqueSouth; z += 2.1) {
      part(naveSeam, seam, naveX, naveY + 0.1, z, 1, 1, 1);
      part(aisleSeam, seam, aisleX, aisleY + 0.1, z, 1, 1, 1);
    }
  }
  box(seam, mosqueX, naveEaves + naveRise + 0.41, mosqueZ, 0.26, 0.2, length + 1);
  flushParts();

  // A restrained dome above the southern end of the nave is interpretive.
  buildLayer(12.9, 23.25, 13.02, 14.72);
  const domeZ = mosqueSouth - 11;
  solid(new THREE.CylinderGeometry(6.15, 6.15, 3.8, 8), paleStone, mosqueX, 14.8, domeZ, Math.PI / 8);
  cylinder(seam, mosqueX, 16.72, domeZ, 12.42, 0.32);
  const profile = Array.from({ length: 20 }, (_, i) => {
    const angle = i / 19 * Math.PI / 2;
    return new THREE.Vector2(6.07 * Math.cos(angle), 5.38 * Math.sin(angle));
  });
  solid(new THREE.LatheGeometry(profile, 40), domeRoof, mosqueX, 16.86, domeZ);
  cylinder(seam, mosqueX, 22.56, domeZ, 0.34, 0.91);
  flushParts();

  return createPeople(Array.from({ length: 24 }, (_, i) => {
    const side = i < 12 ? -1 : 1;
    const rank = Math.floor((i % 12) / 4);
    const file = i % 4;
    const x = mosqueX + side * (9.5 + file * 5.45 + rank * 1.15);
    const z = mosqueNorth - 3.1 - rank * 3;
    return {
      start: [x + side * (7 + rank * 2.6), 0.175, z - 17 - file * 2.15],
      stop: [x, 0.175, z],
      delay: (i % 8) * 0.047,
      cargo: i % 3 ? 'stone' : 'timber',
    };
  }), false);
}
