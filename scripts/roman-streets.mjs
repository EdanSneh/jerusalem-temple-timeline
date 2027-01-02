import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { romanStreets, routeLength } from '../src/data/roman-streets.js';
import { terrainHeight } from '../src/core/background.js';
import { grade, footprint } from '../src/models/ground.js';
import { templeMountDeckY } from '../src/models/site-plan.js';
import { texture, surface } from './model-textures.mjs';

const material = (name, tint) => new THREE.MeshStandardMaterial({
  name, color: tint, roughness: 0.94, map: texture('limestone'),
});
const pavement = material('Flagstone carriageway', 0xe8ddc7);
const walkway = material('Portico and raised sidewalk', 0xd4c3a6);
const edging = material('Kerbs and foundation edge', 0xb6a58c);
const columns = material('Limestone colonnade', 0xe8d9bd);
const bridge = material('Causeway masonry', 0xc2ad90);
const unitBox = new THREE.BoxGeometry();
const shaft = new THREE.CylinderGeometry(0.46, 0.5, 1, 10);

// A station ribbon uses a shared miter at turns; UVs track metre distance,
// not the model's bounding box. Sample the terrain at short intervals.
function stations(points) {
  const items = [];
  let distance = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const count = Math.ceil(length / 3.25);
    for (let j = 0; j < count; j++) {
      const t = j / count;
      items.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, s: distance + length * t });
    }
    distance += length;
  }
  const [x, z] = points.at(-1);
  items.push({ x, z, s: distance });
  return items.map((p, i) => {
    const a = items[Math.max(0, i - 1)], b = items[Math.min(items.length - 1, i + 1)];
    const az = Math.atan2(p.z - a.z, p.x - a.x);
    const bz = Math.atan2(b.z - p.z, b.x - p.x);
    const before = i === 0 ? bz : az, after = i === items.length - 1 ? before : bz;
    const nx = -Math.sin(before) - Math.sin(after), nz = Math.cos(before) + Math.cos(after);
    const denom = Math.hypot(nx, nz);
    const miter = Math.min(1.15, 1 / Math.max(0.85, (nx * -Math.sin(after) + nz * Math.cos(after)) / denom));
    return { ...p, nx: nx / denom * miter, nz: nz / denom * miter };
  });
}
function lateral(p, offset) { return [p.x + p.nx * offset, p.z + p.nz * offset]; }
function groundAt(p, halfWidth) {
  // A small local cross section, never a foundation the size of the route.
  const a = lateral(p, -halfWidth), b = lateral(p, halfWidth);
  return grade({
    minX: Math.min(a[0], b[0]) - 0.08, maxX: Math.max(a[0], b[0]) + 0.08,
    minZ: Math.min(a[1], b[1]) - 0.08, maxZ: Math.max(a[1], b[1]) + 0.08,
  }, 135).high + 0.13;
}

export function romanStreetScene(id, phase) {
  const spec = romanStreets[id];
  const scene = new THREE.Scene();
  scene.name = phase;
  scene.userData = { landmark: id, metricRoute: true,
    interpretation: 'Approximate historic alignment over schematic terrain, measured corridor widths where documented',
    routeLength: routeLength(spec.scenes[phase]),
  };
  const parts = new Map();
  const [anchorX, anchorZ] = spec.anchor;
  function add(geometry, mat) {
    if (geometry.index) geometry = geometry.toNonIndexed();
    geometry.translate(-anchorX, 0, -anchorZ);
    if (!parts.has(mat)) parts.set(mat, []);
    parts.get(mat).push(geometry);
  }
  function box(mat, x, y, z, w, h, d, heading = 0) {
    if (h <= 0) return;
    add(surface(unitBox, w, h, d).clone().scale(w, h, d).rotateY(heading).translate(x, y, z), mat);
  }
  function column(p, h, height) {
    const [x, z] = p;
    box(columns, x, h + 0.15, z, 0.95, 0.3, 0.95);
    add(surface(shaft, 0.72, height - 0.62, 0.72).clone()
      .scale(0.72, height - 0.62, 0.72).translate(x, h + height / 2, z), columns);
    box(columns, x, h + height - 0.16, z, 0.98, 0.32, 0.98);
  }
  function route(points, design, main = false) {
    const halfLane = design.carriageway / 2;
    const columnOffset = halfLane + design.sidewalk;
    const halfWidth = columnOffset + design.portico;
    const rows = stations(points);
    const elevations = rows.map(p => groundAt(p, halfWidth));
    const isCauseway = p => main && spec.causeway && p.x >= spec.causeway.start[0];
    // The schematic ravine is not a surveyed elevation model. Preserve
    // the documented grade separation at the Cardo crossing and connect
    // the approach to the Temple Mount without sinking below the terrain.
    const crossing = { x: -236, z: 84, nx: 1, nz: 0 };
    const bridgeLevel = groundAt(crossing, 12) + 8.5;
    rows.forEach((p, i) => {
      p.h = Math.max(elevations[i], elevations[Math.max(0, i - 1)] - 0.2, elevations[Math.min(rows.length - 1, i + 1)] - 0.2);
      if (main && spec.causeway) {
        if (p.x >= -270) {
          const t = THREE.MathUtils.clamp((p.x + 236) / 85, 0, 1);
          const target = THREE.MathUtils.lerp(bridgeLevel, templeMountDeckY + 0.07, t);
          const blend = THREE.MathUtils.clamp((p.x + 270) / 24, 0, 1);
          p.h = Math.max(p.h, THREE.MathUtils.lerp(p.h, target, blend));
        }
        // At the western Cardo crossing place one surface just above the
        // other, preventing coincident triangles in the map.
        if (Math.hypot(p.x + 475, p.z - 103) < 10) p.h += 0.06;
      }
    });
    function point(p, offset, level = 0) {
      const [x, z] = lateral(p, offset);
      return [x, p.h + level, z];
    }
    const buffers = new Map();
    function triangle(mat, vertices, coords, upward = null) {
      if (!buffers.has(mat)) buffers.set(mat, { position: [], uv: [] });
      const { position, uv } = buffers.get(mat);
      const [a, b, c] = vertices;
      const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      const order = upward !== null && (upward ? ny < 0 : ny > 0) ? [0, 2, 1] : [0, 1, 2];
      for (const i of order) { position.push(...vertices[i]); uv.push(...coords[i]); }
    }
    function uv(p, offset, diag = false) {
      return diag ? [(p.s + offset) / (4.8 * Math.SQRT2), (p.s - offset) / (8 * Math.SQRT2)]
        : [offset / 4.8, p.s / 8];
    }
    function band(a, b, left, right, level, mat, diag, upward = true) {
      const p = [point(a, left, level), point(a, right, level), point(b, right, level), point(b, left, level)];
      const t = [uv(a, left, diag), uv(a, right, diag), uv(b, right, diag), uv(b, left, diag)];
      triangle(mat, [p[0], p[1], p[2]], [t[0], t[1], t[2]], upward);
      triangle(mat, [p[0], p[2], p[3]], [t[0], t[2], t[3]], upward);
    }
    function face(a, b, offset, top, base) {
      const p = [point(a, offset, top), point(b, offset, top)];
      const bottom = p.map(([x, y, z]) => [x, base === null ? Math.min(terrainHeight(x, z) - 0.12, y - 0.18) : y - top + base, z]);
      const t = [[a.s / 4.8, p[0][1] / 3], [b.s / 4.8, p[1][1] / 3],
        [b.s / 4.8, bottom[1][1] / 3], [a.s / 4.8, bottom[0][1] / 3]];
      // Both sides of the low curb/skirt are exposed.
      const order = offset < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      const v = [p[0], p[1], bottom[1], bottom[0]];
      for (let i = 0; i < 6; i += 3) triangle(edging, order.slice(i, i + 3).map(j => v[j]), order.slice(i, i + 3).map(j => t[j]));
    }
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      const raised = isCauseway(a) && isCauseway(b);
      const half = raised ? spec.causeway.width / 2 : halfWidth;
      band(a, b, raised ? -half : -halfLane, raised ? half : halfLane, 0, pavement, design.diagonal);
      if (!raised && halfWidth > halfLane) {
        band(a, b, -halfWidth, -halfLane, 0.15, walkway, false);
        band(a, b, halfLane, halfWidth, 0.15, walkway, false);
        for (const side of [-1, 1]) {
          face(a, b, side * halfLane, 0.15, 0);
          face(a, b, side * halfWidth, 0.15, null);
        }
      } else {
        for (const side of [-1, 1]) face(a, b, side * half, 0, raised ? -0.65 : null);
        if (raised) band(a, b, -half, half, -0.65, bridge, false, false);
      }
    }
    if (design.portico) {
      // Meter-scale, simplified columns; leave junctions and the gate
      // approach free. No speculative shop blocks are built across streets.
      for (let distance = design.columnSpacing; distance < rows.at(-1).s - 1; distance += design.columnSpacing) {
        const i = rows.findIndex(p => p.s >= distance);
        const b = rows[i], a = rows[i - 1];
        const t = (distance - a.s) / (b.s - a.s);
        const p = { x: THREE.MathUtils.lerp(a.x, b.x, t), z: THREE.MathUtils.lerp(a.z, b.z, t),
          h: THREE.MathUtils.lerp(a.h, b.h, t), nx: THREE.MathUtils.lerp(a.nx, b.nx, t), nz: THREE.MathUtils.lerp(a.nz, b.nz, t) };
        if ((design.junctions ?? []).some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 13)) continue;
        for (const side of [-1, 1]) column(lateral(p, side * columnOffset), p.h + 0.15, design.columnHeight);
      }
    }
    if (main && spec.causeway) {
      // Simple supporting piers with a clear passage at the Eastern Cardo.
      // The exact historical arch geometry belongs to the separate Wilson's
      // Arch landmark; do not copy it into this road model.
      for (const x of [-249, -225, -214, -203, -192, -181, -170, -159]) {
        const row = rows.reduce((best, p) => Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best, rows[0]);
        const low = Math.min(terrainHeight(row.x, row.z), terrainHeight(row.x, row.z - 5), terrainHeight(row.x, row.z + 5)) - 0.15;
        box(bridge, row.x, (row.h - 0.63 + low) / 2, row.z, 1.4, row.h - 0.63 - low, 10.9, Math.atan2(row.nx, row.nz));
      }
    }
    for (const [mat, { position, uv }] of buffers) {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geom.computeVertexNormals();
      add(geom, mat);
    }
  }
  route(spec.scenes[phase], spec, id === 'decumanus');
  if (spec.northern) route(spec.northern.points, spec.northern);
  const meshes = [...parts].map(([mat, geometries]) => new THREE.Mesh(mergeGeometries(geometries), mat));
  scene.add(...meshes);
  const bounds = new THREE.Box3().setFromObject(scene);
  scene.userData.baseY = bounds.min.y;
  for (const mesh of meshes) mesh.geometry.translate(0, -bounds.min.y, 0);
  return scene;
}
