import * as THREE from 'three';
import { wallsAt } from '../data/city-walls.js';
import { cityWalls } from '../data/jerusalem-2026.js';
import { terrainHeight } from '../core/background.js';
import { pointsFrom } from './site-plan.js';

const stone = 0xd2bc91;
const proposed = 0xab7850;
const masonry = new THREE.MeshStandardMaterial({ color: stone, roughness: 1 });
const conjecture = new THREE.MeshStandardMaterial({ color: proposed, roughness: 1 });
const unit = new THREE.BoxGeometry(1, 1, 1);

// Build distinct route groups once; the committed calendar year switches them.
// Lower, interrupted earth-colored courses mark inferred alignments.
export function createHistoricalWalls(heightAt = terrainHeight) {
  const group = new THREE.Group();
  group.name = 'Historical city wall routes';
  group.userData.noCollision = true;
  let activeYear;
  const routes = new Map();
  const ottoman = { name: 'Ottoman city walls', from: 1541, until: 1886,
    width: 2.6, height: 9, sections: cityWalls.map(pointsFrom) };
  const construction = { ...ottoman, name: 'Ottoman rebuilding', from: 1537, until: 1541, proposed: true };
  function make(route, foundations) {
    const root = new THREE.Group();
    root.name = route.name;
    root.userData.proposed = Boolean(route.proposed);
    const width = route.width ?? 3;
    const height = foundations ? 1.1 : route.height ?? (route.proposed ? 5 : 7);
    for (const path of route.sections) {
      for (let i = 1; i < path.length; i++) {
        const [ax, az] = path[i - 1], [bx, bz] = path[i];
        const length = Math.hypot(bx - ax, bz - az);
        if (length < 0.01) continue;
        const n = Math.ceil(length / 12);
        for (let k = 0; k < n; k++) {
          const start = k / n, end = (k + (route.proposed ? 0.68 : 1)) / n;
          const x1 = ax + (bx - ax) * start, z1 = az + (bz - az) * start;
          const x2 = ax + (bx - ax) * end, z2 = az + (bz - az) * end;
          const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
          const samples = [heightAt(x1,z1), heightAt(cx,cz), heightAt(x2,z2)];
          const low = Math.min(...samples) - 0.35, high = Math.max(...samples) + height;
          const wall = new THREE.Mesh(unit, route.proposed ? conjecture : masonry);
          wall.position.set(cx,(low+high)/2,cz);
          wall.scale.set(Math.hypot(x2-x1,z2-z1) + (route.proposed ? 0 : 0.15), high-low, width);
          wall.rotation.y = -Math.atan2(z2-z1,x2-x1);
          wall.receiveShadow = true;
          root.add(wall);
        }
      }
    }
    root.visible = false;
    group.add(root);
    return root;
  }
  function setYear(year) {
    if (activeYear === year) return;
    activeYear = year;
    for (const route of routes.values()) route.visible = false;
    const active = [...wallsAt(year), ...[construction, ottoman].filter(r => year >= r.from && year < r.until)];
    for (const route of active) {
      const foundations = route.name.startsWith('Third Wall') && year < 66;
      const key = route.name + (foundations ? ' foundations' : '');
      if (!routes.has(key)) routes.set(key, make(route, foundations));
      routes.get(key).visible = true;
    }
  }
  return { group, setYear };
}
