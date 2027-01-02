import * as THREE from 'three';
import { duplicateFootprints, modernOnlyFootprints, retainedHostFootprints } from '../data/overlap-replacements.js';
import { footprints, cityWalls, parks, mappedTrees, oldCityOutline, cemeteryOutline } from '../data/jerusalem-2026.js';
import { bench, cityGrid, footprint, grade, substrateHeight } from './ground.js';
import { parvisGrade } from './holy-sepulchre-grading.js';
import { buildSites, atGate } from './old-city-sites.js';
import { addStreetSigns } from './street-signs.js';
import { modernTerrainHeight, terrainHeight } from '../core/background.js';
import { masonryTexture, pavingTexture, roofTileTexture } from '../textures/stone-textures.js';
import { buildModernRoads, roadGrade } from './modern-roads.js';
import { buildSouthPavilion, southPavilionWay } from './south-pavilion.js';
import { createBuildingOcclusion } from '../core/distance-lod.js';
import { buildEightOldCityStreets, planEightStreetBays, buildEightStreetBay, eightStreetMaterials, eightStreetPortalHosts, eightStreetPortal, eightStreetTreeOverlap } from './eight-old-city-streets.js';
import { planViaBays } from './via-dolorosa-street.js';
import { planMarketBays, marketMaterials, buildMarketBay } from './jaffa-market.js';
import { jaffaEntryFrontages, entryMaterials, buildEntryFrontage, cutJaffaMoat, cutGroundPolygon, buildJaffaMoat } from './jaffa-entry.js';
import { buildDeirComplex, deirModernHosts, cisternGroundCut } from './deir-sultan.js';
import { buildKotelRoute, planKotelBays, kotelStairHost, armenianRoadHost, nearArmenianRoute, wornLimestoneTexture } from './kotel-route.js';
import { buildSaintJamesApproach, saintJamesPortal, saintJamesHostPoints } from './saint-james-approach.js';
import { saintJamesApproach } from '../data/saint-james.js';
import { cityHeight, inside, isOnTempleMount, pointsFrom } from './site-plan.js';
import { prayerY, upperCourt, upperCourtY } from './western-wall.js';

const oldCity = pointsFrom(oldCityOutline);

// Roof UVs are measured on the actual surface rather than reset per
// triangle. Flat roofs share one continuous x/z projection; hip-roof
// faces align their tile courses to the eave and use true slope distance.
export function flatRoofUV(vertices, period = 3.2) {
  return vertices.flatMap(([x, , z]) => [x / period, z / period]);
}

export function pitchedRoofUV(vertices, a, b, apex, period = 2.4) {
  const eave = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
  const origin = new THREE.Vector3(...a);
  const rise = new THREE.Vector3(...apex).sub(origin);
  const slope = rise.clone().addScaledVector(eave, -rise.dot(eave)).normalize();
  return vertices.flatMap(v => {
    const delta = new THREE.Vector3(...v).sub(origin);
    return [delta.dot(eave) / period, delta.dot(slope) / period];
  });
}


export function* createCityscape(builder, detail, clearings = []) {
  const { use, box, boxBetween, part, solid, material, flushParts, limestone, joints, ashlar, retainingStone, recess } = builder;
  const group = new THREE.Group();
  const present = new THREE.Group();
  group.name = 'Mapped Old City building fabric';
  group.visible = false;
  present.name = 'Present-day city surroundings';
  const buildings = new THREE.Group();
  group.add(present, buildings);
  use(group);
  const stone = masonryTexture();
  const wallMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, map: stone, roughness: 0.96 });
  const marketWallMaterial=new THREE.MeshStandardMaterial({vertexColors:true,map:wornLimestoneTexture(),roughness:.96});
  const flatRoofMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, map: pavingTexture({ ground: true }), roughness: 0.96 });
  flatRoofMaterial.name = 'Flat roof paving';
  const pitchedRoofMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, map: roofTileTexture(), roughness: 0.94 });
  pitchedRoofMaterial.name = 'Pitched roof tiles';
  const plainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });

  // The graded city surface meets the original hills beyond the modeled area.
  const substrate = new THREE.PlaneGeometry(cityGrid.width, cityGrid.depth, cityGrid.columns, cityGrid.rows);
  substrate.rotateX(-Math.PI / 2);
  substrate.translate(cityGrid.x, 0, cityGrid.z);
  const substratePosition = substrate.attributes.position;
  for (let i = 0; i < substratePosition.count; i++) {
    if (i % 960 === 0) yield;
    const x = substratePosition.getX(i);
    const z = substratePosition.getZ(i);
    substratePosition.setY(i, substrateHeight(x, z));
  }
  substrate.computeVertexNormals();
  // The city grid spans the cut into the slope. Keep its original grade for
  // earlier dates and tuck the modern version under both terrace slabs.
  const graded = substrate.clone();
  const floor = graded.attributes.position;
  const [, [northX, northZ], [southX, southZ]] = upperCourt;
  const cellWidth = cityGrid.width / cityGrid.columns;
  for (let i = 0; i < floor.count; i++) {
    const x = floor.getX(i), z = floor.getZ(i);
    floor.setY(i, parvisGrade(x, floor.getY(i), z));
    if (x < -251 || x > -143 || z < 85 || z > 213) continue;
    const edge = THREE.MathUtils.lerp(northX, southX, (z - northZ) / (southZ - northZ));
    const height = x < edge - cellWidth ? upperCourtY : prayerY;
    floor.setY(i, Math.min(floor.getY(i), height - 0.3));
  }
  graded.computeVertexNormals();
  const modernSubstrate=cutGroundPolygon(cutJaffaMoat(graded),cisternGroundCut);
  const base = new THREE.Mesh(substrate, material(0xa69a7b));
  base.castShadow = base.receiveShadow = true;
  group.add(base);
  const pavilion = buildSouthPavilion();
  present.add(pavilion);
  function setModern(enabled) {
    present.visible = enabled;
    earlier.visible = !enabled;
    base.geometry = enabled ? modernSubstrate : substrate;
  }

  const earlier = new THREE.Group();
  buildings.add(earlier);
  yield* buildModernRoads(present, floor);
  const marketGrade = roadGrade(floor);
  buildJaffaMoat(present,builder,marketGrade);
  buildDeirComplex(present,builder,marketGrade,detail);
  const marketMats = marketMaterials(builder);
  const entryMats = entryMaterials(builder);
  const eightStreetMats=eightStreetMaterials(builder);
  buildEightOldCityStreets(present,builder,detail,marketGrade);
  buildKotelRoute(present,builder,marketGrade);
  present.add(buildSaintJamesApproach());

  const wallsGroup = new THREE.Group();
  wallsGroup.userData.landmark = 'city-walls';
  buildings.add(wallsGroup);
  const oldSections = new THREE.Group();
  oldSections.userData.landmark = 'city-walls';
  earlier.add(oldSections);
  let current = wallsGroup;
  use(current);
  const battlement = material(0xbeb08f);
  for (const flat of cityWalls) {
    yield;
    const points = pointsFrom(flat);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const divisions = Math.ceil(length / 8.6);
      for (let j = 0; j < divisions; j++) {
        const start = [THREE.MathUtils.lerp(a[0], b[0], j / divisions), THREE.MathUtils.lerp(a[1], b[1], j / divisions)];
        const end = [THREE.MathUtils.lerp(a[0], b[0], (j + 1) / divisions), THREE.MathUtils.lerp(a[1], b[1], (j + 1) / divisions)];
        const cx = (start[0] + end[0]) / 2, cz = (start[1] + end[1]) / 2;
        const section = atGate(cx, cz) ? oldSections : wallsGroup;
        if (section !== current) {
          flushParts();
          current = section;
          use(current);
        }
        const land = grade(footprint(cx, cz, Math.abs(end[0]-start[0])+2.6, Math.abs(end[1]-start[1])+2.6), 1886);
        const y = Math.max(cityHeight(cx,cz), land.high - 1);
        const bottom = Math.min(y - 2.1, land.low - 0.35);
        boxBetween(retainingStone, start, end, (y + 7.7 + bottom) / 2, y + 7.7 - bottom, 2.55, 0.86 + (i + j) % 5 * 0.029);
        boxBetween(battlement, start, end, y + 7.62, 0.62, 2.8);
        const spacing = length / divisions;
        const count = Math.max(1, Math.round(spacing / 2.7));
        const angle = -Math.atan2(end[1] - start[1], end[0] - start[0]);
        for (let k = 0; k < count; k++) {
          const t = (k + 0.42) / count;
          box(battlement, THREE.MathUtils.lerp(start[0], end[0], t), y + 8.28,
            THREE.MathUtils.lerp(start[1], end[1], t), Math.min(1.2, spacing / count), 0.89, 1.35, angle);
        }
      }
    }
  }
  flushParts();

  buildSites(present, builder, detail);
  const gateBlocks = new Set([290671706, 291746174, 1393450805, 1545285986]);
  const cells = new Map();
  const coveredSignHosts = [];
  const buildingCellSize = 128;
  for (const [index, [id, height, style, flat]] of footprints.entries()) {
    if (index % 100 === 0) yield;
    if(duplicateFootprints.has(id) || id === southPavilionWay)continue;
    const vertices = saintJamesHostPoints(id,pointsFrom(flat));
    const xs = vertices.map(point => point[0]);
    const zs = vertices.map(point => point[1]);
    const x = (Math.min(...xs) + Math.max(...xs)) / 2;
    const z = (Math.min(...zs) + Math.max(...zs)) / 2;
    if (z > 80 && z < 232 && x > -228 && x < -136 && !isOnTempleMount(x, z)) continue;
    // Leave space for dated landmarks in the otherwise undated city blocks.
    if (!retainedHostFootprints.has(id) && clearings.some(site => site.clearing ? Math.abs(x-site.x)<site.clearing[0]/2 && Math.abs(z-site.z)<site.clearing[1]/2 : Math.hypot(x-site.x,z-site.z) < site.span*.48)) {
      if (clearings.some(site => site.metricBuilding && Math.abs(x-site.x)<site.clearing[0]/2 && Math.abs(z-site.z)<site.clearing[1]/2)) coveredSignHosts.push({id, points:vertices});
      continue;
    }
    const cellX = Math.floor(x / buildingCellSize);
    const cellZ = Math.floor(z / buildingCellSize);
    // Undated blocks provide a common illustrative layout inside the Old City walls.
    const historicBlock = inside(x, z, oldCity) && !isOnTempleMount(x, z);
    // A generic block outside the historical layer should never appear in
    // earlier years just because its modern replacement has a passage.
    if (gateBlocks.has(id) && !historicBlock) continue;
    const parent = gateBlocks.has(id) ? earlier : historicBlock && !modernOnlyFootprints.has(id) ? buildings : present;
    const land = grade({ minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) }, 2026, historicBlock ? undefined : modernTerrainHeight);
    const top = Math.max(cityHeight(x, z) + 0.1, land.high) + height;
    const block={ id, height, top, base: land.low - 0.35, style, points: vertices, x, z };
    const bays=planMarketBays(block, marketGrade);
    for(const [edge,details] of planKotelBays(block,marketGrade))if(!bays.has(edge))bays.set(edge,details);
    for(const [edge,frontage] of planViaBays(block,marketGrade))if(!bays.has(edge))bays.set(edge,frontage);
    for(const [edge,frontage] of planEightStreetBays(block,marketGrade))if(!bays.has(edge)&&!jaffaEntryFrontages.get(id)?.has(edge))bays.set(edge,frontage);
    function addCell(owner, market=false, passages=false) {
      const size=market?32:buildingCellSize, gx=market?Math.floor(x/size):cellX, gz=market?Math.floor(z/size):cellZ;
      const key = `${gx},${gz},${owner.id},${market},${passages}`;
      if (!cells.has(key)) cells.set(key, { parent:owner, market, anchor: [(gx + .5) * size, cityHeight(x,z), (gz + .5) * size], buildings:[] });
      cells.get(key).buildings.push(market||passages?{...block,bays,passages}:block);
    }
    // Earlier cityscape retains its original undated building shells. Only the
    // modern layer shows the Street View–evidenced storefront alterations.
    if((id===kotelStairHost||id===armenianRoadHost||deirModernHosts.has(id)) && parent===buildings){
      addCell(earlier);
    } else if(deirModernHosts.has(id)&&parent===present){
      continue;
    } else if((id===saintJamesApproach.host || eightStreetPortalHosts.has(id)) && parent===buildings){
      addCell(earlier); addCell(present,false,true);
    } else if ((bays.size || jaffaEntryFrontages.has(id)) && parent===buildings) {
      addCell(earlier); addCell(present,true);
    } else addCell(parent,parent===present && (bays.size>0 || jaffaEntryFrontages.has(id)));
  }

  const walls = [0xc6b492, 0xd3c2a2, 0xcfbd9b, 0xbda886, 0xe2d4ba, 0xbfaa8b, 0xd5c6ac].map(value => new THREE.Color(value));
  const roofStone = [0xb7aa93, 0xcac0ae, 0xad9e83, 0xcbbaa1, 0xc4b6a0].map(value => new THREE.Color(value));
  const tile = [0xa86d54, 0x9b6953, 0xb67d65].map(value => new THREE.Color(value));
  const parapet = material(0xcbbb9e);
  const tank = material(0xa6a6a0);

  function cellMesh(buildings, close, market = false) {
    const model = new THREE.Group();
    use(model);
    if(market) model.name=close?'Jaffa market detailed storefronts':'Jaffa market building shells';
    // Keep one batch for each surface, not one draw call per building.
    // The far model still uses one untextured batch.
    const batches = [market?marketWallMaterial:wallMaterial, flatRoofMaterial, pitchedRoofMaterial].map(material =>
      ({ material, positions: [], colors: [], uvs: [] }));
    function triangle(vertices, shade, uv, surface = 0) {
      const { positions, colors, uvs } = batches[close ? surface : 0];
      for (const vertex of vertices) {
        positions.push(...vertex);
        colors.push(shade.r, shade.g, shade.b);
      }
      uvs.push(...uv);
    }
    for (const { id, height, top, base, style, points, x, z, bays, passages } of buildings) {
      const poly = points.map(p => new THREE.Vector2(...p));
      const clockwise = THREE.ShapeUtils.isClockWise(poly);
      const numbered = points.map(([px, pz]) => [px, top, pz]);
      const wallColor = walls[id % walls.length];
      const roofColor = style & 2 ? tile[id % tile.length] : roofStone[id % roofStone.length];
      const rectRoof = Boolean(style & 2) && points.length === 4;
      for (let i = 0; i < points.length; i++) {
        const j = (i + 1) % points.length;
        const a = numbered[i];
        const b = numbered[j];
        const lowerA = [a[0], base, a[2]];
        const lowerB = [b[0], base, b[2]];
        const span = Math.hypot(b[0] - a[0], b[2] - a[2]);
        const v = (top - base) / 2.6;
        const u = span / 4.35;
        const storefronts = close && market ? bays?.get(i) ?? [] : [];
        const portal=passages && (saintJamesPortal(id,points[i],points[j])??eightStreetPortal(id,points[i],points[j],marketGrade));
        // Subdivide the original polygon wall, leaving the actual rectangular
        // openings rather than putting a painted rectangle on solid masonry.
        const quad=(left,right,bottom,upper)=>{
          if(right-left<1e-5||upper-bottom<1e-5)return;
          const vertex=(t,y)=>[THREE.MathUtils.lerp(a[0],b[0],t/span),y,THREE.MathUtils.lerp(a[2],b[2],t/span)];
          const al=vertex(left,upper), bl=vertex(left,bottom), br=vertex(right,bottom), ar=vertex(right,upper);
          const uv=(t,y)=>[t/4.35,(y-base)/2.6];
          const ua=uv(left,upper),ub=uv(left,bottom),uc=uv(right,bottom),ud=uv(right,upper);
          triangle(clockwise?[al,bl,br]:[al,br,bl],wallColor,clockwise?[...ua,...ub,...uc]:[...ua,...uc,...ub]);
          triangle(clockwise?[al,br,ar]:[al,ar,br],wallColor,clockwise?[...ua,...uc,...ud]:[...ua,...ud,...uc]);
        };
        if(portal){
          quad(0,portal.left,base,top);
          quad(portal.right,span,base,top);
          quad(portal.left,portal.right,base,portal.y);
          const width=portal.right-portal.left;
          const arch=t=>portal.y+portal.spring+portal.rise*Math.sqrt(Math.max(0,1-(2*t-1)**2));
          for(let n=0;n<30;n++)quad(portal.left+width*n/30,portal.left+width*(n+1)/30,Math.max(arch(n/30),arch((n+1)/30)),top);
        } else if(!storefronts.length){
          triangle(clockwise ? [a, lowerA, lowerB] : [a, lowerB, lowerA], wallColor,
            clockwise ? [0, v, 0, 0, u, 0] : [0, v, u, 0, 0, 0]);
          triangle(clockwise ? [a, lowerB, b] : [a, b, lowerB], wallColor,
            clockwise ? [0, v, u, 0, u, v] : [0, v, u, v, u, 0]);
        } else {
          let previous=0;
          for(const bay of storefronts){
            quad(previous,bay.left,base,top);
            quad(bay.left,bay.right,base,bay.y);
            quad(bay.left,bay.right,bay.y+bay.height,top);
            if(bay.eightStreet)buildEightStreetBay(builder,bay,eightStreetMats);
            else buildMarketBay(builder,bay,marketMats);
            previous=bay.right;
          }
          quad(previous,span,base,top);
        }
        if (close && !(style & 2) && span > 2) {
          boxBetween(parapet, points[i], points[j], top + 0.22, 0.44, 0.26, 0.91 + id % 5 * 0.025);
        }
        const isEntry=close && market && !storefronts.length && buildEntryFrontage(builder,entryMats,{id,height,top,base,points},i,clockwise,marketGrade);
        if (!isEntry && close && span > 3.2 && height > 3.7) {
          const dx = (b[0] - a[0]) / span;
          const dz = (b[2] - a[2]) / span;
          const outward = clockwise ? -0.032 : 0.032;
          const count = Math.min(10, Math.floor(span / 3.2));
          for (let k = 0; k < count; k++) {
            const t = (k + 0.5) / count;
            const wx = a[0] + (b[0] - a[0]) * t + dz * outward;
            const wz = a[2] + (b[2] - a[2]) * t - dx * outward;
            const angle = -Math.atan2(dz, dx);
            for (let row = 0; row < Math.min(4, Math.floor(height / 3.15)); row++) {
              const y = top - 1.55 - row * 2.95;
              if(portal&&t*span>portal.left-.65&&t*span<portal.right+.65&&y-.77<portal.y+portal.spring+portal.rise+.4)continue;
              if(storefronts.some(bay=>t*span>bay.left-.6&&t*span<bay.right+.6&&y-.77<bay.y+bay.height+.7))continue;
              box(joints, wx, y, wz, 1.12, 1.54, 0.135, angle);
              box(recess, wx + dz * outward, y, wz - dx * outward, 0.83, 1.22, 0.11, angle);
            }
          }
        }
      }
      if (rectRoof && close) {
        const upper = [x, top + Math.min(2.25, Math.sqrt(poly[0].distanceTo(poly[1]) * poly[1].distanceTo(poly[2])) * 0.22), z];
        for (let i = 0; i < 4; i++) {
          const next = (i + 1) % 4;
          const face = clockwise ? [numbered[i], numbered[next], upper] : [numbered[i], upper, numbered[next]];
          triangle(face, roofColor, pitchedRoofUV(face, numbered[i], numbered[next], upper), 2);
        }
      } else {
        for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(poly, [])) {
          const face = [numbered[a], numbered[c], numbered[b]];
          triangle(face, roofColor, flatRoofUV(face), 1);
        }
      }
      if (close && !rectRoof && id % 11 === 3) {
        box(parapet, x, top + 0.45, z, 1.8, 0.9, 1.65);
        box(tank, x, top + 0.99, z, 1.65, 0.15, 1.4);
      }
    }
    flushParts();
    for (const { positions, colors, uvs, material } of batches) {
      if (positions.length === 0) continue;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.computeVertexNormals();
      solid(geometry, close ? material : plainMaterial, 0, 0, 0);
    }
    return model;
  }

  const occluded=createBuildingOcclusion([...cells.values()].filter(c=>!c.market).flatMap(c=>c.buildings));
  for (const { parent, anchor, buildings, market } of cells.values()) {
    const coarse=cellMesh(buildings,false,market);
    detail.add(parent, anchor, [[market?115:190, () => cellMesh(buildings, true, market)], [Infinity, coarse]],market?{visibilityAware:true,radius:40,occluded,ignore:new Set(buildings.map(b=>b.id)),bounds:new THREE.Box3().setFromObject(coarse)}:undefined);
    yield;
  }

  addStreetSigns(present, builder, [...coveredSignHosts, ...[...cells.values()].filter(c => c.parent === buildings || c.market).flatMap(c => c.buildings)]);
  const cemetery = pointsFrom(cemeteryOutline);
  const memorials = [material(0xe0d2ba), material(0xd2bfa4), material(0xe8deca)];
  const cemeteryX = cemetery.map(p => p[0]);
  const cemeteryZ = cemetery.map(p => p[1]);
  // Each old north/south strip covered the entire width of the cemetery.
  // Spatially tile the same rows in both axes and retain full graves only
  // near the camera; distant rows still convey the mapped burial density.
  const minX=Math.min(...cemeteryX),maxX=Math.max(...cemeteryX),minZ=Math.min(...cemeteryZ),maxZ=Math.max(...cemeteryZ);
  for (let start = minZ; start <= maxZ; start += 39) {
    for(let west=minX;west<=maxX;west+=65.7){
      const buildMemorials = level => {
        const model = new THREE.Group();
        model.userData.landmark = 'olives-cemetery';
        model.name=level===0?'Cemetery individual graves':level===1?'Cemetery paired grave rows':'Cemetery distant grave rows';
        use(model);
        const interval = [1.4,2.8,5.6][level];
        for (let z = start; z < Math.min(start + 39, maxZ); z += interval) {
          for (let column=0;column<18;column++) {
            const x=west+column*3.65;if(x>maxX+.0001)break;
            const px = x + Math.sin(z * 0.041 + x * 0.12) * 1.3;
            if (!inside(px, z, cemetery) || Math.abs(z - 123 - Math.sin(px * 0.046) * 3) < 2.05) continue;
            const pad = bench(px, z, 3.3, interval * 0.84 + 0.24);
            const color = memorials[Math.abs(Math.round(x * 2 + z * 3)) % memorials.length];
            box(color, px, pad.center + 0.27, z, 2.8, pad.height + 0.54, interval * 0.84, -0.08);
            if (level === 0) box(color, px, pad.top + 0.59, z, 2.9, 0.17, 0.48, -0.08);
          }
        }
        flushParts();
        return model;
      };
      const coarse=buildMemorials(2);
      detail.add(present, [west+32.85,cityHeight(west+32.85,start+19.5),start+19.5],
        [[95, () => buildMemorials(0)], [180, () => buildMemorials(1)], [Infinity, coarse]]);
      yield;
    }
  }

  use(group);
  const leaves = material(0x566048);
  const cypress = material(0x3b4e3e);
  const canopies = [new THREE.IcosahedronGeometry(1, 1), new THREE.IcosahedronGeometry(1, 0)];
  const crowns = [new THREE.ConeGeometry(0.66, 2, 7), new THREE.ConeGeometry(0.66, 2, 4)];
  const color = material(0x6d7a53);
  const trees = mappedTrees.slice();
  for (const [index, flat] of parks.entries()) {
    if (index % 16 === 0) yield;
    const points = pointsFrom(flat);
    const xs = points.map(p => p[0]);
    const zs = points.map(p => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    if (isOnTempleMount(cx, cz)) continue;
    for (let z = Math.min(...zs) + 5; z < Math.max(...zs); z += 12) {
      for (let x = Math.min(...xs) + 5; x < Math.max(...xs); x += 12) {
        const tx = x + Math.sin(z * 0.17) * 3.1;
        const tz = z + Math.cos(x * 0.14) * 2.7;
        if (inside(tx, tz, points)) trees.push([tx, tz]);
      }
    }
  }
  const groves = new Map();
  const groveSize = 199;
  for (const [i, [x, z]] of trees.entries()) {
    if (i % 160 === 0) yield;
    if (eightStreetTreeOverlap(x,z) || isOnTempleMount(x, z) || (x > -230 && x < -130 && z > 60 && z < 232)) continue;
    // Leave space for dated landmarks in the otherwise undated city blocks.
    if (clearings.some(site => site.clearing ? Math.abs(x-site.x)<site.clearing[0]/2 && Math.abs(z-site.z)<site.clearing[1]/2 : Math.hypot(x-site.x,z-site.z) < site.span*.48)) continue;
    const cellX = Math.floor(x / groveSize);
    const cellZ = Math.floor(z / groveSize);
    const key = `${cellX},${cellZ}`;
    if (!groves.has(key)) groves.set(key, { anchor: [(cellX + 0.5) * groveSize, cityHeight(x, z), (cellZ + 0.5) * groveSize], trees: [] });
    if(i>=mappedTrees.length&&nearArmenianRoute(x,z))continue;
    groves.get(key).trees.push({ x, z, height: 3.2 + i % 7 * 0.54, roadside:nearArmenianRoute(x,z), y: cityHeight(x, z) + modernTerrainHeight(x, z) - terrainHeight(x, z), i });
  }
  for (const { anchor, trees: grove } of groves.values()) {
    const buildGrove = level => {
      const model = new THREE.Group();
      use(model);
      for (const { x, z, y, height, i, roadside } of grove) {
        if (i % 4 === 0 && !roadside) part(crowns[level], cypress, x, y + height * 0.84, z, 1.9, height * 0.87, 1.9);
        else {
          const base=roadside?Math.max(2.8,height*.56):height*.56;
          if (level === 0) box(ashlar, x, y + base*.5, z, 0.34, base, 0.33);
          part(canopies[level], level === 1 || i % 2 ? leaves : color, x, y + (roadside?base+height*.53:height*.82), z, height * 0.57,
            height * 0.53, height * 0.56, 0, 0.79 + i % 6 * 0.05);
        }
      }
      flushParts();
      if (level === 1) model.children.forEach(mesh => { mesh.castShadow = false; });
      return model;
    };
    detail.add(present, anchor, [[253, () => buildGrove(0)], [Infinity, buildGrove(1)]]);
    yield;
  }
  return { group, buildings, setModern, occluded };
}
