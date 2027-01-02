import * as THREE from 'three';
import { wallsAt } from '../data/city-walls.js';
import { cityWalls } from '../data/jerusalem-2026.js';
import { terrainHeight } from '../core/background.js';
import { pointsFrom } from './site-plan.js';
import { createModelBuilder } from '../core/modeling.js';
import { masonryTexture } from '../textures/stone-textures.js';

// Approximate historic masonry profiles. No one design is carried through every era.
function profile(route) {
  const era = route.built ?? route.from;
  if (era < -1000) return { color: 0xc6b89d, row: 1.0, block: 2.5, variation: .34, relief: .17 };
  if (era < -586) return { color: 0xd1bc99, row: .75, block: 1.55, variation: .28, relief: .12 };
  if (era < 300) return { color: 0xd9c7a5, row: .65, block: 1.6, variation: .13, relief: .10 };
  if (era < 1033) return { color: 0xd4c2a4, row: .64, block: 1.25, variation: .18, relief: .11 };
  if (era < 1537) return { color: 0xcebd9e, row: .65, block: 1.25, variation: .17, relief: .12 };
  return { color: 0xe0ccac, row: .58, block: 1.15, variation: .12, relief: .10 };
}

// Unit-box UVs otherwise stretch the same tile over every differently sized
// instance. Convert its coordinates to physical face dimensions before applying
// the texture repeat; the actual stone scale stays constant on short, long,
// narrow and tall wall sections. This is confined to the historical wall core.
function applyWallMasonry(material, block, row) {
  material.map = masonryTexture();
  material.map.repeat.set(1/(block*4), 1/(row*8));
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      #if defined(USE_MAP) && defined(USE_INSTANCING)
        vec3 wallMetres = vec3(length(instanceMatrix[0].xyz),
          length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec3 wallFace = abs(normal);
        vec2 wallFaceMetres = wallFace.x > 0.5 ? wallMetres.zy
          : wallFace.y > 0.5 ? wallMetres.xz : wallMetres.xy;
        vMapUv = (mapTransform * vec3(MAP_UV * wallFaceMetres, 1.0)).xy;
      #endif
    `);
  };
}

// Build each route once; the committed calendar year switches route visibility.
// Each path is a continuous masonry mass. Only independent source paths and
// documented gates leave physical spaces; conjecture is communicated by color.
export function createHistoricalWalls(heightAt = terrainHeight, detail = null) {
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
    root.userData.ruined = Boolean(route.ruined);
    root.userData.remnant = Boolean(route.remnant);
    root.userData.repaired = Boolean(route.repaired);
    const width = route.width ?? 3;
    const height = foundations ? 1.1 : route.height ?? 7;
    const { color, row, block, variation, relief } = profile(route);
    const builder = createModelBuilder();
    const { use, material, box, flushParts, random } = builder;
    // Muted tone signals an inferred alignment, while leaving its geometry intact.
    const stone = new THREE.Color(color);
    if (route.proposed) stone.lerp(new THREE.Color(0x928467), .37);
    const core = material(stone.clone().multiplyScalar(detail ? .94 : .70));
    // At aerial distance retain the same masonry pattern using the existing
    // stone texture; close-up raised blocks are loaded only near the camera.
    if (detail) applyWallMasonry(core, block, row);
    const face = material(stone, .96);
    const crown = material(stone.clone().multiplyScalar(.91));
    const rubble = material(stone.clone().multiplyScalar(.83));
    use(root);
    const faceCells = new Map();
    function facing(x,y,z,w,h,d,angle,tint) {
      if (!detail) {
        box(face,x,y,z,w,h,d,angle,tint);
        return;
      }
      const ix = Math.floor(x/128), iz = Math.floor(z/128), key = ix+','+iz;
      if (!faceCells.has(key)) faceCells.set(key,{x:(ix+.5)*128,z:(iz+.5)*128,parts:[]});
      faceCells.get(key).parts.push([x,y,z,w,h,d,angle,tint]);
    }
    for (const path of route.sections) {
      let distance = 0;
      for (let i = 1; i < path.length; i++) {
        const [ax, az] = path[i - 1], [bx, bz] = path[i];
        const length = Math.hypot(bx - ax, bz - az);
        if (length < 0.01) continue;
        const ux = (bx - ax) / length, uz = (bz - az) / length;
        const nx = -uz, nz = ux;
        const angle = -Math.atan2(uz, ux);
        const n = Math.ceil(length / 8.6);
        for (let k = 0; k < n; k++) {
          const d1 = length * k / n, d2 = length * (k + 1) / n;
          const x1 = ax + ux * d1, z1 = az + uz * d1;
          const x2 = ax + ux * d2, z2 = az + uz * d2;
          const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
          const samples = [];
          for (const [x,z] of [[x1,z1],[cx,cz],[x2,z2]]) {
            for (const offset of [-width/2,0,width/2]) samples.push(heightAt(x+nx*offset,z+nz*offset));
          }
          const low = Math.min(...samples) - .35;
          const span = d2-d1;
          // Rough, clustered breaches are a visual hypothesis for damaged
          // destroyed Iron Age and medieval alignments. Do not carry forward an intact perimeter.
          const wear = .51+.32*Math.sin((distance+d1)*.081+1.3)+.17*Math.cos((distance+d1)*.027+2.1);
          const broken = route.ruined && wear < (route.repaired?.18:.31);
          const minimum = route.repaired ? 1.5 : .5;
          const pieceHeight = route.ruined ? minimum+(height-minimum)*Math.min(1,Math.max(0,wear)) : height;
          const high = Math.max(...samples) + pieceHeight;
          if (route.ruined) {
            const count = Math.max(2,Math.ceil(span/(broken?1.8:3.4)));
            for (let q=0;q<count;q++) {
              const d=d1+(q+.5)*span/count;
              const offset=(random()-.5)*width*(broken?1.2:2);
              const x=ax+ux*d+nx*offset,z=az+uz*d+nz*offset;
              const h=.15+random()*.48;
              box(rubble,x,heightAt(x,z)+h*.5,z,.45+random()*.55,h,.35+random()*.7,angle+random()*2,.83+random()*.27);
            }
            if (broken) continue;
          }
          // Extend into the internal bend to seal corners. Never extend across
          // the ends of distinct source paths, which may represent real openings.
          const prev = k === 0 && i === 1 ? 0 : k === 0 ? width/2 : .08;
          const next = k === n-1 && i === path.length-1 ? 0 : k === n-1 ? width/2 : .08;
          const shift = (next-prev)/2;
          box(core,cx+ux*shift,(low+high)/2,cz+uz*shift,span+prev+next,high-low,width,angle);
          // Actual shallow projecting blocks on both faces, with a continuous
          // dark core visible at the joints. Stagger rows and vary stone widths
          // and tones deterministically. The facing uses instanced batches,
          // partitioned spatially for close/detail levels in the viewer.
          const exposedBase = Math.min(...samples);
          const rows = Math.max(1, Math.round((high-exposedBase)/row));
          const rowHeight = (high-exposedBase)/rows;
          for (let r = 0; r < rows; r++) {
            // Use a stable distance offset so adjacent subdivisions line up.
            let cursor = -((distance+d1+r*block*.5) % block);
            while (cursor < span) {
              const step = block * (1 + (random()-.5)*variation);
              const a = Math.max(0,cursor), b = Math.min(span,cursor+step);
              if (b-a > .07) {
                const reliefWidth = relief * (.72 + random()*.56);
                const tint = .88+random()*.22;
                for (const side of [-1,1]) {
                  const d = (a+b)/2 + d1;
                  const offset = side*(width/2 + reliefWidth*.28);
                  facing(ax+ux*d+nx*offset,exposedBase+(r+.5)*rowHeight,az+uz*d+nz*offset,
                    Math.max(.05,b-a-.045),rowHeight-.045,reliefWidth,angle,tint);
                }
              }
              cursor += step;
            }
          }
          if (!foundations && !route.ruined && !route.remnant) {
            // A modest coping course, not a claimed reconstruction of an
            // undocumented crown. Raised Ottoman merlons follow the current
            // Old City model; they are not projected backward into antiquity.
            const capHeight = route.from >= 1541 ? .62 : .30;
            box(crown,cx+ux*shift,high+capHeight/2,cz+uz*shift,span+prev+next,capHeight,width+.24,angle);
            if (route.from >= 1541 && !route.proposed) {
              const pitch = 2.7;
              for (let d = pitch*((Math.floor((distance+d1)/pitch))+1)-distance; d < d2; d += pitch) {
                box(crown,ax+ux*d,high+capHeight+.445,az+uz*d,1.2,.89,Math.min(1.35,width),angle,.92+random()*.14);
              }
            }
          }
        }
        distance += length;
      }
    }
    flushParts();
    for (const mesh of root.children) {
      mesh.name = mesh.material === core ? 'Masonry core' : mesh.material === face ? 'Masonry faces' : mesh.material === rubble ? 'Illustrative rubble' : 'Wall crown';
    }
    for (const cell of faceCells.values()) {
      const anchor = [cell.x,heightAt(cell.x,cell.z),cell.z];
      detail.add(root, anchor, [[340, () => {
        const raised = new THREE.Group();
        raised.name = 'Masonry detail';
        const close = createModelBuilder();
        close.use(raised);
        for (const args of cell.parts) close.box(face,...args);
        close.flushParts();
        raised.children[0].name = 'Masonry faces';
        cell.parts.length = 0;
        return raised;
      }],[Infinity,new THREE.Group()]]);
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
