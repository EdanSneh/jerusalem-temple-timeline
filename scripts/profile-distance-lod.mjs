// CPU-side comparison of the same frustum and geometry (no GPU FPS claims).
// Run this script with a baseline checkout path and --full, then without.
import * as T from 'three';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const dir=resolve(process.argv.find(a=>a.startsWith('--root='))?.slice(7)??'.');
const mod=path=>import(pathToFileURL(resolve(dir,path)).href);
const [{createCityscape},{createDetailLevels},{createModelBuilder},{createMapLandmarks},{modelPath},{calendar},{modernViews},{createWalker}]=await Promise.all([
 'src/models/cityscape.js','src/core/detail.js','src/core/modeling.js','src/core/map-landmarks.js','src/models/catalog/path.js','src/core/calendar.js','src/scenes/modern-jerusalem.js','src/core/camera/walker.js'
].map(mod));
const cx={fillRect(){},beginPath(){},ellipse(){},fill(){},putImageData(){},getImageData:()=>({data:[]}),createLinearGradient:()=>({addColorStop(){}})};
globalThis.document={createElement:()=>({getContext:()=>new Proxy(cx,{get:(o,p)=>o[p]??(()=>{})})})};
const {models}=JSON.parse(await readFile(resolve(dir,'src/models/catalog/index.json')));
const loader=new GLTFLoader().register(()=>({name:'geometry',loadTexture:()=>Promise.resolve(null)}));
let downloaded=0;
const load=async(id,coarse)=>{
 const bytes=await readFile(resolve(dir,coarse?'src/models/lod/'+id+'.glb':'src/models/catalog/'+modelPath(id,models[id])));
 downloaded+=bytes.length;return loader.parseAsync(Uint8Array.from(bytes).buffer,'');
};
const scene=new T.Scene(),detail=createDetailLevels(),clearings=calendar(models).filter(s=>s.at(2026)&&s.span<100&&!s.referenceLocations&&(!(s.subsurfaceFrom<=2026)||s.retainClearing)&&!(s.mappedFrom<=2026));
const start=performance.now();
const gen=createCityscape(createModelBuilder(),detail,clearings);let result;do{result=gen.next()}while(!result.done);
scene.add(result.value.group);result.value.group.visible=true;result.value.setModern(true);
const cityBuildMs=performance.now()-start;
const map=await createMapLandmarks(scene,{models,load},{lod:!process.argv.includes('--full')});
const startMap=performance.now();(await map.prepare(2026,()=>false,false))();
console.log(JSON.stringify({cityBuildMs:Math.round(cityBuildMs),initialMapMs:Math.round(performance.now()-startMap),catalogueBytes:downloaded}));
for(const view of ['sanctuary2026','aerial2026','jaffaMarket','jerichoCircle','hurvaPlaza']){
 const v=modernViews[view];if(!v)continue;
 const camera=new T.PerspectiveCamera(v.fov,2.4,.5,6200);camera.position.set(...v.position);camera.lookAt(...v.focus);camera.updateMatrixWorld();
 while(detail.update(camera).pending){}
 if(map.updateLOD&&!process.argv.includes('--full')){
   for(let i=0;i<7;i++){
    map.updateLOD(camera,2026,null,false,()=>{},result.value.occluded);
    await new Promise(r=>setTimeout(r,90));
   }
 }
 scene.updateMatrixWorld(true);
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const count=group=>{let triangles=0,calls=0;group.traverseVisible(o=>{if(o.isMesh&&frustum.intersectsObject(o)){triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);calls++;}});return {triangles:Math.round(triangles),calls}};
 const top=map.root.children.map(o=>({id:o.name,...count(o)})).sort((a,b)=>b.triangles-a.triangles).slice(0,8);
 const roads=result.value.group.getObjectByName('Modern carriageways and paving');
 const roadCount=count(roads);
 const market=[];result.value.group.traverseVisible(o=>{if(o.name==='Jaffa market detailed storefronts')market.push(o);});
 const mapped=count(result.value.group),named=count(map.root);
 const data={view,mapped,named,combined:{triangles:mapped.triangles+named.triangles,calls:mapped.calls+named.calls},roadCount,marketCells:market.length,topNamed:top,loadedCatalogueBytes:downloaded};
 if(view==='jaffaMarket'){
  const walker=createWalker(scene);const t=performance.now();walker.place(camera.position);data.walkerPlaceMs=Math.round(performance.now()-t);
  data.walkerRebuildMs=[];for(let i=0;i<3;i++){const t=performance.now();walker.rebuild();data.walkerRebuildMs.push(Math.round(performance.now()-t));}walker.free();
 }
 console.log(JSON.stringify(data));
}
