// Derive low-detail, phase-matched GLBs offline. No browser downloads the
// full GLB to construct a distant representation.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { modelPath } from '../src/models/catalog/path.js';
import { distantLandmarks } from '../src/data/distant-landmarks.js';
import { marketScene } from './mamluk-markets.mjs';
import { rebuiltHurvaScene } from './hurva.mjs';
import { pilgrimageChurchScene } from './pilgrimage-churches.mjs';
import { mergeGeometries,mergeVertices,toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const root=new URL('../src/models/catalog/',import.meta.url);
const {models}=JSON.parse(await readFile(new URL('index.json',root)));
const loader=new GLTFLoader().register(()=>({name:'offline-geometry',loadTexture:()=>Promise.resolve(null)}));
globalThis.FileReader ??= class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend();}};
await MeshoptSimplifier.ready;
await mkdir(new URL('../lod/',root),{recursive:true});
const v=new T.Vector3(), instance=new T.Matrix4(), matrix=new T.Matrix4();
const authoredMarkets=new Set(['muristan-bazaar','cotton-market','khan-sultan']);
const authoredChurches=new Set(['dominican-saint-stephen','kidane-mehret']);
function stripDetailedMaterials(model){
 const materials=new Map();
 model.traverse(o=>{
  if(!o.isMesh)return;
  if(!materials.has(o.material))materials.set(o.material,new T.MeshStandardMaterial({color:o.material.color,roughness:o.material.roughness}));
  o.material=materials.get(o.material);
  const matrix=o.geometry.getAttribute('_MATRIX');if(matrix){o.instanceMatrix.array.set(matrix.array);o.geometry.deleteAttribute('_MATRIX');}
  o.geometry.deleteAttribute('uv');
 });
 return model;
}
// Smooth gently curved surfaces but never across hard architectural edges.
// Precisely horizontal faces take their geometric normal, even if adjacent
// simplification triangles slope slightly: flat roof caps cannot shade like domes.
function creaseNormals(geometry){
 const geo=toCreasedNormals(geometry,Math.PI/7);
 const p=geo.attributes.position,n=geo.attributes.normal;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3();
 for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);
  normal.crossVectors(b,c).normalize();
  if(Math.abs(normal.y)>.99999)for(let j=0;j<3;j++)n.setXYZ(i+j,normal.x,normal.y,normal.z);
 }
 return mergeVertices(geo);
}
const onlyFlag=process.argv.find(arg=>arg.startsWith('--only='));
const only=onlyFlag?new Set(onlyFlag.slice(7).split(',')):null;
for(const id of distantLandmarks){
 if(only&&!only.has(id))continue;
 const bytes=await readFile(new URL(modelPath(id,models[id]),root));
 const file=await loader.parseAsync(Uint8Array.from(bytes).buffer,'');
 const scenes=[];let original=0, reduced=0;
 for(const source of file.scenes){
  source.updateMatrixWorld(true);
  const authored=authoredMarkets.has(id)||authoredChurches.has(id)||id==='hurva';
  const out=authoredMarkets.has(id)?marketScene(id,source.name,{coarse:true}):
   authoredChurches.has(id)?pilgrimageChurchScene(id,source.name,{coarse:true}):
   id==='hurva'?stripDetailedMaterials(source.name==='representative'?rebuiltHurvaScene({coarse:true}):source):new T.Scene();
  out.name=source.name;out.userData={...source.userData,distantLOD:true,...(authored?{authoredProxy:true}:{})};
  const bounds=new T.Box3().setFromObject(source);const size=bounds.getSize(new T.Vector3());
  if(authored){
   const triangles=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);});return n;};
   original+=triangles(source);reduced+=triangles(out);
   // Preserve the shared surveyed registration exactly; both variants use
   // the same parcel and roof height functions. Only small facade detail and
   // pavement tessellation differ; the original minimum floor is retained.
   const coarseBounds=new T.Box3().setFromObject(out);
   const scale=size.clone().divide(coarseBounds.getSize(new T.Vector3()));
   const shift=bounds.min.clone().sub(coarseBounds.min.clone().multiply(scale));
   if(id==='hurva'){
    const wrapped=new T.Scene(),group=new T.Group();wrapped.name=out.name;wrapped.userData=out.userData;
    while(out.children.length)group.add(out.children[0]);
    group.scale.copy(scale);group.position.copy(shift);wrapped.add(group);scenes.push(wrapped);
   }else{for(const m of out.children){m.geometry.scale(...scale);m.geometry.translate(...shift);}scenes.push(out);}
   continue;
  }
  const groups=new Map();
  source.traverse(o=>{
   if(!o.isMesh)return;
   const geom=o.geometry;const pos=geom.attributes.position;
   const idx=geom.index; const material=o.material;
   if(Array.isArray(material))throw Error('Unexpected multi-material source '+id);
   const color=material.color?.getHex()??0xb9aa92;
   // Materials with slightly different stone shades are kept separate, but all
   // surface textures are omitted at distance to avoid their GPU upload.
   if(!groups.has(color))groups.set(color,{verts:[],faces:[],vertexMap:new Map()});
   const group=groups.get(color),{verts,faces,vertexMap}=group;
   const count=o.isInstancedMesh?o.count:1;
   for(let i=0;i<count;i++){
    matrix.copy(o.matrixWorld);
    if(o.isInstancedMesh){const custom=geom.getAttribute('_MATRIX');if(custom)instance.fromArray(custom.array,i*16);else o.getMatrixAt(i,instance);matrix.multiply(instance);}
    const remap=new Uint32Array(pos.count);
    for(let j=0;j<pos.count;j++){
     v.fromBufferAttribute(pos,j).applyMatrix4(matrix);
     const key=[v.x,v.y,v.z].map(n=>Math.round(n*1e4)).join(',');
     if(!vertexMap.has(key)){vertexMap.set(key,verts.length/3);verts.push(v.x,v.y,v.z);}
     remap[j]=vertexMap.get(key);
    }
    for(let j=0;j<(idx?.count??pos.count);j+=3){
     let a=remap[idx?idx.getX(j):j],b=remap[idx?idx.getX(j+1):j+1],c=remap[idx?idx.getX(j+2):j+2];
     if(a!==b&&a!==c&&b!==c)faces.push(a,b,c);
    }
   }
  });
  const total=[...groups.values()].reduce((n,g)=>n+g.faces.length,0);
  const budget=Math.min(3600,Math.max(600,Math.round(total/3*.12)));
  for(const [color,{verts,faces}] of groups){
   let vertices=new Float32Array(verts), indices=new Uint32Array(faces);
   if(!indices.length)continue;
   original+=indices.length/3;
   const target=Math.min(indices.length,Math.max(24,Math.floor(budget*indices.length/total)*3));
   if(indices.length>target){
    // Sloppy simplification tolerates disconnected decorative details, using
    // a conservative 1.5% model-size error bound to keep the silhouette.
    const [next]=MeshoptSimplifier.simplifySloppy(indices,vertices,3,null,target,.015);
    if(next.length>=24)indices=next;
   }
   const [remap,unique]=MeshoptSimplifier.compactMesh(indices);
   const compact=new Float32Array(unique*3);
   for(let i=0;i<remap.length;i++)if(remap[i]<unique)compact.set(vertices.subarray(i*3,i*3+3),remap[i]*3);
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(compact,3));geo.setIndex(new T.BufferAttribute(indices,1));geo.computeVertexNormals();
   reduced+=indices.length/3;
   out.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.93})));
  }
  // Preserve the model's exact height/width registration for fitting even
  // when simplification omits a small ornament at its original extremum.
  const coarseBounds=new T.Box3().setFromObject(out),coarseSize=coarseBounds.getSize(new T.Vector3());
  if(size.x>0&&size.y>0&&size.z>0&&coarseSize.x>0&&coarseSize.y>0&&coarseSize.z>0){
   const scale=size.clone().divide(coarseSize);
   const shift=bounds.min.clone().sub(coarseBounds.min.clone().multiply(scale));
   for(const m of out.children){m.geometry.scale(...scale);m.geometry.translate(...shift);m.geometry=creaseNormals(m.geometry);}
  }
  scenes.push(out);
 }
 const data=await new GLTFExporter().parseAsync(scenes,{binary:true,onlyVisible:false});
 await writeFile(new URL('../lod/'+id+'.glb',root),Buffer.from(data));
 console.log(id,original,'→',reduced,'triangles',bytes.length,'→',data.byteLength,'bytes');
}
