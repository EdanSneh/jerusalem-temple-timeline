import * as THREE from 'three';
import { poseActor } from './pose.js';
import { ease } from '../../core/motion.js';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetURL } from '../../core/asset-url.js';

export async function createPeopleBuilder(loader = new GLTFLoader()) {
  const [workers, romans] = await Promise.all(['workers', 'romans'].map(async role => {
    const { scenes } = await loader.loadAsync(assetURL('./' + role + '.glb', import.meta.url));
    return scenes;
  }));
  // Actors share one mesh per body part. Their poses use the same world coordinates as the architecture.
  const actorsPose = new THREE.Object3D();
  function people(positions, roman) {
    const group = new THREE.Group();
    const routes = positions.map(({ start, via = [], stop, ...actions }) => ({
      ...actions,
      steps: [{ at: 0, position: start }, ...via, { at: 1, position: stop }],
    }));
    const parts = (roman ? romans : workers)[0].children;
    const meshes = Object.fromEntries(parts.map(({ userData: { part: name }, geometry, material }) => {
      const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return [name, mesh];
    }));
    if (!roman) positions.forEach((_, i) => {
      const outfit = workers[i % workers.length].userData;
      meshes.torso.setColorAt(i, new THREE.Color(outfit.robe));
      meshes.skirt.setColorAt(i, new THREE.Color(outfit.robe));
      meshes.hat.setColorAt(i, new THREE.Color(outfit.hats[i % outfit.hats.length]));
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
        poseActor(limb, { roman, cargo, climbing, stride, handlingLift, poised, thrust });
      });
      Object.values(meshes).forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; });
    }
    return { group, update };
  }

  return people;
}
