import * as THREE from 'three';
import { ease } from '../../core/motion.js';

export function createPeopleBuilder({ material, unitBox, tunic, skin, marble, mosaicGold, scaffoldWood }) {
  // Actors share one mesh per body part. Their poses use the same world coordinates as the architecture.
  const actorsPose = new THREE.Object3D();
  const actorPalette = {
    red: material(0x9c4234), steel: material(0xadae9f, 0.57, 0.25), leather: material(0x604539),
    ivory: material(0xe5d6b8),
  };
  const actorBody = new THREE.CylinderGeometry(0.295, 0.42, 1, 8);
  const actorHead = new THREE.SphereGeometry(0.205, 8, 6);
  const spearPoint = new THREE.ConeGeometry(0.5, 1, 4);

  function people(positions, roman) {
    const group = new THREE.Group();
    const routes = positions.map(({ start, via = [], stop, ...actions }) => ({
      ...actions,
      steps: [{ at: 0, position: start }, ...via, { at: 1, position: stop }],
    }));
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
    const meshes = Object.fromEntries(common.map(([name, geometry, surface]) => {
      const mesh = new THREE.InstancedMesh(geometry, surface, positions.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return [name, mesh];
    }));
    if (!roman) positions.forEach((_, i) => {
      const color = new THREE.Color([0xb48049, 0xc9b690, 0x71917e, 0x7d8caa, 0xd0b99b][i % 5]);
      meshes.torso.setColorAt(i, color);
      meshes.skirt.setColorAt(i, color);
      meshes.hat.setColorAt(i, new THREE.Color(i % 3 ? 0xe0cba9 : 0x899b93));
    });

    function update(progress, time, moving) {
      routes.forEach(({ steps, delay, cargo, strike, retreat, fallback }, i) => {
        const fallingBack = retreat ? (moving ? ease(retreat[0], retreat[1], time) : 1) : 0;
        const walking = Math.min(1, Math.max(0, (progress - delay) / (1 - delay)));
        const next = steps.findIndex(step => step.at >= walking && step.at > 0);
        const { at: startAt, position: start } = steps[next - 1];
        const { at: endAt, position: stop } = steps[next];
        const stepProgress = (walking - startAt) / (endAt - startAt);
        const walk = moving && ((walking > 0 && walking < 1) || (fallingBack > 0 && fallingBack < 1));
        const climbing = walk && Math.abs(stop[1] - start[1]) > Math.hypot(stop[0] - start[0], stop[2] - start[2]);
        const phase = time * (roman ? 13 : 10) + i * 1.52;
        const handling = moving && !roman && cargo && walking > 0.76;
        const handlingLift = handling ? Math.sin(time * 5.5 + i) * 0.075 : 0;
        const stride = walk ? Math.sin(phase) * 0.53 : 0;
        const bob = walk ? Math.cos(phase * 2) * 0.045 : 0;
        let x = THREE.MathUtils.lerp(start[0], stop[0], stepProgress);
        let y = THREE.MathUtils.lerp(start[1], stop[1], stepProgress);
        let z = THREE.MathUtils.lerp(start[2], stop[2], stepProgress);
        if (fallingBack) {
          x = THREE.MathUtils.lerp(x, fallback[0], fallingBack);
          y = THREE.MathUtils.lerp(y, fallback[1], fallingBack);
          z = THREE.MathUtils.lerp(z, fallback[2], fallingBack);
        }
        const angle = Math.atan2(stop[0] - start[0], stop[2] - start[2]);
        const scale = (roman ? 1.58 : 1.37) * (0.9 + (i % 7) * 0.041);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const poised = strike && moving ? ease(strike[0] - 0.24, strike[0] + 0.08, time)
          * (1 - ease(strike[1] - 0.19, strike[1], time)) : 0;
        const thrust = poised ? poised * Math.max(0, Math.sin((time - strike[0]) * 14 - (i % 4) * 0.36)) ** 2 : 0;
        function limb(name, lx, ly, lz, sx, sy, sz, pitch = 0) {
          actorsPose.position.set(x + (lx * cos + lz * sin) * scale,
            y + (ly + bob) * scale, z + (lz * cos - lx * sin) * scale);
          actorsPose.rotation.set(pitch, angle, 0, 'YXZ');
          actorsPose.scale.set(sx * scale, sy * scale, sz * scale);
          actorsPose.updateMatrix();
          meshes[name].setMatrixAt(i, actorsPose.matrix);
        }
        limb('torso', 0, 1.24, 0, 0.83, 0.59, 0.62);
        limb('skirt', 0, 0.86, 0, 0.58, roman ? 0.35 : 0.52, 0.52);
        limb('head', 0, 1.73, 0, 0.98, 0.99, 0.95);
        limb('hat', 0, 1.84, -0.032, 1.19, roman ? 0.67 : 0.53, 1.1);
        limb('leftLeg', -0.135, 0.4, stride * 0.29, 0.19, 0.74, 0.18, stride);
        limb('rightLeg', 0.135, 0.4, -stride * 0.29, 0.19, 0.74, 0.18, -stride);
        if (climbing) {
          limb('leftArm', -0.27, 1.46 + stride * 0.18, 0.31, 0.15, 0.57, 0.18, -1.27);
          limb('rightArm', 0.27, 1.46 - stride * 0.18, 0.31, 0.15, 0.57, 0.18, -1.27);
        } else {
          limb('leftArm', -0.31, 1.17, roman || cargo ? 0.16 : -stride * 0.18, 0.15, 0.57, 0.18,
            roman || cargo ? -0.68 : -stride);
          limb('rightArm', 0.31, 1.17 + handlingLift + poised * 0.16,
            roman ? 0.13 + thrust * 0.43 : cargo ? 0.17 : stride * 0.18, 0.15, 0.57, 0.18,
            roman ? -0.73 - poised * 0.79 : cargo ? -0.7 : stride);
        }
        if (roman) {
          limb('cargo', -0.24, 1.02, 0.32, 0.5, 0.78, 0.14);
          limb('strap', -0.24, 1.02, 0.41, 0.13, 0.13, 0.065);
          const spearPitch = 0.18 + poised * 1.39;
          const gripY = 1.09 + poised * 0.28;
          const gripZ = 0.32 + thrust * 0.62;
          const spearRise = Math.cos(spearPitch);
          const spearReach = Math.sin(spearPitch);
          limb('spear', 0.34, gripY + spearRise * 0.19, gripZ + spearReach * 0.19,
            0.085, 1.65, 0.085, spearPitch);
          limb('spearPoint', 0.34, gripY + spearRise * 1.12, gripZ + spearReach * 1.12,
            0.19, 0.33, 0.19, spearPitch);
        } else if (cargo) {
          const beam = cargo === 'timber';
          limb('cargo', 0.04, 1.08 + handlingLift, 0.39, beam ? 1.24 : 0.55, beam ? 0.14 : 0.28, beam ? 0.14 : 0.39);
          limb('strap', 0, 1.08 + handlingLift, 0.49, beam ? 1.14 : 0.23, 0.055, 0.065);
        } else {
          limb('cargo', 0, 0, 0, 0, 0, 0);
          limb('strap', 0, 0, 0, 0, 0, 0);
        }
      });
      Object.values(meshes).forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; });
    }
    return { group, update };
  }

  return people;
}
