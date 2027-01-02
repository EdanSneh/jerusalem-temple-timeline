import * as THREE from 'three';
import { footprints } from '../data/jerusalem-2026.js';
import { modernTerrainHeight } from '../core/background.js';
import { pointsFrom } from './site-plan.js';

// The three narrow wings of this mapped polygon are consistent with the
// open-sided modern shade pavilion at the Southern Wall archaeological park.
// Do not use the bounding rectangle's Temple Mount deck elevation as its roof.
export const southPavilionWay = 288016678;
export function buildSouthPavilion() {
  const group = new THREE.Group();
  group.name = 'Southern Wall archaeological garden shade pavilion';
  group.userData.osmWay = southPavilionWay;
  const [, , , flat] = footprints.find(([id]) => id === southPavilionWay);
  const ring = pointsFrom(flat);
  // Outer and inner edge of each of the three connected strips.
  const sections = [[ring[0], ring[7]], [ring[1], ring[6]], [ring[2], ring[5]], [ring[3], ring[4]]];
  const shade = new THREE.MeshStandardMaterial({color: 0x9d9685, roughness: .88, side: THREE.DoubleSide});
  const steel = new THREE.MeshStandardMaterial({color: 0x57564d, roughness: .7, metalness: .35});
  const positions = [];
  const column = new THREE.BoxGeometry(.16, 1, .16);
  let previous;
  for (let i = 1; i < sections.length; i++) {
    const [a, b] = sections[i-1], [c, d] = sections[i];
    const count = Math.ceil(Math.hypot(c[0]-a[0], c[1]-a[1])/3);
    for (let j=0; j<=count; j++) {
      if (i>1 && j===0) continue;
      const t = j/count;
      const interpolate=(v,w)=>[THREE.MathUtils.lerp(v[0],w[0],t), THREE.MathUtils.lerp(v[1],w[1],t)];
      const outer=interpolate(a,c), inner=interpolate(b,d);
      const grades=[outer,inner].map(([x,z])=>modernTerrainHeight(x,z));
      const roof=Math.max(...grades) + 3.1;
      const edge=[outer,inner].map(([x,z])=>[x,roof,z]);
      if (previous) positions.push(...previous[0],...previous[1],...edge[1], ...previous[0],...edge[1],...edge[0]);
      previous=edge;
      for (const [k, [x,z]] of [outer,inner].entries()) {
        const mesh=new THREE.Mesh(column,steel);
        mesh.name='Shade pavilion steel post';
        mesh.scale.y=roof-grades[k];
        mesh.position.set(x,(grades[k]+roof)/2,z);
        mesh.castShadow=true;
        group.add(mesh);
      }
    }
  }
  const roofGeometry=new THREE.BufferGeometry();
  roofGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  roofGeometry.computeVertexNormals();
  const roof=new THREE.Mesh(roofGeometry,shade);
  roof.name='Shade pavilion canopy';
  roof.castShadow=roof.receiveShadow=true;
  group.add(roof);
  return group;
}
