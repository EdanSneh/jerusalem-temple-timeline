import { modelPath } from '../models/catalog/path.js';
import { assetURL } from './asset-url.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { grade, footprint } from '../models/ground.js';
import { masonryTexture } from '../textures/stone-textures.js';
import { historicalJaffaPlaques } from '../models/jaffa-signs.js';
import { restoreSurfaces } from '../models/landmark.js';
import { fitStudy } from './foundations.js';
import { hurvaView } from '../models/hurva.js';
import { gates, approach } from '../models/old-city-sites.js';
import { calendar } from './calendar.js';
import { passages } from '../data/passage-studies.js';
import { distantLandmarks } from '../data/distant-landmarks.js';
import { detailDemand, worldBounds } from './distance-lod.js';
import { passageReference } from '../models/passage-reference.js';
import { buildWesternWallTour,publicTourOrigin } from '../models/western-wall-tour.js';

const folder = new URL('../models/catalog/', import.meta.url);
const loader = new GLTFLoader();
import { pilgrimageChurches } from "../data/pilgrimage-churches.js";
const labels = {
  ...Object.fromEntries(Object.entries(pilgrimageChurches).map(([id, site]) => [id, site.label])),
  'dome-of-the-rock': 'Dome of the Rock',
  'terra-sancta': 'Terra Sancta Museum',
  'saint-james': 'Cathedral of Saint James',
  'al-aqsa': 'Al-Aqsa Mosque',
  hurva: 'Hurva Synagogue',
  'all-nations': 'Church of All Nations',
  'mary-magdalene': 'St. Mary Magdalene',
  'tower-of-david': 'Tower of David',
  'wilsons-arch': 'Wilson’s Arch prayer hall',
  'wall-tunnels': 'Western Wall Tunnels',
  'al-kas': 'Al-Kas Fountain',
  'holy-sepulchre': 'Church of the Holy Sepulchre',
  omar: 'Mosque of Omar',
  'jaffa-clock': 'Jaffa Gate clock tower',
  'russian-ascension': 'Russian Candle',
  'byu-center': 'BYU Center',
  ymca: 'YMCA',
};
const title = (id) => labels[id] ?? id.replaceAll('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase());

// Retain the higher detail native reconstructions in the periods they cover.
function native(id, year) {
  if (['second-temple', 'royal-stoa', 'antonia'].includes(id)) return year >= -18 && year < 135;
  if (['temple-mount', 'southern-wall', 'western-wall'].includes(id)) return year >= -20;
  if (id === 'dome-of-the-rock') return year >= 691 && !(year >= 1015 && year < 1022);
  if (id === 'al-aqsa')
    return year >= 715 && !(year >= 1015 && year < 1022) && !(year >= 1937 && year < 1943);
  if (['dome-of-the-chain', 'western-arcade'].includes(id)) return year >= 1301;
  if (['olives-cemetery', 'russian-ascension', 'mary-magdalene', 'western-plaza'].includes(id)) return true;
  if (id === 'all-nations') return year >= 1924;
  if (id === 'augusta-victoria') return year < 1967 || year >= 1988;
  if (id === 'hebrew-university') return year <= 1925;
  if (id === 'mughrabi-quarter') return year >= 1886;
  if (id === 'hurva') return (year >= 1864 && year < 1948) || year >= 2010;
  if (id === 'dormition') return year >= 1910;
  // The dated routes and the later mapped fabric replace the generic wall proxy.
  if (id === 'city-walls' || id === 'city-of-david-defences') return true;
  if ((id === 'broad-wall' || id === 'israelite-tower') && year >= -725 && year < -150) return true;
  if (year >= 2011 && (Object.hasOwn(gates, id) || id === 'holy-sepulchre' || id === 'deir-sultan' || id === 'omar' || id === 'chain-street' || id === 'al-kas')) return true;
  if (id === 'mughrabi-bridge') return year >= 2012;
  if (id === 'wilsons-arch') return year >= 2011;
  if (id === 'scopus-water-tower') return year === 2026;
  return false;
}

// The clock rests on the gate, and the earlier temple on its contemporary platform.
function positionStudy(site, group, next) {
  const { x, z } = group.userData.referenceLocation ?? site;
  let y = group.userData.baseY;
  const parent = { 'jaffa-clock': 'jaffa-gate', 'second-temple': 'temple-mount' }[site.id];
  let support;
  if (parent) {
    support = [...next.values()].find((model) => model.name === parent);
    if (support) {
      support.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(new THREE.Vector3(x, 500, z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(support)[0];
      if (hit) y = Math.max(y, hit.point.y - 0.015);
    }
  }
  group.position.set(x, y, z);
  return support;
}

// Merge the small mesh parts once per scene, preserving UVs and material groups.
function batch(root) {
  root.updateMatrixWorld(true);
  const parts = new Map();
  root.traverse((child) => {
    if (!child.isMesh) return;
    if (!parts.has(child.material)) parts.set(child.material, []);
    parts.get(child.material).push(child.geometry.clone().applyMatrix4(child.matrixWorld));
  });
  const group = new THREE.Group();
  for (const [material, geometries] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

async function loadIndex() {
  const url = assetURL('index.json', folder);
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error('Landmark catalogue unavailable (HTTP ' + response.status + ').');
  return response.json();
}

export async function createMapLandmarks(scene, assets, options={}) {
  const lodEnabled=options.lod??!assets;
  const stone = new THREE.MeshStandardMaterial({ color: 0xb9a787, map: assets ? null : masonryTexture() });
  const { models } = assets ?? (await loadIndex());
  const sites = calendar(models);
  const root = new THREE.Group();
  scene.add(root);
  const cache = new Map(), coarseCache=new Map();
  const canLOD=site=>lodEnabled&&distantLandmarks.has(site.id);
  // Symbolic surface guide only; subterranean cutaway models belong in the
  // gallery, not as giant above-ground arches on an invented foundation.
  const passageGuide = new THREE.Group();
  passageGuide.userData.noCollision = true;
  passageGuide.name = 'Schematic underground passage route';
  scene.add(passageGuide);
  const closeStudy=new THREE.Group();closeStudy.name='Selected metric passage cutaway';
  closeStudy.userData.noCollision=true;scene.add(closeStudy);
  const closeAssets=new Map();
  let guideKey,hiddenMarker,publicTour;
  async function preparePassage(id) {
    if(!passages[id]||closeAssets.has(id))return;
    const file=assets?await assets.load(id):await loader.loadAsync(assetURL(modelPath(id,models[id]),folder));
    const mesh=file.scenes.find(s=>s.name==='cutaway')??file.scenes.find(s=>s.name==='section');
    if(!mesh)throw new Error('Missing passage cutaway: '+id);
    closeAssets.set(id,mesh);
  }
  function studyBase(site,year) {
    const spec=passages[site.id];
    return grade(footprint(site.x,site.z,spec.width+1,spec.sectionLength+1),year).high+2;
  }
  function showPassage(id,year,mode='route') {
    const spec=passages[id];
    const site=sites.find(s=>s.id===id);
    const enabled=spec?.route && (spec.routeFrom===undefined||year>=spec.routeFrom) && site?.at(year);
    const showClose=mode==='cutaway'&&spec&&site?.at(year)&&closeAssets.has(id);
    const showTour=mode==='tour'&&id==='wall-tunnels'&&year>=1996&&site?.at(year);
    const key=showTour?'public-tour':showClose?id+':'+year+':cutaway':enabled?id+':'+year+':route':null;
    if(guideKey===key)return;
    guideKey=key;
    if(hiddenMarker){hiddenMarker.visible=true;hiddenMarker=null;}
    if(publicTour)publicTour.visible=Boolean(showTour);
    for(const object of [...passageGuide.children]){
      object.geometry.dispose();object.material.dispose();passageGuide.remove(object);
    }
    const reference=closeStudy.getObjectByName('1.75 m reference figure');
    if(reference){reference.traverse(o=>{if(o.geometry)o.geometry.dispose();});reference.children[0].material.dispose();}
    closeStudy.clear();
    if(showTour){
      if(!publicTour){publicTour=buildWesternWallTour();scene.add(publicTour);}
      publicTour.visible=true;return;
    }
    if(showClose) {
      const mesh=closeAssets.get(id).clone(true);
      mesh.position.set(site.x,studyBase(site,year),site.z);
      mesh.userData.landmark=id;closeStudy.add(mesh);
      hiddenMarker=mounted.get(site);if(hiddenMarker)hiddenMarker.visible=false;
      const figure=passageReference(spec);
      if(figure){figure.position.add(mesh.position);closeStudy.add(figure);}
      return;
    }
    if(!enabled)return;
    const vertices=spec.route.map(([x,z])=>new THREE.Vector3(x,grade(footprint(x,z,.2,.2),year).high+.25,z));
    const curve=new THREE.CurvePath();
    for(let i=1;i<vertices.length;i++)curve.add(new THREE.LineCurve3(vertices[i-1],vertices[i]));
    const geometry=new THREE.TubeGeometry(curve,vertices.length*2,1.6,6,false);
    const material=new THREE.MeshBasicMaterial({color:0x19c5da,depthTest:false,transparent:true,opacity:.98});
    const trace=new THREE.Mesh(geometry,material);
    trace.renderOrder=100;
    passageGuide.add(trace);
    for(const v of [vertices[0],vertices.at(-1)]){
      const marker=new THREE.Mesh(new THREE.SphereGeometry(3.5,12,8),
        new THREE.MeshBasicMaterial({color:0x21b7c7,depthTest:false}));
      marker.position.copy(v);marker.renderOrder=101;passageGuide.add(marker);
    }
  }
  function undergroundStudy(site,mapped=false) {
    const variants=new Map();
    return (name,year)=>{
      const epoch=[-20,1301,1886,1967,2026].findLast(y=>year>=y);
      const referenceLocation=site.referenceLocations?.findLast(location=>location.year<=year);
      const key=name+':'+epoch+':'+(referenceLocation?.year??'');
      if(!variants.has(key)){
        // A small cyan survey-location symbol, not a reconstruction of an
        // entrance or a terrain cut. Interaction remains available by finder
        // and inspection; the true-scale section is in the linked gallery.
        const group=new THREE.Group();
        group.name=site.id;
        const size=referenceLocation?1.8:.9, height=.12;
        const {x,z}=referenceLocation??site;
        const baseY=grade(footprint(x,z,size,size),year).high+.025;
        const symbol=new THREE.Mesh(new THREE.CylinderGeometry(size/2,size/2,height,16),
          new THREE.MeshBasicMaterial({color:0x298f9d,depthTest:!referenceLocation,depthWrite:!referenceLocation}));
        symbol.position.y=height/2;symbol.name=referenceLocation?'Institution location marker':mapped?'Mapped district reference marker':'Approximate underground site marker';
        if(referenceLocation)symbol.renderOrder=101;
        group.add(symbol);
        group.userData={landmark:site.id,name,baseY,height,pads:[],underground:!mapped&&!referenceLocation,mappedSite:mapped,referenceSite:Boolean(referenceLocation),referenceLocation,noCollision:true};
        variants.set(key,group);
      }
      return variants.get(key);
    };
  }
  const mounted = new Map();
  function load(site, coarse=false) {
    const store=coarse?coarseCache:cache;
    if (!store.has(site.id)) {
      const spec=passages[site.id];
      if(site.referenceLocations||(spec && spec.kind!=='trough')||(site.subsurfaceFrom!==undefined&&site.subsurfaceFrom<=site.steps[0].year)){
        store.set(site.id,Promise.resolve(undergroundStudy(site)));
        return store.get(site.id);
      }
      const asset = (assets ? assets.load(site.id,coarse) : loader.loadAsync(assetURL(coarse?'../lod/'+site.id+'.glb':modelPath(site.id, models[site.id]), folder)))
        .then((file) => {
          // The water tower uses a fitted study before the 2026 reconstruction.
          const study = spec ? file.scenes.find(s => s.name === 'section') : site.id === 'scopus-water-tower' ? file.scenes.find(s => s.name === 'study') : file.scene;
          const size = new THREE.Box3().setFromObject(study).getSize(new THREE.Vector3());
          const scale = spec || study.userData.registeredMetres ? 1 : site.span / Math.max(size.x, size.z);
          const variants = new Map();
          const preparedSurfaces=new WeakSet();
          function prepareSurface(source){
            if(!assets&&!coarse&&!preparedSurfaces.has(source)){restoreSurfaces(source);preparedSurfaces.add(source);}
            return source;
          }
          const below=site.subsurfaceFrom!==undefined?undergroundStudy(site):null;
          const mapped=site.mappedFrom!==undefined?undergroundStudy(site,true):null;
          return (name, year) => {
            if(below&&year>=site.subsurfaceFrom)return below(name,year);
            if(mapped&&year>=site.mappedFrom)return mapped(name,year);
            if (site.metricRoute) {
              if (!variants.has(name)) {
                const source = prepareSurface(file.scenes.find(s => s.name === name));
                const height = new THREE.Box3().setFromObject(source).getSize(new THREE.Vector3()).y;
                // Real route meshes already contain their own local heading,
                // physical metre scale and graded elevation. Re-fitting them
                // would rotate/stretch roads and create enormous foundations.
                const group = new THREE.Group();
                group.add(source.clone());
                group.name = site.id;
                group.userData = { landmark: site.id, name, metricRoute: true,
                  baseY: source.userData.baseY, height, pads: [], routeLength: source.userData.routeLength };
                group.traverse(mesh => { if (mesh.isMesh) mesh.receiveShadow = true; });
                variants.set(name, group);
              }
              return variants.get(name);
            }
            // Only cache a new mesh when a supporting surface can change here.
            const nearMount = Math.abs(site.x) <= 300 + site.span && Math.abs(site.z) <= 300 + site.span;
            const epoch = (nearMount ? [-20, 1301, 1886, 1967, 2026] : [1886, 2026]).findLast(
              (y) => year >= y,
            );
            const key = name + ':' + epoch;
            if (!variants.has(key)) {
              const source = prepareSurface(name === 'representative' ? study : file.scenes.find((s) => s.name === name));
              if (site.metricBuilding) {
                const group = batch(source);
                const bounds = new THREE.Box3().setFromObject(group);
                group.name = site.id;
                group.userData = { name, landmark: site.id, metricBuilding: true,
                  baseY: source.userData.baseY, height: bounds.max.y - bounds.min.y, pads: [] };
                variants.set(key, group);
                return group;
              }
              const scaleY = scale;
              const { model, ...info } = fitStudy(
                source,
                site,
                models[site.id].form,
                year,
                scale,
                scaleY,
                stone,
              );
              const group = batch(model);
              group.name = site.id;
              group.userData = { ...info, name, landmark: site.id };
              if (site.id === 'jaffa-gate') historicalJaffaPlaques(group,year);
              variants.set(key, group);
            }
            const group = variants.get(key);
            if (site.id === 'jaffa-gate') historicalJaffaPlaques(group, year);
            return group;
          };
        })
        .catch((error) => {
          store.delete(site.id);
          throw new Error('Could not load the model for ' + site.title + '.', { cause: error });
        });
      store.set(site.id, asset);
    }
    return store.get(site.id);
  }
  const levels=new Map();let pendingCount=0;
  async function prepare(year, cancelled, play, progress) {
    const visible = sites.filter((s) => s.at(year) && !native(s.id, year));
    const next = new Map();
    const departures = [];
    // Explicit play can revisit a removal even if its landmark is no longer on screen.
    if (play) {
      for (const site of sites) {
        if (!site.steps.some((step) => step.year === year) || site.at(year)) continue;
        const prior = site.at(year === 1 ? -1 : year - 1);
        if (!prior) continue;
        const get = await load(site,canLOD(site));
        if (cancelled()) return;
        departures.push({ site, group: get(prior, year) });
      }
    }
    let cursor = 0;
    async function worker() {
      while (cursor < visible.length && !cancelled()) {
        const site = visible[cursor++];
        const get = await load(site,canLOD(site));
        if (cancelled()) return;
        next.set(site, get(site.at(year), year));
        progress?.(next.size, visible.length);
      }
    }
    await Promise.all(Array.from({ length: 8 }, worker));
    // Do not mutate the displayed map until both the city and the models are ready.
    return () => {
      root.clear();
      for(const [site,state] of levels){
        if(state.full)state.full.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
        cache.delete(site.id);
      }
      levels.clear();
      const targets = [];
      for (const [site, group] of next) {
        const {x,z}=group.userData.referenceLocation??site;
        group.position.set(x,group.userData.baseY,z);
      }
      for (const [site, group] of next) {
        const support = positionStudy(site, group, next);
        root.add(group);
        const depth = site.metricRoute ? 3 : group.userData.height;
        if (
          play
            ? site.steps.some((step) => step.year === year)
            : mounted.get(site)?.userData.name !== group.userData.name
        )
          targets.push({ group, depth, support });
      }
      for (const { site, group } of departures) {
        positionStudy(site, group, next);
        targets.push({ group, depth: group.userData.height, removeFrom: root });
      }
      mounted.clear();
      for (const [site, group] of next) {
        mounted.set(site, group);
        if(canLOD(site)&&!group.userData.noCollision)levels.set(site,{coarse:group,bounds:worldBounds(group),year});
      }
      return targets;
    };
  }
  function updateLOD(camera,year,selected,human,onChange,occluded,canSwap=()=>true) {
    if(!lodEnabled)return;
    // Bound concurrent decoding and fitting; selected model gets first slot.
    let occlusionChecks=0;
    const entries=[...levels.entries()].sort(([a,sa],[b,sb])=>(b.id===selected)-(a.id===selected)||sa.bounds.distanceToPoint(camera.position)-sb.bounds.distanceToPoint(camera.position));
    for(const [site,state] of entries){
      if(state.year!==year)continue;
      let want=detailDemand(camera,state.bounds,site.span,site.id===selected,Boolean(state.full),human);
      if(want&&occluded&&site.id!==selected&&state.bounds.distanceToPoint(camera.position)>90){
        const key=camera.position.toArray().map(n=>Math.floor(n/6)).join(',');
        if(state.occlusionKey!==key&&occlusionChecks<1){state.occlusionKey=key;state.occluded=occluded(camera.position,state.bounds);occlusionChecks++;}
        if(state.occlusionKey===key&&state.occluded)want=false;
      }
      state.want=want;
      if(!want&&state.full){
        root.remove(state.full);root.add(state.coarse);mounted.set(site,state.coarse);
        state.full.traverse(o=>{if(o.isMesh)o.geometry.dispose();});state.full=null;
        cache.delete(site.id);onChange(false);
      }
      if(!want||state.full||state.loading||pendingCount>=2||state.failedUntil>performance.now())continue;
      state.loading=true;pendingCount++;
      load(site).then(get=>{
        if(levels.get(site)!==state){return;}
        if(!state.want||!canSwap()){cache.delete(site.id);return;}
        const full=get(site.at(year),year);
        full.position.copy(state.coarse.position);
        root.remove(state.coarse);root.add(full);mounted.set(site,full);state.full=full;
        onChange(state.bounds.distanceToPoint(camera.position)<35);
      }).catch(error=>{console.warn('Detailed landmark unavailable:',site.id,error);state.failedUntil=performance.now()+3000;})
      .finally(()=>{state.loading=false;pendingCount--;onChange(false);});
    }
  }
  function view(site, year,mode='route') {
    const spec=passages[site.id];
    const referenceLocation=site.referenceLocations?.findLast(location=>location.year<=year);
    if(referenceLocation){
      const {x,z}=referenceLocation;
      const y=grade(footprint(x,z,105,70),year).high;
      // Frame the existing convent and neighboring chapels from above,
      // rather than looking through terrain-height walls at the room marker.
      return {title:title(site.id),position:[x+28,y+104,z+66],focus:[x,y+4,z],fov:43};
    }
    if(site.id==='wall-tunnels'&&mode==='tour'&&year>=1996){
      const [x,y,z]=publicTourOrigin;return {title:'Western Wall public archaeological tour',position:[x,y+1.7,z+1.5],focus:[x,y+1.7,z+12],fov:73,minDistance:1};
    }
    if(spec&&mode==='cutaway'){
      const x=site.x,z=site.z,y=studyBase(site,year),d=Math.max(11,spec.sectionLength*1.3,spec.width*2.1);
      return {title:title(site.id),position:[x+d*.43,y+spec.height+d*.65,z+d*1.45],focus:[x,y+spec.height*.17,z],fov:38};
    }
    if(spec?.route && (spec.routeFrom===undefined||year>=spec.routeFrom) && site.at(year)){
      const xs=spec.route.map(p=>p[0]),zs=spec.route.map(p=>p[1]);
      const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
      const span=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs));
      const y=grade(footprint(x,z,.2,.2),year).high;
      const distance=span*1.7;
      return {title:title(site.id),position:[x+distance*.32,y+distance*.9,z+distance*.4],focus:[x,y,z],fov:42};
    }
    if(year>=2011&&site.id==='wilsons-arch')return {title:'Wilson’s Arch prayer hall',position:[-158.5,-18.0,91.7],focus:[-157,-18.0,78],fov:72,minDistance:2};
    if (year >= 2010 && site.id === 'hurva') return hurvaView;
    if (site.id === 'saint-james') {
      if(year>=2011) return {title:title(site.id),position:[-667.1,25.9,342.6],focus:[-661.5,27.3,351.5],fov:74,minDistance:2};
      const {x,z}=site;
      const y=grade(footprint(x,z,38,29),year).high;
      return {title:title(site.id),position:[x-43,y+49,z+25],focus:[x-3,y+6,z],fov:41};
    }
    const entrance = year >= 2011 && approach(site.id);
    if (entrance) return { title: title(site.id), ...entrance };
    const { x, z, span } = site;
    if (site.metricRoute && mounted.has(site)) {
      const bounds = new THREE.Box3().setFromObject(mounted.get(site));
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const distance = Math.max(size.x, size.z) * 1.14;
      return { title: title(site.id), focus: center.toArray(), fov: 48,
        position: [center.x + distance * 0.44, center.y + distance * 0.93, center.z + distance * 0.55] };
    }
    const h = mounted.get(site)?.userData.height ?? (site.id === 'jaffa-clock' ? 24 : span * 0.6);
    const distance = Math.max(span, h, 15) * 2.35;
    const y =
      (mounted.get(site)?.position.y ?? grade(footprint(x, z, span, span), year).high) +
      h * 0.27 -
      span * 0.07;
    if (['jaffa-clock', 'jaffa-gate'].includes(site.id))
      return { title: title(site.id), position: [x - 36, y + 30, z - 44], focus: [x, y, z], fov: 39 };
    const side = ['orson-hyde', 'givati', 'tomb-of-mary'].includes(site.id) ? -1 : 1;
    const offsetZ = site.id === 'acra' ? -distance : distance;
    return {
      title: title(site.id),
      position: [x + side * distance * 0.55, y + distance * 0.72, z + offsetZ],
      focus: [x, y, z],
      fov: 40,
    };
  }
  for (const site of sites) site.title = title(site.id);
  return { root, sites, models, prepare, view, showPassage, preparePassage, updateLOD };
}
