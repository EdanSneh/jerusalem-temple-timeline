import * as THREE from 'three';
import { poseActor } from '../src/models/actors/pose.js';
import { createModelBuilder } from '../src/core/modeling.js';

export function actorScenes(role) {
  const { material, unitBox, tunic, skin, marble, mosaicGold, scaffoldWood } = createModelBuilder();
  const roman = role === 'romans';
  const actorPalette = {
    red: material(0x9c4234), steel: material(0xadae9f, 0.57, 0.25), leather: material(0x604539),
    ivory: material(0xe5d6b8),
  };
  const actorBody = new THREE.CylinderGeometry(0.295, 0.42, 1, 8);
  const actorHead = new THREE.SphereGeometry(0.205, 8, 6);
  const spearPoint = new THREE.ConeGeometry(0.5, 1, 4);

  const common = [
    ['torso', actorBody, roman ? actorPalette.steel : actorPalette.ivory],
    ['skirt', tunic, roman ? actorPalette.red : actorPalette.ivory],
    ['head', actorHead, skin],
    ['hat', actorHead, roman ? actorPalette.steel : actorPalette.ivory],
    ['leftLeg', unitBox, actorPalette.leather], ['rightLeg', unitBox, actorPalette.leather],
    ['leftArm', unitBox, skin], ['rightArm', unitBox, skin],
    ['cargo', unitBox, roman ? actorPalette.red : marble],
    ['strap', unitBox, roman ? mosaicGold : scaffoldWood],
  ];
  if (roman) common.push(['spear', unitBox, scaffoldWood], ['spearPoint', spearPoint, actorPalette.steel]);
  const robes = [0xb48049, 0xc9b690, 0x71917e, 0x7d8caa, 0xd0b99b];
  const hats = [0x899b93, 0xe0cba9, 0xe0cba9];
  return (roman ? [null] : robes).map((robe, index) => {
    const scene = new THREE.Scene();
    scene.name = roman ? 'spearman' : 'worker-' + (index + 1);
    if (!roman) scene.userData = { robe, hats };
    const parts = new Map();
    for (const [name, geometry, surface] of common) {
      const mesh = new THREE.Mesh(geometry, surface);
      mesh.name = name;
      mesh.userData.part = name;
      parts.set(name, mesh);
      scene.add(mesh);
    }
    poseActor((name, x, y, z, width, height, depth, pitch = 0) => {
      const mesh = parts.get(name);
      mesh.position.set(x, y, z);
      mesh.scale.set(width, height, depth);
      mesh.rotation.x = pitch;
    }, { roman, cargo: index % 3 ? 'stone' : 'timber' });
    return scene;
  });
}
