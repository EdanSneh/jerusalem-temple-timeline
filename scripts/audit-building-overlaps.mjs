/** Reproducible broad-phase + vertical mesh-envelope audit. No external map requests. */
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {Box3,Scene,Vector3,Group,Matrix4} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {modelPath} from '../src/models/catalog/path.js';
import {createMapLandmarks} from '../src/core/map-landmarks.js';
import {chapters} from '../src/core/calendar.js';
import {placements} from '../src/data/landmark-years.js';
import {duplicateFootprints,modernOnlyFootprints,retainedHostFootprints} from '../src/data/overlap-replacements.js';
import {footprints,oldCityOutline} from '../src/data/jerusalem-2026.js';
import {inside,isOnTempleMount,pointsFrom,cityHeight} from '../src/models/site-plan.js';
import {grade} from '../src/models/ground.js';
import {southPavilionWay} from '../src/models/south-pavilion.js';
import {modernTerrainHeight} from '../src/core/background.js';
import {createModelBuilder} from '../src/core/modeling.js';
import {createDetailLevels} from '../src/core/detail.js';
import {createAscension} from '../src/models/ascension-towers.js';
import {createGethsemane} from '../src/models/gethsemane-churches.js';
import {createCityLandmarks} from '../src/models/city-landmarks.js';
import {createScopus} from '../src/models/mount-scopus.js';
import {createTemple} from '../src/models/herodian-temple.js';
import {createHerodianFrame} from '../src/models/herodian-layout.js';
import {buildSites} from '../src/models/old-city-sites.js';
import {qibliSite,templeMountDeckY} from '../src/models/site-plan.js';
import {restoreSurfaces} from '../src/models/landmark.js';
const root=new URL('../src/models/catalog/',import.meta.url);
const {models}=JSON.parse(await readFile(new URL('index.json',root)));
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const baseline=process.argv.includes('--baseline');
// Follow-up geometry changes replace the assets themselves, not merely placements.
// Use the original binary for the historical before-run, rather than silently
// applying old coordinates to the new registered metric geometry.
const load=async id=>{
  const bytes=baseline&&['hezekiah-pool','muristan-bazaar','muslim-market','jaffa-road'].includes(id)
    ? execFileSync('git',['show',`fae4e0a:src/models/catalog/${modelPath(id,models[id])}`])
    : await readFile(new URL(modelPath(id,models[id]),root));
  return loader.parseAsync(Uint8Array.from(bytes).buffer,'');
};
if(baseline){
  // The later Jaffa Road addition belongs to the street stack, but this
  // audit's historical benchmark still means the original fae4e0a market
  // snapshot, not the moving tip of PR #24. Restore both asset and placement.
  const jaffa=placements.find(s=>s.id==='jaffa-road');
  Object.assign(jaffa,{x:-1120,z:-237,span:75});
  delete jaffa.metricRoute;
  const changes=JSON.parse(await readFile(new URL('../research/collision-transformations.json',import.meta.url)));
  for(const {id,old} of changes){
    const site=placements.find(s=>s.id===id);
    for(const [key,value] of Object.entries(old)){
      if(value===null)delete site[key];else site[key]=value;
    }
  }
}
const scene=new Scene(),map=await createMapLandmarks(scene,{models,load});
const step=2, minHeight=.65, minCells=2;
const cells=(min,max)=>[Math.ceil(min/step-.5),Math.floor(max/step-.5)];
const key=(ix,iz)=>ix+iz*1000000;
const c=(i)=>(i+.5)*step;
const overlap=(a,b)=>a.min.x<b.max.x&&a.max.x>b.min.x&&a.min.z<b.max.z&&a.max.z>b.min.z&&a.min.y<b.max.y&&a.max.y>b.min.y;
const cache=new WeakMap();
// Build the actual runtime native geometry, not its generic catalogue proxy.
const context={fillRect(){},beginPath(){},ellipse(){},fill(){},putImageData(){},getImageData:()=>({data:[]}),createLinearGradient:()=>({addColorStop(){}})};
globalThis.document={createElement:()=>({getContext:()=>new Proxy(context,{get:(obj,p)=>obj[p]??(()=>{})})})};
const nativeLoader={loadAsync:async url=>loader.parseAsync(Uint8Array.from(await readFile(new URL(url))).buffer,'')};
const detail=createDetailLevels(),builder=createModelBuilder();
const {russian,augusta,prepareRussian,prepareAugusta}=createAscension(detail,nativeLoader);
const {magdalene,basilica,prepareMagdalene,prepareBasilica}=createGethsemane(detail,nativeLoader);
const {dormition,hurva,scopus,prepareDormition,prepareWaterTower,prepareHurva}=createCityLandmarks(builder,nativeLoader);
const {estate,opening,prepareScopus}=createScopus(detail,nativeLoader);
await Promise.all([prepareRussian(),prepareAugusta(),prepareMagdalene(),prepareBasilica(),prepareDormition(),prepareWaterTower(),prepareHurva(),prepareScopus()]);
const temple=await createTemple(nativeLoader),frame=createHerodianFrame();frame.add(temple.group,temple.enclosures);
const modernSites=new Group();buildSites(modernSites,builder);
const nativeEntries=[];
const register=(id,group,when)=>{group.name=id;group.userData.name='native';nativeEntries.push({id,group,when});};
register('russian-ascension',russian.children[0],y=>y>=1886);
register('augusta-victoria',augusta,y=>y>=1910&&(y<1967||y>=1988));
register('mary-magdalene',magdalene,y=>y>=1888);
register('all-nations',basilica,y=>y>=1924);
register('dormition',dormition,y=>y>=1910);
register('hurva',hurva.children[0],y=>y>=1864&&y<1948);
register('hurva',hurva.children[1],y=>y>=2010);
register('scopus-water-tower',scopus,y=>y===2026);
register('hebrew-university',estate,y=>y>=1918&&y<1967);
register('second-temple',temple.group,y=>y>=-18&&y<70);
register('herodian-enclosures',temple.enclosures,y=>y>=-18&&y<70);
for(const g of modernSites.children)if(g.userData.landmark)register(g.userData.landmark,g,y=>y>=2011);
const mountFile=await load('dome-of-the-rock'),aqsaFile=await load('al-aqsa');
for(const [id,file,name,when] of [
 ['dome-of-the-rock',mountFile,'umayyad',y=>y>=691&&y<1301&&!(y>=1015&&y<1022)],
 ['dome-of-the-rock',mountFile,'later-shrine',y=>y>=1301],
 ['al-aqsa',aqsaFile,'umayyad',y=>y>=715&&y<1301&&!(y>=1015&&y<1022)],
 ['al-aqsa',aqsaFile,'qibli',y=>y>=1301&&!(y>=1937&&y<1943)]]){
 const g=file.scenes.find(s=>s.name===name);restoreSurfaces(g);
 if(id==='al-aqsa'){g.position.set(qibliSite.x,name==='umayyad'?templeMountDeckY-.01:0,qibliSite.z);g.rotation.y=qibliSite.heading;}
 const scaff=g.getObjectByName('scaffold');if(scaff)scaff.visible=false;
 register(id,g,when);
}
for(const id of ['western-arcade','dome-of-the-chain']){
 const file=await load(id),g=file.scenes.find(s=>s.name==='later');restoreSurfaces(g);register(id,g,y=>y>=1301);
}

function geometryGrid(group){
  const cached=cache.get(group);
  if(cached?.y===group.position.y)return cached.grid;
  const grid=new Map(),a=new Vector3(),b=new Vector3(),p=new Vector3();
  group.updateWorldMatrix(true,true);
  const transform=new Matrix4(),instance=new Matrix4();
  function raster(mesh){
    if(!mesh.isMesh)return;
    const pos=mesh.geometry.attributes.position,index=mesh.geometry.index;
    for(let k=0;k<(mesh.isInstancedMesh?mesh.count:1);k++){
    transform.copy(mesh.matrixWorld);if(mesh.isInstancedMesh){mesh.getMatrixAt(k,instance);transform.multiply(instance);}
    for(let i=0;i<(index?.count??pos.count);i+=3){
      a.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(transform);
      b.fromBufferAttribute(pos,index?index.getX(i+1):i+1).applyMatrix4(transform);
      p.fromBufferAttribute(pos,index?index.getX(i+2):i+2).applyMatrix4(transform);
      const denom=(b.z-p.z)*(a.x-p.x)+(p.x-b.x)*(a.z-p.z);
      if(Math.abs(denom)<1e-8)continue;
      const [x0,x1]=cells(Math.min(a.x,b.x,p.x),Math.max(a.x,b.x,p.x));
      const [z0,z1]=cells(Math.min(a.z,b.z,p.z),Math.max(a.z,b.z,p.z));
      for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){
        const x=c(ix),z=c(iz),u=((b.z-p.z)*(x-p.x)+(p.x-b.x)*(z-p.z))/denom,v=((p.z-a.z)*(x-p.x)+(a.x-p.x)*(z-p.z))/denom,w=1-u-v;
        if(Math.min(u,v,w)<-1e-6)continue;
        const y=u*a.y+v*b.y+w*p.y,k=key(ix,iz);
        let g=grid.get(k);if(!g)grid.set(k,g=[y,y,x,z]);else{g[0]=Math.min(g[0],y);g[1]=Math.max(g[1],y);}
      }
    }}
  }
  // A native LOD child may start hidden; its selected root still represents it.
  raster(group);for(const child of group.children)child.traverseVisible(raster);
  for(const [k,g] of grid){
    const floors=(group.userData.pads??[]).filter(({rect:r})=>g[2]>=r.minX&&g[2]<=r.maxX&&g[3]>=r.minZ&&g[3]<=r.maxZ).map(p=>p.floor);
    if(floors.length)g[0]=Math.max(g[0],Math.min(...floors)+.03);
    if(g[1]-g[0]<minHeight)grid.delete(k);
  }
  cache.set(group,{y:group.position.y,grid});return grid;
}
function collision(a,b){
  let count=0,maxDepth=0,volume=0;
  const [small,large]=a.size<b.size?[a,b]:[b,a];
  for(const [k,g] of small){const h=large.get(k);if(!h)continue;
    const height=Math.min(g[1],h[1])-Math.max(g[0],h[0]);
    if(height<minHeight)continue;
    count++;maxDepth=Math.max(maxDepth,height);volume+=height*step*step;
  }
  return count>=minCells?{area:count*step*step,depth:+maxDepth.toFixed(2),volume:+volume.toFixed(1)}:null;
}
const named=new Map(),againstCity=new Map(),cityPairs=new Map();
function record(target,ids,year,hit,other={}){
  const k=ids.join('|'),prev=target.get(k);
  if(prev){prev.last=year;prev.sampleYears++;if(prev.volume<hit.volume)Object.assign(prev,hit,{peak:year},other);}
  else target.set(k,{ids,first:year,last:year,sampleYears:1,peak:year,...hit,...other});
}
const clearings=map.sites.filter(s=>s.at(2026)&&s.span<100&&!s.referenceLocations&&(!(s.subsurfaceFrom<=2026)||s.retainClearing)&&!(s.mappedFrom<=2026));
const oldCity=pointsFrom(oldCityOutline),gateBlocks=new Set([290671706,291746174,1393450805,1545285986]);
const city=[];
for(const [id,height,style,flat] of footprints){
  if(!baseline&&(duplicateFootprints.has(id)||id===southPavilionWay))continue; // Open-sided pavilion, not a solid building prism.
  const points=pointsFrom(flat),xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),r={minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
  const x=(r.minX+r.maxX)/2,z=(r.minZ+r.maxZ)/2;
  if(z>80&&z<232&&x>-228&&x<-136&&!isOnTempleMount(x,z))continue;
  if((baseline||!retainedHostFootprints.has(id))&&clearings.some(s=>s.clearing?Math.abs(x-s.x)<s.clearing[0]/2&&Math.abs(z-s.z)<s.clearing[1]/2:Math.hypot(x-s.x,z-s.z)<s.span*.48))continue;
  const historic=inside(x,z,oldCity)&&!isOnTempleMount(x,z);
  if(gateBlocks.has(id)&&!historic)continue;
  const land=grade(r,2026,historic?undefined:modernTerrainHeight);
  const top=Math.max(cityHeight(x,z)+.1,land.high)+height;
  const bounds=new Box3(new Vector3(r.minX,land.high,r.minZ),new Vector3(r.maxX,top,r.maxZ));
  const grid=new Map(),[x0,x1]=cells(r.minX,r.maxX),[z0,z1]=cells(r.minZ,r.maxZ);
  for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++)if(inside(c(ix),c(iz),points))grid.set(key(ix,iz),[land.high,top]);
  city.push({id,grid,bounds,historic:historic&&(baseline||!modernOnlyFootprints.has(id)),gate:gateBlocks.has(id),x,z});
}
const years=[...new Set([...Object.values(chapters),...map.sites.flatMap(s=>s.steps.map(t=>t.year))])].sort((a,b)=>a-b);
const checked=new Set();
for(const year of years){
  (await map.prepare(year,()=>false,false))();map.root.updateMatrixWorld(true);
  const groups=map.root.children.filter(g=>!g.userData.underground&&!g.userData.mappedSite&&!g.userData.referenceSite&&!g.userData.metricRoute&&g.visible);
  for(const entry of nativeEntries)if(entry.when(year)){
    entry.group.updateWorldMatrix(true,true);groups.push(entry.group);
  }
  const bs=groups.map(g=>new Box3().setFromObject(g));
  for(let i=0;i<groups.length;i++){
    const a=groups[i];checked.add(a.name);
    for(let j=i+1;j<groups.length;j++){
      if(a.name===groups[j].name||!overlap(bs[i],bs[j]))continue;
      const hit=collision(geometryGrid(a),geometryGrid(groups[j]));
      if(hit)record(named,[a.name,groups[j].name].sort(),year,hit,{variants:[a.userData.name,groups[j].userData.name]});
    }
    if(year>=1886)for(const b of city){
      if(year<2011&&!b.historic||year>=2011&&b.gate||!overlap(bs[i],b.bounds))continue;
      const hit=collision(geometryGrid(a),b.grid);
      if(hit)record(againstCity,[a.name,'osm:'+b.id],year,hit,{osmCenter:[b.x,b.z]});
    }
  }
}
for(let i=0;i<city.length;i++)for(let j=i+1;j<city.length;j++){
  const a=city[i],b=city[j];if(a.gate||b.gate||!overlap(a.bounds,b.bounds))continue;
  const hit=collision(a.grid,b.grid);if(hit)record(cityPairs,['osm:'+a.id,'osm:'+b.id],2026,hit);
}
const sort=m=>[...m.values()].sort((a,b)=>b.volume-a.volume);
const summary={samplingMetres:step,minVerticalOverlap:minHeight,minArea:minCells*step*step,years:years.length,catalogueSites:checked.size,nativeIds:[...new Set(nativeEntries.map(e=>e.id))].sort(),excludedSiteIds:map.sites.filter(s=>!checked.has(s.id)).map(s=>s.id),mappedBuildings:city.length,cataloguePairs:sort(named),catalogueMappedPairs:sort(againstCity),mappedPairs:sort(cityPairs)};
const where=process.argv.slice(2).find(a=>!a.startsWith('--'))??'/tmp/jerusalem-overlap-audit.json';
await writeFile(where,JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify({years:summary.years,catalogueSites:summary.catalogueSites,mappedBuildings:summary.mappedBuildings,catalogue:summary.cataloguePairs.length,catalogueMapped:summary.catalogueMappedPairs.length,mapped:summary.mappedPairs.length,top:summary.cataloguePairs.slice(0,15),topMapped:summary.catalogueMappedPairs.slice(0,10)},null,2));
