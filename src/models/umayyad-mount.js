import * as THREE from 'three';
import { qibliSite, rockShrineSite, templeMountDeckY } from './site-plan.js';

const { x: shrineX, z: shrineZ } = rockShrineSite;

import { loadScenes } from './landmark.js';

async function loadBuilding(id) {
  let scene;
  await loadScenes(id, undefined, get => { scene = get('umayyad'); })();
  return scene;
}

export async function createDome(createPeople) {
  const [group, aqsa] = await Promise.all([loadBuilding('dome-of-the-rock'), loadBuilding('al-aqsa')]);
  const sections = [...group.children, ...aqsa.children].filter(child => child.userData.reveal).map(layer => {
    const { normal, ...timing } = layer.userData.reveal;
    return { layer, ...timing, normal: normal && new THREE.Vector3(...normal) };
  });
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
  aqsa.name = 'Umayyad Al-Aqsa';
  aqsa.position.set(qibliSite.x, templeMountDeckY - 0.01, qibliSite.z);
  aqsa.rotation.y = qibliSite.heading;
  group.add(aqsa);
  const mosqueCrew = createMosqueCrew(createPeople);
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

function createMosqueCrew(createPeople) {
  const mosqueNorth = -32;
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
