import * as THREE from 'three';
import { siteAxis as axis } from './background.js';

export function createEffects({ random, fragment, paleRubble }) {
  const effects = new THREE.Group();
  const actorsPose = new THREE.Object3D();
  const flyingMesh = new THREE.InstancedMesh(fragment, paleRubble, 205);
  flyingMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flyingMesh.frustumCulled = false;
  flyingMesh.castShadow = true;
  const flyingStones = Array.from({ length: flyingMesh.count }, (_, i) => {
    const angle = random() * Math.PI * 2;
    const speed = 9 + random() * 30;
    const x = -67 + (random() - 0.5) * 35;
    const z = axis + (random() - 0.5) * 44;
    const size = 0.48 + random() ** 2 * 4.8;
    const item = {
      x, z, y: 13 + random() ** 0.65 * 43, size,
      dx: Math.cos(angle) * speed, dz: Math.sin(angle) * speed,
      kick: random() * 12, turn: angle, throwAt: 1.38 + random() * 0.72,
    };
    flyingMesh.setColorAt(i, new THREE.Color(i % 11 === 0 ? 0x6b5646 : i % 4 === 0 ? 0xc6a476 : 0xead9bd));
    return item;
  });
  effects.add(flyingMesh);

  const cloudGeometry = new THREE.BufferGeometry();
  const cloudCount = 178;
  const cloudPositions = new Float32Array(cloudCount * 3);
  const cloudSizes = new Float32Array(cloudCount);
  const cloudAlpha = new Float32Array(cloudCount);
  cloudGeometry.setAttribute('position', new THREE.BufferAttribute(cloudPositions, 3).setUsage(THREE.DynamicDrawUsage));
  cloudGeometry.setAttribute('diameter', new THREE.BufferAttribute(cloudSizes, 1).setUsage(THREE.DynamicDrawUsage));
  cloudGeometry.setAttribute('opacityAt', new THREE.BufferAttribute(cloudAlpha, 1).setUsage(THREE.DynamicDrawUsage));
  const cloudMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { pixelHeight: { value: 1 }, dustColor: { value: new THREE.Color(0xa48a73) } },
    vertexShader: `
      attribute float diameter;
      attribute float opacityAt;
      uniform float pixelHeight;
      varying float alpha;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main() {
        vec4 atView = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * atView;
        #include <logdepthbuf_vertex>
        gl_PointSize = clamp(diameter * pixelHeight * projectionMatrix[1][1] / max(-atView.z * 2.0, 1.0), 1.0, 190.0);
        alpha = opacityAt;
      }`,
    fragmentShader: `
      uniform vec3 dustColor;
      varying float alpha;
      #include <logdepthbuf_pars_fragment>
      void main() {
        #include <logdepthbuf_fragment>
        float distanceToCenter = length(gl_PointCoord - vec2(0.5));
        float falloff = 1.0 - smoothstep(0.03, 0.5, distanceToCenter);
        gl_FragColor = vec4(dustColor, falloff * falloff * alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dust = new THREE.Points(cloudGeometry, cloudMaterial);
  dust.frustumCulled = false;
  effects.add(dust);
  const dustPuffs = Array.from({ length: cloudCount }, () => {
    const angle = random() * Math.PI * 2;
    const speed = 10 + random() * 27;
    return {
      x: -62 + (random() - 0.5) * 30, z: axis + (random() - 0.5) * 39,
      dx: Math.cos(angle) * speed, dz: Math.sin(angle) * speed,
      y: random() * 14, rise: 4 + random() * 13,
      diameter: 10 + random() * 29, delay: random() * 0.75, opacity: 0.15 + random() * 0.45,
    };
  });

  function scatterStones(t, floorAt) {
    const flightTime = (stone, floor) =>
      (stone.kick + Math.sqrt(stone.kick ** 2 + 76 * Math.max(0, stone.y - floor))) / 38;
    flyingStones.forEach((stone, i) => {
      const age = t - stone.throwAt;
      const clearance = stone.size * 0.38;
      const trial = flightTime(stone, floorAt(stone.x, stone.z) + clearance);
      const landing = flightTime(stone, floorAt(stone.x + trial * stone.dx, stone.z + trial * stone.dz) + clearance);
      const flight = Math.max(0, Math.min(age, landing));
      const x = stone.x + flight * stone.dx;
      const z = stone.z + flight * stone.dz;
      const height = stone.y + flight * stone.kick - 19 * flight ** 2;
      actorsPose.position.set(x, Math.max(floorAt(x, z) + clearance, height), z);
      actorsPose.rotation.set(stone.turn + flight * 2.5, flight * 1.9, stone.turn - flight * 2.1);
      const size = age < 0 ? 0 : stone.size;
      actorsPose.scale.set(size, size * 0.56, size * 0.85);
      actorsPose.updateMatrix();
      flyingMesh.setMatrixAt(i, actorsPose.matrix);
    });
    flyingMesh.instanceMatrix.needsUpdate = true;
  }
  function rollDust(age, strength, centerX = -62, centerZ = axis) {
    dustPuffs.forEach((puff, i) => {
      const time = Math.max(0, age - puff.delay);
      const root = Math.sqrt(time);
      const index = i * 3;
      cloudPositions[index] = puff.x + centerX + 62 + puff.dx * root;
      cloudPositions[index + 1] = 2 + puff.y + puff.rise * root;
      cloudPositions[index + 2] = puff.z + centerZ - axis + puff.dz * root;
      cloudSizes[i] = puff.diameter * (0.33 + root * 0.7);
      cloudAlpha[i] = puff.opacity * strength * Math.min(time * 4, 1) * Math.exp(-time * 0.67);
    });
    Object.values(cloudGeometry.attributes).forEach(attribute => { attribute.needsUpdate = true; });
  }

  function resize(pixelHeight) {
    cloudMaterial.uniforms.pixelHeight.value = pixelHeight;
  }

  return { group: effects, flyingMesh, scatterStones, rollDust, resize };
}
