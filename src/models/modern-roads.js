import * as THREE from 'three';
import { terrain, modernTerrainHeight } from '../core/background.js';
import { asphaltTexture, pavingMaterial, pavingTexture } from '../textures/stone-textures.js';
import { roadSurfaces } from '../data/modern-road-surfaces.js';
import { cityGrid } from './ground.js';
import { pointsFrom, inside } from './site-plan.js';
import { documentedStreetPaving } from './eight-old-city-streets.js';
import { marketPaving } from './jaffa-market.js';
import { jaffaSquareOutline } from './jaffa-entry.js';
import { kotelPaving, kotelShoulders, oldCitySettsTexture } from './kotel-route.js';

function grid({ width, depth, x = 0, z = 0, columns, rows }) {
  return { west: x - width / 2, north: z - depth / 2, dx: width / columns, dz: depth / rows };
}

const local = grid(cityGrid);
const hills = grid(terrain);

function clip(polygon, distance) {
  const result = [];
  let a = polygon.at(-1);
  let da = distance(a);
  for (const b of polygon) {
    const db = distance(b);
    if ((da < 0) !== (db < 0)) {
      const t = da / (da - db);
      result.push(a.clone().lerp(b, t));
    }
    if (db >= 0) result.push(b);
    a = b;
    da = db;
  }
  return result;
}

function* onGrid(polygon, { west, north, dx, dz }) {
  const xs = polygon.map(p => p.x);
  const zs = polygon.map(p => p.y);
  const firstColumn = Math.floor((Math.min(...xs) - west) / dx);
  const firstRow = Math.floor((Math.min(...zs) - north) / dz);
  const lastColumn = Math.floor((Math.max(...xs) - west) / dx);
  const lastRow = Math.floor((Math.max(...zs) - north) / dz);
  for (let column = firstColumn; column <= lastColumn; column++) {
    const left = west + column * dx;
    const right = left + dx;
    const leftSlice = clip(polygon, p => p.x - left);
    if (leftSlice.length < 3) continue;
    const slice = clip(leftSlice, p => right - p.x);
    if (slice.length < 3) continue;
    for (let row = firstRow; row <= lastRow; row++) {
      const top = north + row * dz;
      const bottom = top + dz;
      const northSlice = clip(slice, p => p.y - top);
      if (northSlice.length < 3) continue;
      const cell = clip(northSlice, p => bottom - p.y);
      if (cell.length < 3) continue;
      const diagonal = p => 1 - (p.x - left) / dx - (p.y - top) / dz;
      const northwest = clip(cell, diagonal);
      if (northwest.length >= 3) yield northwest;
      const southeast = clip(cell, p => -diagonal(p));
      if (southeast.length >= 3) yield southeast;
    }
  }
}

export function roadGrade(floor) {
  const { columns, rows } = cityGrid;
  const cache = new Map();
  return (x, z) => {
    const key = `${Math.round(x * 1e5)},${Math.round(z * 1e5)}`;
    if (cache.has(key)) return cache.get(key);
    const natural = modernTerrainHeight(x, z);
    const u = (x - local.west) / local.dx;
    const v = (z - local.north) / local.dz;
    let grade = natural;
    if (u >= 0 && u <= columns && v >= 0 && v <= rows) {
      const column = Math.min(columns - 1, Math.floor(u));
      const row = Math.min(rows - 1, Math.floor(v));
      const s = u - column, t = v - row;
      const nw = row * (columns + 1) + column, sw = nw + columns + 1;
      const neHeight = floor.getY(nw + 1), swHeight = floor.getY(sw);
      const city = s + t <= 1
        ? floor.getY(nw) * (1 - s - t) + neHeight * s + swHeight * t
        : floor.getY(sw + 1) * (s + t - 1) + neHeight * (1 - t) + swHeight * (1 - s);
      grade = Math.max(natural, city);
    }
    cache.set(key, grade);
    return grade;
  };
}

export function* buildModernRoads(parent, floor) {
  const gradeAt = roadGrade(floor);
  const paving = pavingTexture({ ground: true });
  const asphalt = asphaltTexture();
  const oldCitySetts=oldCitySettsTexture();
  const group = new THREE.Group();
  group.name = 'Modern carriageways and paving';
  parent.add(group);
  const styles = {
    asphalt: [0x696966, asphalt, 5.2, 0],
    paint: [0xd8d1bf, asphalt, 5.2, 0],
    setts: [0xb5ac9c, paving, 1.35, 0],
    court: [0xe0d4bd, paving, 2.45, 0],
    sidewalk: [0xcfbea2, paving, 1.85, 0.12],
    stone: [0xd5cabb, paving, 2.15, 0],
    market: [0xbfb6a4, paving, 1.65, .022],
    'jaffa-square':[0xd2c8b6,oldCitySetts,1.95,0],
    'kotel-setts':[0xd2c8b6,oldCitySetts,1.55,.04],
    'kotel-shoulder':[0xcec3ad,oldCitySetts,2.5,.028],
    'eight-street-setts':[0xd3c8b5,oldCitySetts,1.55,.045],
    earth: [0xa79a79, asphalt, 6.2, 0],
    island: [0xc1b196, paving, 1.65, 0.24],
    curb: [0xbcae96, null, 1, 0],
  };
  const vertices = new Map(Object.keys(styles).map(name => [name, []]));
  const lip = 0.085;
  const jaffaSquare=pointsFrom(jaffaSquareOutline);
  function append(target, points, raise) {
    for (const { x, y: z } of points) {
      target.push(x, gradeAt(x, z) + lip + raise, z);
    }
  }

  for (const [index, [kind, flatRings]] of [...roadSurfaces,...marketPaving(),...kotelShoulders(),...kotelPaving(),...documentedStreetPaving()].entries()) {
    if (index % 32 === 0) yield;
    const [, , , raise] = styles[kind];
    const target = vertices.get(kind);
    const [outline, ...holes] = flatRings.map(flat => pointsFrom(flat).map(p => new THREE.Vector2(...p)));
    const faces = THREE.ShapeUtils.triangulateShape(outline, holes);
    const points = outline.concat(...holes);
    for (const [a, b, c] of faces) {
      // Each paving triangle stays inside a terrain triangle and a graded city
      // triangle. Interpolation is then above both surfaces, even at breaks in grade.
      for (const natural of onGrid([points[a], points[c], points[b]], hills)) {
        for (const poly of onGrid(natural, local)) {
          for (let i = 1; i < poly.length - 1; i++) {
            const [a, b, c] = [poly[0], poly[i], poly[i + 1]];
            if (Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) < 1e-7) continue;
            const cx=(a.x+b.x+c.x)/3,cz=(a.y+b.y+c.y)/3;
            const entry=kind==='setts'&&cx>-785&&cx<-670&&cz>100&&cz<155&&inside(cx,cz,jaffaSquare);
            append(entry?vertices.get('jaffa-square'):target, [a, b, c], raise);
          }
        }
      }
    }
    if (raise && kind !== 'market' && kind !== 'jaffa-square' && kind !== 'kotel-setts' && kind !== 'kotel-shoulder' && kind !== 'eight-street-setts') {
      const sides = vertices.get('curb');
      for (const ring of [outline, ...holes]) {
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i], b = ring[(i + 1) % ring.length];
          const steps = Math.ceil(a.distanceTo(b) / 0.8);
          for (let j = 0; j < steps; j++) {
            const from = a.clone().lerp(b, j / steps), to = a.clone().lerp(b, (j + 1) / steps);
            const topA = gradeAt(from.x, from.y) + lip + raise;
            const topB = gradeAt(to.x, to.y) + lip + raise;
            const bottomA = topA - raise - 0.08;
            const bottomB = topB - raise - 0.08;
            sides.push(
              from.x, topA, from.y, to.x, topB, to.y, to.x, bottomB, to.y,
              to.x, bottomB, to.y, from.x, bottomA, from.y, from.x, topA, from.y,
            );
          }
        }
      }
    }
  }

  for (const [name, positions] of vertices) {
    const [color, map, scale] = styles[name];
    const side = name === 'curb' ? THREE.DoubleSide : THREE.FrontSide;
    const parameters = { color, map, roughness: 0.96, side };
    const material = map === paving ? pavingMaterial(parameters) : new THREE.MeshStandardMaterial(parameters);
    // The three largest road meshes formerly covered all Jerusalem and were
    // submitted even for street-level scenes on the opposite side of town.
    // Partition by triangle centroid; preserve every vertex/UV and use
    // actual chunk bounds for the renderer and walking collision broadphase.
    const chunks=new Map();
    const large=['asphalt','stone','setts','eight-street-setts'].includes(name);
    for(let i=0;i<positions.length;i+=9){
      const key=large?Math.floor((positions[i]+positions[i+3]+positions[i+6])/3/256)+','+Math.floor((positions[i+2]+positions[i+5]+positions[i+8])/3/256):'all';
      if(!chunks.has(key))chunks.set(key,[]);
      chunks.get(key).push(...positions.slice(i,i+9));
    }
    for(const points of chunks.values()){
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      const uv = [];
      for (let i = 0; i < points.length; i += 3) uv.push(points[i] / scale, points[i + 2] / scale);
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name==='jaffa-square'?'setts':name;
      if(name==='jaffa-square')mesh.userData.jaffaSquare=true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
}
