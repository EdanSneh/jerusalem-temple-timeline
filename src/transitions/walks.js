import { Box3,MathUtils,Raycaster,Vector3 } from 'three';
import { viaWalk } from '../data/via-dolorosa-route.js';
import { kotelMainRoute,rooftopApproach,galiciaStairs } from '../models/kotel-route.js';

const kotelWalk=kotelMainRoute.flatMap((r,i)=>i?r.points.slice(1):r.points);
// Inside the public plaza, the mapped sidewalk line ends just north of the
// 16 physical terrace steps. Walk a few metres south to their actual treads
// rather than dropping vertically off the upper court's northern corner.
kotelWalk.splice(kotelWalk.length-2,0,[-226.8,116.4],[-218.5,114.8]);
// Continue along the public OSM rooftop's L-shaped deck to the exposed
// northwest edge of its eastern section. The former landing-side endpoint
// looked through the backs of adjacent houses instead of the real overlook.
export const galiciaOverlook=[-451,85.9];
export const galiciaDomeFocus=[-56,34,-33];
const roofWalk=[...rooftopApproach.points,galiciaStairs.points[1],[-466.9,114.1],[-465,112],[-460.3,107.1],[-460.3,100.2],[-450.2,99.9],galiciaOverlook];
const eyeHeight=1.7;
const pace=6.2; // compressed time, eye-level throughout
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const heading=(a,b)=>Math.atan2(b[0]-a[0],-(b[1]-a[1]));
export const datedWalks=[
 {id:'via-dolorosa-walk',year:2026,title:'Walk the Via Dolorosa',points:viaWalk,
  supportNames:['via-dolorosa','Holy Sepulchre public parvis paving'],arrivalTitle:'Arrived at the Church of the Holy Sepulchre',
  summary:'Traditional Stations of the Cross, from the school entrance to the Holy Sepulchre. A compressed street-level walk; the historical route of Jesus is uncertain.'},
 {id:'jaffa-kotel-walk',year:2026,title:'Walk from Jaffa Gate to the Kotel',points:kotelWalk,
  supportNames:['kotel-setts','market','Kotel public stairs','courts-2026'],arrivalTitle:'Arrived at the Western Wall Plaza',
  summary:'From Jaffa Gate along David Street and Chain Street, down the public stairs to the Western Wall Plaza.'},
 {id:'galicia-rooftop-walk',year:2026,title:'Walk up to the Galicia rooftop',quickTitle:'Galicia rooftop',points:roofWalk,
  supportNames:['kotel-setts','market','Galicia public rooftops'],
  endYaw:Math.atan2(galiciaDomeFocus[0]-galiciaOverlook[0],galiciaOverlook[1]-galiciaDomeFocus[2]),endFocus:galiciaDomeFocus,endFov:48,endHold:6,arrivalTitle:'Arrived on the Galicia rooftop',
  summary:'From David Street along Chabad Street, up the public iron stairs and across the rooftop to the Dome of the Rock viewpoint.'},
];

// Arc length, not a timer per waypoint, controls travel. The head leads the
// feet smoothly into corners while translation continues. The two intentional
// station retraces are split out because a true U-turn has no forward chord.
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const mix=(a,b,t)=>[MathUtils.lerp(a[0],b[0],t),MathUtils.lerp(a[1],b[1],t)];
function makeRun(points,canRound){
 const nodes=[points[0]],turns=[];let length=0,rounded=0;
 function append(p){const d=distance(nodes.at(-1),p);if(d>.00001){length+=d;nodes.push(p);}}
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1],d=Math.abs(angleDelta(heading(a,b),heading(b,c)));
  const trim=Math.min(.48,distance(a,b)*.22,distance(b,c)*.22);
  if(canRound&&d>.09&&d<2.15&&trim>.07){
   const p=mix(b,a,trim/distance(a,b)),q=mix(b,c,trim/distance(b,c));
   const curve=Array.from({length:7},(_,j)=>{const u=j/6;return mix(mix(p,b,u),mix(b,q,u),u);});
   if(canRound(curve,[p,b,q])){
    append(p);const start=length;curve.slice(1).forEach(append);
    turns.push({s:(start+length)/2,angle:d});rounded++;continue;
   }
  }
  append(b);if(d>.035)turns.push({s:length,angle:d});
 }
 append(points.at(-1));
 const rows=[{s:0,p:nodes[0]}];let total=0;
 for(let i=1;i<nodes.length;i++){total+=distance(nodes[i-1],nodes[i]);rows.push({s:total,p:nodes[i]});}
 function atDistance(s){
  s=MathUtils.clamp(s,0,total);
  const i=Math.max(1,rows.findIndex(r=>r.s>=s));
  const a=rows[i-1],b=rows[i]??rows.at(-1);
  return mix(a.p,b.p,(s-a.s)/(b.s-a.s||1));
 }
 function yawAt(s){
  // A broad asymmetric chord anticipates the turn, even if the narrow street
  // requires the exact mapped corner rather than a rounded body trajectory.
  const a=atDistance(s-1.9),b=atDistance(s+2.8);
  return distance(a,b)>.001?heading(a,b):heading(points[0],points[1]);
 }
 return {total,turns,atDistance,yawAt,breaks:rows.map(r=>r.s),rounded};
}
export function walkTrack(points,{endYaw,endHold=0,canRound}={}){
 const clean=points.filter((p,i)=>!i||distance(p,points[i-1])>.001);
 const runs=[];let start=0;
 for(let i=1;i<clean.length-1;i++){
  const change=Math.abs(angleDelta(heading(clean[i-1],clean[i]),heading(clean[i],clean[i+1])));
  if(change>3.05){runs.push(clean.slice(start,i+1));start=i;}
 }
 runs.push(clean.slice(start));
 const pieces=[];let time=0,lastYaw,rounded=0;
 const addTurn=(p,to,duration,kind)=>{
  const from=lastYaw,delta=angleDelta(from,to);
  pieces.push({start:time,end:time+duration,a:p,b:p,yaw:to,from,delta,turn:true,kind});time+=duration;lastYaw=to;
 };
 for(let j=0;j<runs.length;j++){
  const run=makeRun(runs[j],canRound);rounded+=run.rounded;
  if(j)addTurn(runs[j][0],run.yawAt(0),.65+Math.abs(angleDelta(lastYaw,run.yawAt(0)))*.45,'retrace');
  const n=Math.ceil(run.total/.42);
  const edges=[...new Set([...run.breaks,...Array.from({length:n+1},(_,i)=>run.total*i/n)])].sort((a,b)=>a-b);
  for(let i=0;i<edges.length-1;i++){
   const s=edges[i],e=edges[i+1],m=(s+e)/2;if(e-s<1e-6)continue;
   let speed=pace;
   for(const turn of run.turns){
    const proximity=1-MathUtils.smoothstep(Math.abs(m-turn.s),0,3.3);
    const severity=MathUtils.smoothstep(turn.angle,.12,1.55);
    speed=Math.min(speed,pace*(1-.52*proximity*severity));
   }
   // Approach a reversal/destination gradually. Movement never stops until
   // the deliberate turn or the final arrival.
   speed*=.34+.66*MathUtils.smoothstep(m,0,3.5);
   speed*=.30+.70*MathUtils.smoothstep(run.total-m,0,4.2);
   const dt=(e-s)/speed;
   const a=run.atDistance(s),b=run.atDistance(e);
   const from=run.yawAt(s),yaw=run.yawAt(e);
   pieces.push({start:time,end:time+dt,a,b,from,yaw,delta:angleDelta(from,yaw),kind:'walk'});
   time+=dt;lastYaw=yaw;
  }
 }
 if(Number.isFinite(endYaw)){
  addTurn(clean.at(-1),endYaw,2.0,'arrival-pan');
  if(endHold>0){const a=clean.at(-1);pieces.push({start:time,end:time+endHold,a,b:a,from:endYaw,yaw:endYaw,delta:0,kind:'hold'});time+=endHold;}
 }
 function at(t){
  let lo=0,hi=pieces.length-1;
  while(lo<hi){const m=(lo+hi)>>1;if(t<pieces[m].end)hi=m;else lo=m+1;}
  const p=pieces[lo],u=MathUtils.clamp((t-p.start)/(p.end-p.start),0,1);
  const [x,z]=mix(p.a,p.b,u);
  return {x,z,yaw:p.from+p.delta*(p.turn?MathUtils.smoothstep(u,0,1):u),kind:p.kind,progress:u};
 }
 return {duration:time,at,pieces,rounded};
}

// Explicit surfaces only, so a bridge roof, awning or tall building can never
// become the walking floor. The mesh query uses the already mounted year.
export function findWalkSupports(scene,walk,extra=[]){
 const supports=[];
 scene.traverseVisible(o=>{if(walk.supportNames.includes(o.name))supports.push(o);});
 return [...new Set([...supports,...extra])];
}
export function floorSampler(supports,{exact=false}={}){
 const ray=new Raycaster(),origin=new Vector3(),down=new Vector3(0,-1,0);
 function direct(x,z){
  ray.set(origin.set(x,300,z),down);
  let y;for(const h of ray.intersectObjects(supports,true)){
   if(h.face?.normal && h.face.normal.y<-.01)continue;
   y=h.point.y;break;
  }
  return y;
 }
 return (x,z)=>{
  let y=direct(x,z);if(Number.isFinite(y)||exact)return y;
  for(const d of [.015,.05,.12])for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
   y=direct(x+a*d,z+b*d);if(Number.isFinite(y))return y;
  }
 };
}
// Optional sub-half-metre corner rounding is only used where the actual
// support mesh and two lines at body/eye height confirm room. The fallback
// remains the original centerline, but its heading still turns while moving.
function cornerValidator(scene,supports){
 if(!scene)return undefined;
 const floor=floorSampler(supports,{exact:true}),meshes=[],ray=new Raycaster();
 scene.updateMatrixWorld(true);
 scene.traverseVisible(m=>{
  if(!m.isMesh||m.userData.noCollision||m.material?.visible===false)return;
  if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
  if(m.isInstancedMesh&&!m.boundingBox)m.computeBoundingBox();
  const box=(m.isInstancedMesh?m.boundingBox:m.geometry.boundingBox).clone().applyMatrix4(m.matrixWorld);
  meshes.push({m,box});
 });
 return (curve,original)=>{
  let prior;
  for(let i=0;i<curve.length;i++){
   const p=curve[i],expected=i<3?mix(original[0],original[1],i/3):mix(original[1],original[2],(i-3)/3);
   const y=floor(...p),base=floor(...expected);
   if(!Number.isFinite(y)||!Number.isFinite(base)||Math.abs(y-base)>.18)return false;
   if(prior){
    for(const h of [.85,1.7]){
     const a=new Vector3(prior.p[0],prior.y+h,prior.p[1]),b=new Vector3(p[0],y+h,p[1]);
     const d=b.clone().sub(a),length=d.length();if(length<.001)continue;
     const box=new Box3().setFromPoints([a,b]).expandByScalar(.03);
     ray.set(a,d.normalize());ray.near=.001;ray.far=length;
     if(ray.intersectObjects(meshes.filter(v=>v.box.intersectsBox(box)).map(v=>v.m),false).length)return false;
    }
   }
   prior={p,y};
  }
  return true;
 };
}
// Ground samples maintain constant eye height across actual stair geometry;
// small sub-step interpolation avoids a staircase-shaped camera jerk.
export function createWalkAnimation(walk,{camera,controls,supports,scene,applyLens,onError}){
 const track=walkTrack(walk.points,{...walk,canRound:cornerValidator(scene,supports)}),floor=floorSampler(supports);
 let originalNear,originalMin,previousFloor,lastLens;
 const phase={date:'2026 CE',title:walk.title,summary:walk.summary};
 const sample=t=>{
  const p=track.at(t);let y=floor(p.x,p.z);
  // Shared pavement edges can be infinitesimally outside a triangle due to
  // floating-point roundoff; sample back/forward along the same centerline.
  if(!Number.isFinite(y))for(const dt of [.012,-.012,.035,-.035,.075,-.075]){
   const q=track.at(MathUtils.clamp(t+dt,0,track.duration));y=floor(q.x,q.z);if(Number.isFinite(y))break;
  }
  return {...p,y};
 };
 return {
  walking:true,duration:track.duration,phaseAt:()=>phase,track,sample,
  animate(t){
   const p=sample(t);
   if(!Number.isFinite(p.y)){onError?.(p);return;}
   if(originalNear===undefined){
    originalNear=camera.near;originalMin=controls.minDistance;
    camera.near=.08;controls.minDistance=2;applyLens(70);lastLens=70;camera.updateProjectionMatrix();
   }
   // Follow the actual surface. A very small easing radius softens tread changes
   // without floating over a stair flight or moving off the mapped line.
   let y=p.y;
   if(previousFloor!==undefined) {
    const near=sample(Math.min(track.duration,t+.045));
    if(Number.isFinite(near.y)&&Math.abs(near.y-y)<.4)y=(y+near.y)/2;
   }
   previousFloor=y;
   camera.position.set(p.x,y+eyeHeight,p.z);
   const arrival=p.kind==='arrival-pan'?MathUtils.smoothstep(p.progress,0,1):p.kind==='hold'?1:0;
   const targetPitch=walk.endFocus?Math.atan2(walk.endFocus[1]-(y+eyeHeight),Math.hypot(walk.endFocus[0]-p.x,walk.endFocus[2]-p.z)):0;
   const pitch=arrival*targetPitch;
   controls.target.set(p.x+Math.sin(p.yaw)*Math.cos(pitch)*24,y+eyeHeight+Math.sin(pitch)*24,p.z-Math.cos(p.yaw)*Math.cos(pitch)*24);
   // Frame the distant skyline by a gentle normal camera zoom while standing
   // at human eye height. No artificial camera lift or building suppression.
   if(walk.endFov){const lens=MathUtils.lerp(70,walk.endFov,arrival);if(lens!==lastLens){applyLens(lens);lastLens=lens;}}
   camera.lookAt(controls.target);
   camera.updateMatrixWorld(true);
  },
  reset(){
   if(originalNear===undefined)return;
   camera.near=originalNear;controls.minDistance=originalMin;camera.updateProjectionMatrix();
   controls.update();originalNear=undefined;previousFloor=undefined;
  },
 };
}
