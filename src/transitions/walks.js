import { MathUtils,Raycaster,Vector3 } from 'three';
import { viaWalk } from '../data/via-dolorosa-route.js';
import { kotelMainRoute,rooftopApproach,galiciaStairs } from '../models/kotel-route.js';

const kotelWalk=kotelMainRoute.flatMap((r,i)=>i?r.points.slice(1):r.points);
// Inside the public plaza, the mapped sidewalk line ends just north of the
// 16 physical terrace steps. Walk a few metres south to their actual treads
// rather than dropping vertically off the upper court's northern corner.
kotelWalk.splice(kotelWalk.length-2,0,[-226.8,116.4],[-218.5,114.8]);
const roofWalk=[...rooftopApproach.points,galiciaStairs.points[1],[-466.9,114.1],[-465,112],[-458.3,107.1]];
const eyeHeight=1.7;
const pace=6.2; // compressed time, eye-level throughout
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const heading=(a,b)=>Math.atan2(b[0]-a[0],-(b[1]-a[1]));
export const datedWalks=[
 {id:'via-dolorosa-walk',year:2026,title:'Walk the Via Dolorosa',points:viaWalk,
  supportNames:['via-dolorosa','Holy Sepulchre public parvis paving'],
  summary:'Traditional Stations of the Cross, from the school entrance to the Holy Sepulchre. A compressed street-level walk; the historical route of Jesus is uncertain.'},
 {id:'jaffa-kotel-walk',year:2026,title:'Walk from Jaffa Gate to the Kotel',points:kotelWalk,
  supportNames:['kotel-setts','market','Kotel public stairs','courts-2026'],
  summary:'From Jaffa Gate along David Street and Chain Street, down the public stairs to the Western Wall Plaza.'},
 {id:'galicia-rooftop-walk',year:2026,title:'Walk up to the Galicia rooftop',quickTitle:'Galicia rooftop',points:roofWalk,
  supportNames:['kotel-setts','market','Galicia public rooftops'],
  endYaw:Math.atan2(402.3,140.1),endHold:5,
  summary:'From David Street along Chabad Street, up the public iron stairs to the roof above the souks, then look towards the Temple Mount.'},
];

// Preserve each exact turn, including both Via Dolorosa retracings. Slow and
// turn in place at sharp corners; unlike a spline, this cannot cut into walls.
export function walkTrack(points,{endYaw,endHold=0}={}){
 const pieces=[];let time=0;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(length<.001)continue;
  const yaw=heading(a,b);
  if(pieces.length){
   const from=pieces.at(-1).yaw,delta=angleDelta(from,yaw);
   if(Math.abs(delta)>.035){
    const duration=.18+Math.abs(delta)*.55;
    pieces.push({start:time,end:time+duration,a,b:a,yaw,from,delta,turn:true});time+=duration;
   }
  }
  const dt=length/pace;
  pieces.push({start:time,end:time+dt,a,b,yaw});time+=dt;
 }
 if(Number.isFinite(endYaw)){
  const a=points.at(-1),from=pieces.at(-1).yaw,delta=angleDelta(from,endYaw),turn=1.5;
  pieces.push({start:time,end:time+turn,a,b:a,yaw:endYaw,from,delta,turn:true});time+=turn;
  pieces.push({start:time,end:time+endHold,a,b:a,yaw:endYaw});time+=endHold;
 }
 function at(t){
  const p=pieces.find(p=>t<p.end)??pieces.at(-1);
  const u=MathUtils.clamp((t-p.start)/(p.end-p.start),0,1);
  return {x:MathUtils.lerp(p.a[0],p.b[0],u),z:MathUtils.lerp(p.a[1],p.b[1],u),
   yaw:p.turn?p.from+p.delta*MathUtils.smoothstep(u,0,1):p.yaw};
 }
 return {duration:time,at,pieces};
}

// Explicit surfaces only, so a bridge roof, awning or tall building can never
// become the walking floor. The mesh query uses the already mounted year.
export function findWalkSupports(scene,walk,extra=[]){
 const supports=[];
 scene.traverseVisible(o=>{if(walk.supportNames.includes(o.name))supports.push(o);});
 return [...new Set([...supports,...extra])];
}
export function floorSampler(supports){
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
  let y=direct(x,z);if(Number.isFinite(y))return y;
  for(const d of [.015,.05,.12])for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
   y=direct(x+a*d,z+b*d);if(Number.isFinite(y))return y;
  }
 };
}
// Ground samples maintain constant eye height across actual stair geometry;
// small sub-step interpolation avoids a staircase-shaped camera jerk.
export function createWalkAnimation(walk,{camera,controls,supports,applyLens,onError}){
 const track=walkTrack(walk.points,walk),floor=floorSampler(supports);
 let originalNear,originalMin,previousFloor;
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
    camera.near=.08;controls.minDistance=2;applyLens(70);camera.updateProjectionMatrix();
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
   controls.target.set(p.x+Math.sin(p.yaw)*24,y+eyeHeight,p.z-Math.cos(p.yaw)*24);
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
