import * as THREE from 'three';

export function createModelBuilder(seed = 381) {
  const material = (color, roughness = 0.88, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const limestone = material(0xd6bd93);
  const ashlar = material(0xa48a6a);
  const brightStone = material(0xf1e2c2);
  const courtStone = material(0xd4bf9f);
  const joints = material(0x97846b);
  const roof = material(0x976349);
  const roofHighlight = material(0xb78261);
  const gold = material(0xca9650, 0.42, 0.36);
  const bronze = material(0x775138, 0.57, 0.27);
  const recess = material(0x342721);
  const columnStone = material(0xf0dfba);
  const retainingStone = material(0xe0ccac);
  const cloth = [0xcbb398, 0xe0d0b0, 0x795c47, 0x827c61, 0xa36e5e];
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const shaft = new THREE.CylinderGeometry(0.39, 0.5, 1, 12);
  const tunic = new THREE.CylinderGeometry(0.27, 0.53, 1.22, 8);
  const head = new THREE.SphereGeometry(0.21, 8, 6);
  const fragment = new THREE.DodecahedronGeometry(0.72);
  const skin = material(0x9f7557);
  const paleRubble = material(0xd7c4a8);
  const marble = material(0xdec9aa);
  const mosaicGold = material(0xd1ac60, 0.55, 0.14);
  const scaffoldWood = material(0x815637);
  const batches = new Map();
  let model;

  function use(group) {
    model = group;
  }
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Identical geometry and materials share one instanced draw call.
  function part(geometry, surface, x, y, z, sx, sy, sz, ry = 0, tint = 1) {
    const key = `${geometry.id}/${surface.id}`;
    if (!batches.has(key)) batches.set(key, { geometry, surface, parts: [] });
    batches.get(key).parts.push({ x, y, z, sx, sy, sz, ry, tint });
  }
  function box(surface, x, y, z, width, height, depth, ry = 0, tint = 1) {
    part(unitBox, surface, x, y, z, width, height, depth, ry, tint);
  }
  function pave(xMin, xMax, zMin, zMax, height, {
    width = 5, depth = width, gap = 0.095, surface = courtStone,
    keep = () => true, tint = () => 0.87 + random() * 0.15,
  } = {}) {
    for (let x = xMin; x < xMax - gap; x += width) {
      const w = Math.min(width, xMax - x);
      const centerX = x + w / 2;
      for (let z = zMin; z < zMax - gap; z += depth) {
        const d = Math.min(depth, zMax - z);
        const centerZ = z + d / 2;
        if (keep(centerX, centerZ)) {
          box(surface, centerX, height, centerZ, w - gap, 0.18, d - gap, 0, tint(centerX, centerZ));
        }
      }
    }
  }
  function cylinder(surface, x, y, z, diameter, height) {
    part(unitCylinder, surface, x, y, z, diameter, height, diameter);
  }
  function boxBetween(surface, start, end, y, height, depth, tint = 1) {
    const dx = end[0] - start[0];
    const dz = end[1] - start[1];
    box(surface, (start[0] + end[0]) / 2, y, (start[1] + end[1]) / 2,
      Math.hypot(dx, dz), height, depth, -Math.atan2(dz, dx), tint);
  }
  function flushParts() {
    const transform = new THREE.Object3D();
    const shade = new THREE.Color();
    for (const { geometry, surface, parts } of batches.values()) {
      const mesh = new THREE.InstancedMesh(geometry, surface, parts.length);
      parts.forEach(({ x, y, z, sx, sy, sz, ry, tint }, index) => {
        transform.position.set(x, y, z);
        transform.scale.set(sx, sy, sz);
        transform.rotation.set(0, ry, 0);
        transform.updateMatrix();
        mesh.setMatrixAt(index, transform.matrix);
        mesh.setColorAt(index, shade.setRGB(tint, tint, tint));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      model.add(mesh);
    }
    batches.clear();
  }

  function slab(outline, top, depth, surface, finish) {
    const shape = new THREE.Shape();
    outline.forEach(([x, z], index) => shape[index ? 'lineTo' : 'moveTo'](x, -z));
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geometry.rotateX(-Math.PI / 2);
    if (finish) {
      const { position, normal, uv } = geometry.attributes;
      // ExtrudeGeometry groups both lids together. Assign the upward faces
      // their paving material directly, with world-space texture scale.
      geometry.clearGroups();
      for (let i = 0; i < position.count; i += 3) {
        const materialIndex = normal.getY(i) > 0.99 ? 1 : 0;
        const segment = geometry.groups.at(-1);
        if (segment?.materialIndex === materialIndex) segment.count += 3;
        else geometry.addGroup(i, 3, materialIndex);
        if (materialIndex) {
          for (let j = i; j < i + 3; j++) uv.setXY(j, position.getX(j) / finish.spacing, position.getZ(j) / finish.spacing);
        }
      }
    }
    const mesh = new THREE.Mesh(geometry, finish ? [surface, finish.top] : surface);
    mesh.position.y = top - depth;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    model.add(mesh);
  }

  function solid(geometry, surface, x, y, z, rotation = 0) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotation;
    mesh.castShadow = mesh.receiveShadow = true;
    model.add(mesh);
  }

  function column(x, base, z, height, width = 1.4) {
    // Keep the shaft seated between the two collars, even on short ruined columns.
    const trim = Math.min(1, height / 1.6);
    const inset = 0.78 * trim;
    box(limestone, x, base + 0.24 * trim, z, width * 1.45, 0.48 * trim, width * 1.45);
    cylinder(brightStone, x, base + 0.63 * trim, z, width * 1.18, 0.32 * trim);
    part(shaft, columnStone, x, base + height / 2, z, width, height - 2 * inset, width);
    cylinder(limestone, x, base + height - 0.53 * trim, z, width * 1.3, 0.52 * trim);
    box(brightStone, x, base + height - 0.16 * trim, z, width * 1.53, 0.32 * trim, width * 1.53);
  }

  function stairsEast(x, z, width, bottom, top, run, count) {
    const stepRun = run / count;
    const rise = (top - bottom) / count;
    for (let step = 0; step < count; step++) {
      const h = (step + 1) * rise;
      box(brightStone, x - (step + 0.5) * stepRun, bottom + h / 2, z, stepRun + 0.05, h, width);
    }
  }

  return {
    use, material, random, part, box, pave, cylinder, boxBetween, flushParts, slab, solid, column, stairsEast,
    limestone, ashlar, brightStone, courtStone, joints, roof, roofHighlight, gold, bronze, recess,
    retainingStone, cloth, unitBox, shaft, tunic, head, fragment, skin, paleRubble, marble, mosaicGold, scaffoldWood,
  };
}
