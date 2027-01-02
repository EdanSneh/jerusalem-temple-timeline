import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Box3,Vector3,Raycaster} from 'three';
import {muslimMarket as spec} from '../src/data/muslim-market.js';
import {footprints} from '../src/data/jerusalem-2026.js';
import {inside,pointsFrom} from '../src/models/site-plan.js';
import {grade,footprint} from '../src/models/ground.js';
import {calendar} from '../src/core/calendar.js';
import catalog from '../src/models/catalog/index.json' with {type:'json'};

const site=calendar(catalog.models).find(s=>s.id==='muslim-market');
assert.equal(site.at(1971),null);
assert.equal(site.at(1972),'representative');
assert.equal(site.at(2026),'representative');
assert.deepEqual([site.x,site.z],spec.anchor);
assert.equal(site.metricRoute,true);
assert.ok(site.span>=100,'Do not clear mapped blocks for a district-scale street');
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:()=>Promise.resolve(null)}));
const bytes=await readFile(new URL('../src/models/catalog/muslim-market.glb',import.meta.url));
const {scene:model}=await loader.parseAsync(Uint8Array.from(bytes).buffer,'');
assert.ok(Math.abs(model.userData.routeLength-328.88)<.1,'Actual OSM route length');
model.position.set(site.x,model.userData.baseY,site.z);
model.updateMatrixWorld(true);
const bounds=new Box3().setFromObject(model), size=bounds.getSize(new Vector3());
assert.ok(size.z>325 && size.z<330 && size.x<22,'Narrow north-south alignment follows gently curving mapped street');
const nearby=footprints.map(([id,,,flat])=>[id,pointsFrom(flat)]).filter(([,p])=>
  Math.min(...p.map(a=>a[0]))<bounds.max.x && Math.max(...p.map(a=>a[0]))>bounds.min.x &&
  Math.min(...p.map(a=>a[1]))<bounds.max.z && Math.max(...p.map(a=>a[1]))>bounds.min.z);
const down=new Vector3(0,-1,0);
model.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const a=mesh.geometry.attributes.position;
  const v=i=>new Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
  assert.ok(!mesh.geometry.index,'Expected explicit triangle strip for spatial clearance check');
  for(let i=0;i<a.count;i+=3) {
    const [p,q,r]=[v(i),v(i+1),v(i+2)];
    for(const t of [p,q,r]) {
      const h=grade(footprint(t.x,t.z,.02,.02),2026).high;
      assert.ok(Math.abs(t.y-h-.115)<.003,'Keep pavement on local grade, not a floating market hall');
    }
    // Test vertices plus interior samples; verify the tapered corridor is
    // outside adjacent footprint polygons rather than deleting those buildings.
    for(let j=0;j<=5;j++)for(let k=0;k<=5-j;k++) {
      const x=p.x+(q.x-p.x)*j/5+(r.x-p.x)*k/5,z=p.z+(q.z-p.z)*j/5+(r.z-p.z)*k/5;
      for(const [id,poly] of nearby)assert.ok(!inside(x,z,poly),'Market paving crosses '+id);
    }
  }
});
for(let i=1;i<spec.route.length;i++){
  const a=spec.route[i-1],b=spec.route[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let j=1;j<=Math.ceil(l/2);j++){
    const t=(j-.5)/Math.ceil(l/2), x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
    const hit=new Raycaster(new Vector3(x,100,z),down).intersectObject(model,true)[0];
    assert.ok(hit,'Continuous paving at '+x+' '+z);
    assert.ok(Math.abs(hit.point.y-grade(footprint(x,z,.02,.02),2026).high)<.22);
  }
}
console.log('Beit HaBad market: 329m registered route, narrow tapered pavement, retained neighboring footprint polygons, continuous ground and renovation dates verified.');
