import * as THREE from 'three';
import { qibliSite, rockShrineSite, templeMountDeckY } from './site-plan.js';

const { x: shrineX, z: shrineZ } = rockShrineSite;

import { loadScenes } from './landmark.js';

async function loadShrine() {
  let scene;
  await loadScenes('dome-of-the-rock', undefined, get => { scene = get('umayyad'); })();
  return scene;
}

export async function createDome(builder, createPeople) {
  function buildLayer(parent, bottom, top, start, finish, normal) {
    const layer = new THREE.Group();
    parent.add(layer);
    sections.push({ layer, bottom, top, start, finish, normal });
    builder.use(layer);
  }
  const group = await loadShrine();
  const sections = group.children.filter(child => child.userData.reveal).map(layer => ({ layer, ...layer.userData.reveal }));
  const scaffolds = group.getObjectByName('scaffold');
  function buildInPlace({ layer, bottom, top, start, finish, normal = new THREE.Vector3(0, -1, 0) }) {
    layer.updateWorldMatrix(true, false);
    const frame = layer.matrixWorld.clone();
    const plane = new THREE.Plane();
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
      mesh.renderOrder = 0;
    });
    return {
      start,
      finish,
      reveal(progress) {
        layer.visible = progress > 0;
        // The renderer clips in world space. Keep the reveal aligned to the building.
        plane.set(normal, THREE.MathUtils.lerp(bottom, top, progress)).applyMatrix4(frame);
      },
    };
  }
  const aqsa = new THREE.Group();
  aqsa.name = 'Umayyad Al-Aqsa';
  aqsa.position.set(qibliSite.x, templeMountDeckY - 0.01, qibliSite.z);
  aqsa.rotation.y = qibliSite.heading;
  group.add(aqsa);
  const mosqueCrew = createAqsa(builder, createPeople, buildLayer.bind(null, aqsa));
  aqsa.add(mosqueCrew.group);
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
  group.add(builders.group, scaffoldCrew.group);

  function reset() {
    for (const layer of buildLayers) layer.reveal(1);
    scaffold.reveal(0);
    builders.group.visible = false;
    scaffoldCrew.group.visible = false;
    mosqueCrew.group.visible = true;
    mosqueCrew.update(1, 0, false);
  }

  return { group, aqsa, buildLayers, scaffold, builders, scaffoldCrew, mosqueCrew, shrineX, shrineZ, reset };
}

function createAqsa(builder, createPeople, buildLayer) {
  const { material, box, column, part, solid, cylinder, flushParts, limestone, ashlar, scaffoldWood } = builder;
  const mosqueNorth = -32;
  const mosqueSouth = 32;
  const mosqueWidth = 66;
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
  box(ashlar, 0, floor / 2, 0, mosqueWidth + 0.6, floor, length);
  box(limestone, 0, 0.18, mosqueNorth - 1.3, mosqueWidth + 1, 0.36, 2.65);
  box(paleStone, 0, 0.49, mosqueNorth - 0.67, mosqueWidth + 0.8, 0.34, 1.34);
  flushParts();

  buildLayer(floor, 15.05, 8.95, 11.18);
  const wallHeight = eaves - floor;
  for (const x of [-mosqueWidth / 2, mosqueWidth / 2]) {
    for (let row = 0; row < 6; row++) {
      const blocks = row % 2 ? 11 : 12;
      const span = length / blocks;
      for (let i = 0; i < blocks; i++) {
        box(limestone, x, floor + (row + 0.5) * wallHeight / 6, mosqueNorth + (i + 0.5) * span,
          0.93, wallHeight / 6 - 0.026, span - 0.043, 0, 0.86 + ((i * 7 + row * 11) % 13) / 90);
      }
    }
    box(paleStone, x, eaves - 0.12, 0, 1.24, 0.27, length + 0.25);
  }
  box(limestone, 0, floor + wallHeight / 2, mosqueSouth - 0.56, mosqueWidth, wallHeight, 1.13);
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
      paleStone, 0, floor, mosqueNorth);
  }
  for (const x of [-26.5, -20.25, -14, -7.6, 7.6, 14, 20.25, 26.5]) {
    const height = Math.abs(x) === naveHalfWidth ? naveEaves - floor : eaves - floor + 0.55;
    for (let z = mosqueNorth + 6.5; z < mosqueSouth - 3; z += 7.6) {
      column(x, floor, z, height, 1.05);
    }
  }
  // A taller central nave with a clerestory and stone gables.
  for (const side of [-1, 1]) {
    box(limestone, side * naveHalfWidth, eaves + 0.28, 0, 0.95, 0.65, length);
    box(paleStone, side * naveHalfWidth, naveEaves - 0.25, 0, 1.08, 0.53, length);
    for (let z = mosqueNorth + 3.6; z < mosqueSouth; z += 5.4) {
      box(limestone, side * naveHalfWidth, 10.26, z, 0.95, 2.55, 3.85);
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
  for (const z of [mosqueNorth, mosqueSouth - 1.1]) solid(gableGeometry, paleStone, 0, eaves, z);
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
      part(naveRafter, scaffoldWood, side * naveHalfWidth / 2, naveEaves + naveRise / 2, z, 1, 1, 1);
      part(aisleRafter, scaffoldWood, side * (naveHalfWidth + roofRun / 2), eaves + aisleRise / 2, z, 1, 1, 1);
      if (side === 1) box(scaffoldWood, 0, naveEaves, z, naveHalfWidth * 2 + 0.5, 0.29, 0.36);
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
    const naveX = side * (naveHalfWidth + 0.48) / 2;
    const aisleX = side * (naveHalfWidth + roofRun / 2);
    const naveY = naveEaves + naveRise * 0.5 + 0.25;
    const aisleY = eaves + aisleRise * 0.5 + 0.23;
    part(naveSheet, aisleRoof, naveX, naveY, 0, 1, 1, 1);
    part(aisleSheet, aisleRoof, aisleX, aisleY, 0, 1, 1, 1);
    for (let z = mosqueNorth; z <= mosqueSouth; z += 2.1) {
      part(naveSeam, seam, naveX, naveY + 0.1, z, 1, 1, 1);
      part(aisleSeam, seam, aisleX, aisleY + 0.1, z, 1, 1, 1);
    }
  }
  box(seam, 0, naveEaves + naveRise + 0.41, 0, 0.26, 0.2, length + 1);
  flushParts();

  // A restrained dome above the southern end of the nave is interpretive.
  buildLayer(12.9, 23.25, 13.02, 14.72);
  const domeZ = mosqueSouth - 11;
  solid(new THREE.CylinderGeometry(6.15, 6.15, 3.8, 8), paleStone, 0, 14.8, domeZ, Math.PI / 8);
  cylinder(seam, 0, 16.72, domeZ, 12.42, 0.32);
  const profile = Array.from({ length: 20 }, (_, i) => {
    const angle = i / 19 * Math.PI / 2;
    return new THREE.Vector2(6.07 * Math.cos(angle), 5.38 * Math.sin(angle));
  });
  solid(new THREE.LatheGeometry(profile, 40), domeRoof, 0, 16.86, domeZ);
  cylinder(seam, 0, 22.56, domeZ, 0.34, 0.91);
  flushParts();

  return createPeople(Array.from({ length: 24 }, (_, i) => {
    const side = i < 12 ? -1 : 1;
    const rank = Math.floor((i % 12) / 4);
    const file = i % 4;
    const x = side * (9.5 + file * 5.45 + rank * 1.15);
    const z = mosqueNorth - 3.1 - rank * 3;
    return {
      start: [x + side * (7 + rank * 2.6), 0.01, z - 17 - file * 2.15],
      stop: [x, 0.01, z],
      delay: (i % 8) * 0.047,
      cargo: i % 3 ? 'stone' : 'timber',
    };
  }), false);
}
