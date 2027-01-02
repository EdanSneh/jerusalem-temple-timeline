import * as THREE from 'three';

export function createTowerParts({ box, part, recess }) {
  const roundArch = new THREE.Shape();
  roundArch.moveTo(-0.5, 0);
  roundArch.lineTo(0.5, 0);
  roundArch.lineTo(0.5, 0.62);
  roundArch.absarc(0, 0.62, 0.5, 0, Math.PI);
  roundArch.closePath();
  const inset = new THREE.ShapeGeometry(roundArch, 10);
  const cap = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
  const dome = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const apse = new THREE.CylinderGeometry(1, 1, 1, 16);

  function cross(x, y, z, surface, size) {
    box(surface, x, y + size * 0.5, z, 0.14 * size, size, 0.15 * size);
    box(surface, x, y + size * 0.67, z, 0.66 * size, 0.12 * size, 0.15 * size);
  }

  function windowOnTower(face, extent, offset, bottom, width, height) {
    const angle = face * Math.PI / 2;
    const x = Math.sin(angle) * extent + Math.cos(angle) * offset;
    const z = Math.cos(angle) * extent - Math.sin(angle) * offset;
    part(inset, recess, x, bottom, z, width, height, 1, angle);
  }

  return { cap, inset, dome, apse, cross, windowOnTower };
}
