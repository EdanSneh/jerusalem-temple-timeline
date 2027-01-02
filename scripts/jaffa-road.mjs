import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { texture } from './model-textures.mjs';
import { modernTerrainHeight } from '../src/core/background.js';
import { jaffaRoad, jaffaTrackNorth, jaffaTrackSouth, jaffaRoadAnchor, tramGauge, pedestrianWidth, westernRoadWidth, westernRoadStart } from '../src/data/jaffa-road.js';
import { routeLength } from '../src/data/roman-streets.js';

const material=(name,tint,finish='limestone')=>new T.MeshStandardMaterial({name,color:tint,map:texture(finish),roughness:.92});
const paving=material('Jaffa promenade paving',0xd4c7af);
const sidewalk=material('Jaffa promenade side paving',0xe1d4bf);
const asphalt=material('Western Jaffa carriageway',0x777873,'asphalt');
const trackbed=material('Embedded and separated light rail bed',0xb4ad9c);
const flange=material('Embedded rail groove',0x565653,'metal');
const rail=material('Light rail steel',0x959a9a,'metal');
rail.metalness=.5;rail.roughness=.32;
const ground=(x,z)=>modernTerrainHeight(x,z)+.12;

function stations(points) {
  const result=[];let s=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1], b=points[i], l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.005)continue;
    const n=Math.ceil(l/1.5);
    for(let j=0;j<n;j++){const t=j/n;result.push({x:T.MathUtils.lerp(a[0],b[0],t),z:T.MathUtils.lerp(a[1],b[1],t),s:s+l*t});}
    s+=l;
  }
  const [x,z]=points.at(-1);result.push({x,z,s});
  return result.map((p,i)=>{
    const a=result[Math.max(0,i-1)],b=result[Math.min(result.length-1,i+1)];
    const before=i?Math.atan2(p.z-a.z,p.x-a.x):Math.atan2(b.z-p.z,b.x-p.x);
    const after=i===result.length-1?before:Math.atan2(b.z-p.z,b.x-p.x);
    const nx=-Math.sin(before)-Math.sin(after),nz=Math.cos(before)+Math.cos(after);
    const miter=Math.min(1.25,1/Math.max(.8,(nx*-Math.sin(after)+nz*Math.cos(after))/Math.hypot(nx,nz)));
    return {...p,nx:nx/Math.hypot(nx,nz)*miter,nz:nz/Math.hypot(nx,nz)*miter};
  });
}
function lateral(p,d){return[p.x+p.nx*d,p.z+p.nz*d];}

export function jaffaRoadScene(phase){
  const scene=new T.Scene();scene.name=phase;
  scene.userData={landmark:'jaffa-road',metricRoute:true,routeLength:routeLength(jaffaRoad),
    railGauge:tramGauge,interpretation:'OSM centerlines; 2011 modern pedestrian and rail corridor, bounded by the map extent; widths illustrative'};
  const parts=new Map();
  const [anchorX,anchorZ]=jaffaRoadAnchor;
  function triangle(mat,vertices,coords,upward=null){
    if(!parts.has(mat))parts.set(mat,{position:[],uv:[]});
    const part=parts.get(mat),[a,b,c]=vertices;
    const ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    const order=upward!==null&&(upward?ny<0:ny>0)?[0,2,1]:[0,1,2];
    for(const i of order){const [x,y,z]=vertices[i];part.position.push(x-anchorX,y,z-anchorZ);part.uv.push(...coords[i]);}
  }
  function point(p,o,y){const [x,z]=lateral(p,o);return[x,ground(x,z)+y,z];}
  // Share every station and subdivide across the street to keep metre UVs
  // and follow the same sloping terrain across the full surveyed alignment.
  function strip(rows,left,right,mat,raise=0,cells=1,filter=null){
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i];
      for(let k=0;k<cells;k++){
        const u=k/cells,v=(k+1)/cells;
        const al=T.MathUtils.lerp(left(a),right(a),u),ar=T.MathUtils.lerp(left(a),right(a),v);
        const bl=T.MathUtils.lerp(left(b),right(b),u),br=T.MathUtils.lerp(left(b),right(b),v);
        const p=[point(a,al,raise),point(a,ar,raise),point(b,br,raise),point(b,bl,raise)];
        const uv=[[al/4,a.s/4],[ar/4,a.s/4],[br/4,b.s/4],[bl/4,b.s/4]];
        for(const indices of [[0,1,2],[0,2,3]]){
          const v=indices.map(i=>p[i]);
          if(filter&&!filter(v))continue;
          triangle(mat,v,indices.map(i=>uv[i]),true);
        }
      }
    }
  }
  const route=stations(jaffaRoad);
  const split=route.findIndex(p=>p.x<westernRoadStart);
  const pedestrian=route.slice(0,split+1),western=route.slice(split);
  const half=p=>T.MathUtils.lerp(westernRoadWidth/2,pedestrianWidth/2,T.MathUtils.clamp((p.x-westernRoadStart)/20,0,1));
  strip(pedestrian,p=>-half(p)+2.6,p=>half(p)-2.6,paving,0,5);
  strip(pedestrian,p=>-half(p),p=>-half(p)+2.6,sidewalk,0,2);
  strip(pedestrian,p=>half(p)-2.6,p=>half(p),sidewalk,0,2);
  strip(western,()=>-westernRoadWidth/2,()=>westernRoadWidth/2,asphalt,0,6);
  for(const points of [jaffaTrackNorth,jaffaTrackSouth]){
    const tr=stations(points);
    // A continuous narrow, distinct rail paving bed follows each actual
    // track. It is a shallow raised surface finish over the pedestrian
    // paving, and an independent supported track bed west of the mall.
    // This is not another full-width road surface.
    strip(tr,()=>-1.02,()=>1.02,trackbed,.045,3);
    for(const side of [-1,1]){
      const off=side*tramGauge/2;
      strip(tr,()=>off-.105,()=>off+.105,flange,.07);
      strip(tr,()=>off-.034,()=>off+.034,rail,.105);
      // Two visible metal side faces make each rail physical, not a
      // painted stripe, while remaining flush enough to walk across.
      for(let i=1;i<tr.length;i++){
        const a=tr[i-1],b=tr[i];
        for(const edge of [-1,1]){
          const d=off+edge*.034,p=[point(a,d,.07),point(b,d,.07),point(b,d,.105),point(a,d,.105)];
          const t=[[a.s/4,0],[b.s/4,0],[b.s/4,.035],[a.s/4,.035]];
          const order=edge<0?[[0,1,2],[0,2,3]]:[[2,1,0],[3,2,0]];
          for(const idx of order)triangle(rail,idx.map(i=>p[i]),idx.map(i=>t[i]));
        }
      }
    }
  }
  const meshes=[];
  for(const [mat,{position,uv}]of parts){
    if(!position.length)continue;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(position,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    const mesh=new T.Mesh(mergeVertices(g),mat);meshes.push(mesh);scene.add(mesh);
  }
  const bounds=new T.Box3().setFromObject(scene);
  scene.userData.baseY=bounds.min.y;
  for(const m of meshes)m.geometry.translate(0,-bounds.min.y,0);
  return scene;
}
