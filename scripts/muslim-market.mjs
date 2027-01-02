import * as THREE from 'three';
import { muslimMarket } from '../src/data/muslim-market.js';
import { footprints } from '../src/data/jerusalem-2026.js';
import { grade, footprint } from '../src/models/ground.js';
import { pointsFrom, inside } from '../src/models/site-plan.js';
import { routeLength } from '../src/data/roman-streets.js';
import { texture } from './model-textures.mjs';

const paving = new THREE.MeshStandardMaterial({
  name: 'Narrow souk limestone paving', color: 0xd4c7ae,
  map: texture('limestone'), roughness: .95,
});
const { anchor, route, nominalWidth } = muslimMarket;
const polygons = footprints.map(([id, , , flat]) => ({id, points: pointsFrom(flat)}))
  .filter(({ points }) => {
    const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
    return Math.min(...xs) < -440 && Math.max(...xs) > -510 &&
      Math.min(...zs) < -40 && Math.max(...zs) > -385;
  });
const cross = (a,b) => a[0]*b[1] - a[1]*b[0];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1]];
const unit = v => { const l=Math.hypot(...v);return v.map(x=>x/l); };
const normal = v => [-v[1],v[0]];

// Clip each side of the public lane back to the actual bordering footprints.
// This is a deliberately conservative paving width, not a wall-to-wall survey.
function freeWidth(p, n, maximum) {
  let width = maximum;
  for (const { points } of polygons) {
    if (inside(...p, points)) return 0;
    for (let i=0;i<points.length;i++) {
      const a = points[i], b = points[(i+1)%points.length];
      const edge = sub(b,a), offset = sub(a,p);
      const d = cross(n,edge);
      if (Math.abs(d)<1e-8) continue;
      const t = cross(offset,edge)/d, u = cross(offset,n)/d;
      if (t>=0 && u>=0 && u<=1) width=Math.min(width,t-.32);
    }
  }
  return Math.max(.02,width);
}

function stations() {
  const points=[];
  for(let i=1;i<route.length;i++) {
    const a=route[i-1], b=route[i], n=Math.ceil(Math.hypot(...sub(b,a))/.3);
    for(let j=0;j<n;j++) points.push(a.map((x,k)=>THREE.MathUtils.lerp(x,b[k],j/n)));
  }
  points.push(route.at(-1));
  const rows=points.map((p,i) => {
    const a = points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)];
    const na=normal(unit(sub(i===0?b:p,i===0?p:a)));
    const nb=normal(unit(sub(i===points.length-1?p:b,i===points.length-1?a:p)));
    const n=unit([na[0]+nb[0],na[1]+nb[1]]);
    const scale=Math.min(1.1,1/(n[0]*nb[0]+n[1]*nb[1]));
    const widths=[-1,1].map(sign=>freeWidth(p,n.map(x=>x*sign),nominalWidth/2*scale));
    return {p,n,widths};
  });
  // Limit widths to their nearby minimum as well. An acute corner can
  // otherwise fall between two cross-sections, leaving a tiny triangular
  // sliver under the adjacent wall despite both edge vertices being clear.
  return rows.map((row,i) => {
    const neighbors=rows.slice(Math.max(0,i-5),i+6);
    const edges=[-1,1].map((sign,side)=>{
      const w=Math.min(...neighbors.map(r=>r.widths[side]));
      return row.p.map((v,k)=>v+row.n[k]*sign*w);
    });
    return {...row,edges};
  });
}

// The dated event is renovation of an existing commercial street, not the
// construction of a covered hall. Keep the current mapped fabric on both
// sides; model only the continuous walkable stone corridor at real scale.
export function muslimMarketScene(phase) {
  const scene = new THREE.Scene();
  scene.name = phase;
  scene.userData = {landmark:'muslim-market', metricRoute:true, routeLength:routeLength(route),
    interpretation:'Renovated market street on mapped modern alignment; width inferred, adjacent building fabric retained.'};
  const rows=stations(), positions=[], uv=[];
  function vertex([x,z]) {
    // Sample both city substrate and terrain, staying slightly above modern
    // paving (0.085m). At normal scale this is a practically flush overlay.
    const y=grade(footprint(x,z,.02,.02),2026).high+.115;
    positions.push(x-anchor[0],y,z-anchor[1]);
    uv.push(x/1.65,z/2.1);
  }
  function tri(a,b,c) {
    const area=cross(sub(b,a),sub(c,a));
    if(Math.abs(area)<1e-8)return;
    if(area>0)[b,c]=[c,b]; // XZ clockwise is up in Three.js world coordinates.
    vertex(a);vertex(b);vertex(c);
  }
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i];
    tri(a.edges[0],a.p,b.p);tri(a.edges[0],b.p,b.edges[0]);
    tri(a.p,a.edges[1],b.edges[1]);tri(a.p,b.edges[1],b.p);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,paving);
  mesh.name='Mapped Beit HaBad market lane';
  mesh.receiveShadow=true;
  scene.add(mesh);
  const bounds=new THREE.Box3().setFromObject(scene);
  scene.userData.baseY=bounds.min.y;
  g.translate(0,-bounds.min.y,0);
  return scene;
}
