// CPU-side comparison of the same frustum and geometry (no GPU FPS claims).
// Run this script with a baseline checkout path and --full, then without.
import * as T from 'three';
import { readFile } from 'node:fs/promises';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const dir=resolve(process.argv.find(a=>a.startsWith('--root='))?.slice(7)??'.');
const mod=path=>import(pathToFileURL(resolve(dir,path)).href);
const [{createCityscape},{createDetailLevels},{createModelBuilder},{createMapLandmarks},{modelPath},{calendar},{modernViews,createModernJerusalem},{createWalker},{cemeteryViews,createCemetery,cemeterySite}]=await Promise.all([
 'src/models/cityscape.js','src/core/detail.js','src/core/modeling.js','src/core/map-landmarks.js','src/models/catalog/path.js','src/core/calendar.js','src/scenes/modern-jerusalem.js','src/core/camera/walker.js','src/scenes/cemetery.js'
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

const nativeLoader={loadAsync:async u=>loader.parseAsync(Uint8Array.from(await readFile(new URL(u))).buffer,'')};
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
globalThis.ProgressEvent=class {constructor(type,props){Object.assign(this,props)}};
const originalFetch=fetch;
globalThis.fetch=async(req,opts)=>{
 const u=typeof req==='string'?req:req.url;
 return u.startsWith('file:')?new Response(await readFile(fileURLToPath(u)),{status:200}):originalFetch(req,opts);
};
const [{createTempleMount},{createLaterTempleMount},{addLandscape},{ascensionClearings},{churchClearings},{scopusSite},{cityClearing}]=await Promise.all(['src/models/temple-mount.js','src/models/later-temple-mount.js','src/core/background.js','src/scenes/ascension.js','src/scenes/gethsemane.js','src/scenes/scopus.js','src/scenes/old-city.js'].map(mod));
const nativeGroups=[];
const platform=await createTempleMount(createModelBuilder(),detail,nativeLoader);platform.westernWall.wall.visible=false;platform.westernWall.notes.visible=false;
const modern=await createModernJerusalem(createModelBuilder(),nativeLoader,detail);
const late=await createLaterTempleMount(createModelBuilder(713921700));
const cemeteryNative=createCemetery(detail,nativeLoader);await cemeteryNative.prepareCemetery();
nativeGroups.push(platform.group,modern,late.group,cemeteryNative.cemetery,cemeteryNative.burialCaves);
for(const g of nativeGroups)scene.add(g);
const oldChildren=new Set(scene.children);
const setTerrain=addLandscape(scene,createModelBuilder(720363739),detail,[cemeterySite,...churchClearings,...ascensionClearings,scopusSite,cityClearing,...map.sites.filter(site=>!site.metricRoute&&!site.referenceLocations&&!site.metricBuilding).map(({x,z,span})=>[x,z,span*.6+2])]);setTerrain(true);
nativeGroups.push(...scene.children.filter(g=>!oldChildren.has(g)));

for(const view of ['wall2026','wallEast','sanctuary2026','aerial2026','jaffaMarket','jerichoCircle','hurvaPlaza','cemetery','tombs']){
  const v=view==='wallEast'?{position:modernViews.wall2026.position,focus:[501,35,144],fov:56}:modernViews[view]??cemeteryViews[view];if(!v)continue;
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
 const memorials=[];result.value.group.traverseVisible(o=>{if(o.userData.landmark==='olives-cemetery')memorials.push(count(o));});
 const cemetery=memorials.reduce((a,b)=>({triangles:a.triangles+b.triangles,calls:a.calls+b.calls}),{triangles:0,calls:0});
 const native=nativeGroups.map(g=>({name:g.name,...count(g)})).sort((a,b)=>b.triangles-a.triangles);
 const data={view,mapped,named,cemetery,native,combined:{triangles:mapped.triangles+named.triangles,calls:mapped.calls+named.calls},roadCount,marketCells:market.length,topNamed:top,loadedCatalogueBytes:downloaded};
 if(view==='jaffaMarket'){
  const walker=createWalker(scene);const t=performance.now();walker.place(camera.position);data.walkerPlaceMs=Math.round(performance.now()-t);
  data.walkerRebuildMs=[];for(let i=0;i<3;i++){const t=performance.now();walker.rebuild();data.walkerRebuildMs.push(Math.round(performance.now()-t));}walker.free();
 }
 console.log(JSON.stringify(data));
}
