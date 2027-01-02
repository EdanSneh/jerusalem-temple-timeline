// Modern Jaffa Gate forecourt. OSM way 1544960780 and retained host
// footprints; photo-based schematic detail, no imported photographic pixels.
import * as THREE from 'three';

export const jaffaSquareOSM=1544960780;
export const jaffaSquareOutline=[-779.3,116.8,-774.7,115,-777.3,110,-771.8,107.4,-768.5,113.1,-758.7,108.5,-757.3,107.8,-756.6,107.5,-754.1,106.2,-751.4,106,-738.9,104.6,-730.2,103.8,-729.6,102.7,-724.9,102.5,-722.6,102.2,-721.6,106.8,-710.1,106,-705.7,108,-679.3,108.1,-679.4,117.2,-679.3,130.5,-672.2,130.3,-672.1,132.9,-673.5,133.1,-672.1,153.5,-676.5,153.7,-677.1,146.5,-677.8,142.6,-679,138.6,-683.8,128.3,-686.5,123.9,-689.5,120.3,-692.1,117.6,-694.9,115.7,-698,114.3,-701.8,113.1,-709.2,111.7,-713.4,111.4,-717.1,111.7,-721.4,113,-734.9,116.8,-743.9,119.9,-753.7,123,-768.6,127.9,-771.6,128.3,-773.4,128.7,-780.8,120.9,-782.2,119.6,-779,118.2];


// Only identified plaza-facing walls of existing buildings. The hotel's
// long face and clipped corner, adjacent arched tourist-information/shops,
// and shop/hostel block at David Street are identifiable in the 2019 photos.
export const jaffaEntryFrontages=new Map([
  [290812336,new Map([[2,'imperial'],[3,'imperial']])],
  [290812408,new Map([[3,'hotel']])],
  [1393420835,new Map([[2,'information']])],
  [1392903902,new Map([[3,'hotel']])],
  [1393928801,new Map([[6,'shops']])],
  [1393747403,new Map([[2,'shops']])],
]);
export function entryMaterials(b){
  const frame=b.material(0xc5b49a), iron=b.material(0x363d3b,.57,.42);
  frame.name='Jaffa entry facade stone trim';iron.name='Jaffa entry balcony ironwork';
  return {frame,glass:b.material(0x42453e,.7),
    deep:b.material(0x353932),iron,
    shutter:b.material(0x697c69),awning:b.material(0x868273),display:b.material(0xa06447),
    sill:b.material(0x9f9888)};
}
function archShape(w,h,rounded=true){
  const r=w/2, spring=h-(rounded?r:.38),s=new THREE.Shape();
  s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,spring);
  if(rounded)s.absellipse(0,spring,r,h-spring,0,Math.PI,false);
  else s.quadraticCurveTo(0,h,-r,spring);
  s.closePath();return s;
}
const roundOpening=new THREE.ShapeGeometry(archShape(1,1,true),8);
const segmentalOpening=new THREE.ShapeGeometry(archShape(1,1,false),8);
// Build against the host's actual face, never a new oversized building.
// Shallow painted/shadowed openings depict storefront facing, not invented
// interiors. Distinctive iron balconies, limestone jambs and cornices.
export function buildEntryFrontage(b,m,block,edge,cw,grade){
  const kind=jaffaEntryFrontages.get(block.id)?.get(edge);
  if(!kind)return false;
  const [x,z]=block.points[edge],[ex,ez]=block.points[(edge+1)%block.points.length],
    length=Math.hypot(ex-x,ez-z);
  if(length<2.2)return false;
  const dx=(ex-x)/length,dz=(ez-z)/length,nx=(cw?-1:1)*dz,nz=(cw?1:-1)*dx,
    yaw=Math.atan2(nx,nz),at=(t,h,v)=>[x+dx*t+nx*v,h,z+dz*t+nz*v],
    box=(mat,t,y,v,w,h,d)=>b.box(mat,...at(t,y,v),w,h,d,yaw),
    face=(mat,t,y,v,w,h,rounded)=>b.part(rounded?roundOpening:segmentalOpening,mat,...at(t,y,v),w,h,1,yaw);
  const imperial=kind==='imperial', info=kind==='information', hotel=imperial||kind==='hotel';
  const count=info?2:Math.max(1,Math.round(length/(imperial?4.15:3.2))),pitch=length/count;
  const bottom=grade(x+dx*length/2+nx*.12,z+dz*length/2+nz*.12)+.13;
  for(let i=0;i<count;i++){
    const t=(i+.5)*pitch,ground=grade(x+dx*t+nx*.12,z+dz*t+nz*.12)+.15,
      width=Math.min(info?3.9:2.75,pitch-.55),h=Math.min(info?2.75:2.6,block.top-ground-.28);
    if(width<1.2||h<1.65)continue;
    face(m.frame,t,ground,.035,width+.26,h+.16,true);
    face(m.deep,t,ground+.06,.065,width,h-.04,true);
    box(m.shutter,t,ground+.8,.095,width-.12,1.50,.07);
    // Dark shop doors/grilles, articulated limestone arches and raised sill.
    for(const off of [-1,1])box(m.frame,t+off*(width*.5+.055),ground+.92,.08,.16,1.84,.18);
    box(m.iron,t,ground+1.35,.15,width,.045,.045);
    if(info){
      // Distinctive fan-shaped grilles sit in the two semicircular arches.
      for(let j=0;j<7;j++){
        const u=(j-3)*width/8;
        box(m.iron,t+u,ground+1.76,.10,.026,.66-.24*Math.abs(u)/(width/2),.035);
      }
    }else{
      const awningWidth=Math.min(pitch-.16,width+.18);
      box(m.awning,t,ground+2.14,.28,awningWidth,.12,.49);
      box(m.iron,t,ground+2.04,.51,awningWidth,.055,.05);
      box(m.display,t-width*.30,ground+.67,.17,.23,1.02,.13);
    }
    for(let yy=bottom+3.65;hotel&&yy+1.78<block.top-.30;yy+=2.85){
      const ww=Math.min(1.48,pitch-.53),hh=1.79;
      if(imperial){box(m.frame,t,yy+hh/2,.055,ww+.29,hh+.31,.16);box(m.glass,t,yy+hh/2,.15,ww,hh,.035);}
      else {face(m.frame,t,yy-.05,.05,ww+.22,hh+.22,true);face(m.glass,t,yy,.09,ww,hh,true);}
      box(m.frame,t,yy+hh+.10,.15,ww+.45,.15,.30);
      box(m.sill,t,yy-.06,.33,ww+.46,.16,.59);
      for(const off of [-1,1])box(m.iron,t+off*(ww*.5+.18),yy+.32,.34,.035,.55,.47);
      for(let k=0;k<7;k++)box(m.iron,t+(k/6-.5)*(ww+.28),yy+.28,.60,.024,.57,.024);
      box(m.iron,t,yy+.57,.60,ww+.36,.055,.055);
    }
  }
  for(let y=bottom+3.25;hotel&&y<block.top-.3;y+=2.85)box(m.frame,length/2,y,.12,length,.14,.22);
  return true;
}
