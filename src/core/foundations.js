import * as THREE from 'three';
import { grade } from '../models/ground.js';

// The catalogue exports one mesh per part. Group detached buildings by
// their facade centers and stepped gardens by row before batching materials.
function sectionKey(mesh, form, scene) {
  if (scene === 'ruins' || scene === 'earlier') return 0;
  const { x, z } = mesh.position;
  if (['campus', 'district', 'camp'].includes(form)) {
    return Math.round(x / 5) + ':' + (z > 3 ? 1 : 0);
  }
  if (['garden', 'cemetery', 'terrace'].includes(form)) return z;
  return 0;
}

function foundation(rect, low, high, site, stone) {
  const w = rect.maxX - rect.minX,
    d = rect.maxZ - rect.minZ;
  const h = high - low + 0.35;
  const geometry = new THREE.BoxGeometry(w, h, d);
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = normal.getX(i) ? position.getZ(i) : position.getX(i);
    const v = normal.getY(i) ? position.getZ(i) : position.getY(i);
    uv.setXY(i, u / 4.35, v / 2.6);
  }
  const base = new THREE.Mesh(geometry, stone);
  base.position.set((rect.minX + rect.maxX) / 2 - site.x, high - h / 2, (rect.minZ + rect.maxZ) / 2 - site.z);
  return base;
}

export function fitStudy(source, site, form, year, scale, scaleY, stone) {
  // Registered metric models encode their own polygonal bases and retain a
  // consistent origin even when the visible footprint changes across periods.
  if (source.userData.registeredMetres) {
    const model = source.clone(true);
    const baseY = grade({ minX: site.x - 2, maxX: site.x + 2, minZ: site.z - 2, maxZ: site.z + 2 }, year).high;
    const bounds = new THREE.Box3().setFromObject(model);
    // The retained keep is present in every variant. Its core has a small
    // concealed ground pad, rather than a rectangular slab across the moat.
    const rect = { minX: site.x - 1, maxX: site.x + 3, minZ: site.z - 29, maxZ: site.z - 25 };
    const { low, high } = grade(rect, year);
    const floor = high + 0.025;
    const pad = foundation(rect, low, floor, site, stone);
    pad.position.y -= baseY;
    model.add(pad);
    return { model, baseY, height: bounds.max.y, pads: [{ rect, low, floor }] };
  }

  const turn = ['west-portico', 'western-arcade', 'western-wall', 'cotton-market', 'chain-street'].includes(
    site.id,
  );
  // On the eastern slope the rows run along the contour and climb east.
  const hillside = ['orson-hyde', 'givati'].includes(site.id);
  const bounds = new THREE.Box3().setFromObject(source);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const scaleX=site.planSize?site.planSize[0]/size.x:scale;
  const scaleZ=site.planSize?site.planSize[1]/size.z:scale;
  // Keep unmeasured vertical geometry proportional to the narrower axis
  // rather than magnifying it to the full length of a narrow actual chapel.
  const heightScale=site.planSize?Math.min(scaleY,scaleX,scaleZ):scaleY;
  const transform = new THREE.Matrix4()
    .makeRotationY(site.heading ?? (hillside ? -Math.PI / 2 : turn ? Math.PI / 2 : 0))
    .scale(new THREE.Vector3(scaleX, heightScale, scaleZ))
    .multiply(new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z));
  const sections = new Map();
  const rowHeight = new Map();
  if (hillside)
    source.traverse((part) => {
      if (part.isMesh && part.scale.x > 5) rowHeight.set(part.position.z, part.scale.y);
    });
  source.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const key = sectionKey(mesh, form, source.name);
    if (!sections.has(key)) sections.set(key, new THREE.Group());
    const part = mesh.clone();
    // Stepped gallery slabs encode their own slope. Retain a single course
    // when each row is already elevated independently by the hillside.
    if (hillside && source.name !== 'ruins') {
      const excess = Math.max(0, (rowHeight.get(mesh.position.z) ?? 0) - 0.52);
      part.position.y -= excess;
      if (mesh.scale.x > 5) {
        part.scale.y -= excess;
        part.position.y += excess / 2;
      }
    }
    part.applyMatrix4(transform);
    sections.get(key).add(part);
  });
  const model = new THREE.Group();
  const pads = [];
  let baseY = Infinity,
    top = -Infinity;
  for (const section of sections.values()) {
    const { min, max } = new THREE.Box3().setFromObject(section);
    const rect = { minX: site.x + min.x, maxX: site.x + max.x, minZ: site.z + min.z, maxZ: site.z + max.z };
    const { low, high } = grade(rect, year);
    const floor = high + (year === 2026 ? 0.22 : 0.025);
    section.position.y = floor - min.y;
    model.add(section);
    if (site.id !== 'jaffa-clock') model.add(foundation(rect, low, floor, site, stone));
    pads.push({ rect, low, floor });
    baseY = Math.min(baseY, floor);
    top = Math.max(top, floor + max.y - min.y);
  }
  model.position.y = -baseY;
  return { model, baseY, height: top - baseY, pads };
}
