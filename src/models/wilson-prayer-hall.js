// Public covered prayer hall, Wilson's Arch. Metric archaeological arch
// envelope (12.9m span ×15m length); modern fittings illustrative.
import * as THREE from 'three';
import { prayerY } from './western-wall.js';
import { inside } from './site-plan.js';
import { ashlarTexture, masonryTexture, pavedSlab, pavingTexture } from '../textures/stone-textures.js';

export const wilsonArchDimensions={span:12.9,length:15};
export function buildWilsonPrayerHall(b,parent,hall,{entryX,entryZ,entryAngle}) {
  const group=new THREE.Group();group.name='Wilson’s Arch covered prayer hall';group.userData.landmark='wilsons-arch';group.userData.noOutline=true;parent.add(group);b.use(group);
  const wall=b.material(0xbeb09b),cut=b.material(0xc1ad90);
  wall.map=masonryTexture();cut.map=ashlarTexture();
  const wood=b.material(0x68462d),dark=b.material(0x46332a),red=b.material(0x6f292a),cream=b.material(0xeee8dc),iron=b.material(0x494944),bronze=b.material(0xb19455,.7,.35);
  const lend=b.material(0xf3db9e);lend.emissive=new THREE.Color(0xb8a078);lend.emissiveIntensity=.7;
  const book=[b.material(0x433f3a),b.material(0x6d3d34),b.material(0x3e514e),b.material(0x827450)];
  const at=(u,v)=>[entryX+u*Math.cos(entryAngle)+v*Math.sin(entryAngle),entryZ-u*Math.sin(entryAngle)+v*Math.cos(entryAngle)];
  const block=(mat,u,v,y,w,h,d,extraAngle=0,tint=1)=>{const[x,z]=at(u,v);b.box(mat,x,prayerY+y,z,w,h,d,entryAngle+extraAngle,tint);};
  // Original footprint joins the open plaza at the same elevation.
  pavedSlab(b,hall,prayerY+.018,1.1,b.joints,0xd6ccb7,pavingTexture(),2.5);
  // Extend visible dressed-stone courses inside the existing shell; the
  // surviving historic wall texture is represented with large drafted faces.
  const r=wilsonArchDimensions.span/2,depth=wilsonArchDimensions.length,
    spring=4.8,center=1.45,far=-3-depth;
  for(let j=0;j<18;j++){
    const aa=j*Math.PI/18,bb=(j+1)*Math.PI/18-.0022;
    const shape=new THREE.Shape();
    shape.moveTo(r*Math.cos(aa),r*Math.sin(aa));
    shape.absarc(0,0,r,aa,bb,false);
    shape.lineTo((r+.45)*Math.cos(bb),(r+.45)*Math.sin(bb));
    shape.absarc(0,0,r+.45,bb,aa,true);
    shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{depth:depth/12+.005,bevelEnabled:false,curveSegments:3});
    const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)/1.6,uv.getY(k)/1.6);
    for(let n=0;n<12;n++){
      const z=far+(n+.5)*depth/12;
      const [x,wz]=at(center,z-depth/24);
      b.part(g,wall,x,prayerY+spring,wz,1,1,1,entryAngle,.88+((j+n*7)%7)*.025);
    }
  }
  for(const u of [center-r-.22,center+r+.22]){
    for(let row=0;row<5;row++)for(let j=0;j<7;j++){
      const z=far+1+(j+.5)*2;
      block(cut,u,z,.48+row*.96,.44,.94,1.96,0,.89+(row+j)%5*.035);
    }
  }
  // The retaining envelope is the existing irregular mapped perimeter.
  // Place visible drafted limestone faces on its inner walls, including
  // the far end, instead of leaving a featureless beige block.
  const signed=hall.reduce((sum,p,i)=>{const q=hall[(i+1)%hall.length];return sum+p[0]*q[1]-q[0]*p[1];},0);
  for(let i=3;i<hall.length-1;i++){
    const a=hall[i],c=hall[i+1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
    if(len<.3)continue;
    const nx=-dz/len*Math.sign(signed),nz=dx/len*Math.sign(signed);
    const yaw=-Math.atan2(dz,dx),rows=[.85,.94,1.05,.86,1.15,.94,1.0,1.02,1.0,1.1];
    let y=0;
    for(let row=0;row<rows.length;row++){
      const h=rows[row],count=Math.max(1,Math.round(len/(row%2?2.45:1.8)));
      for(let j=0;j<count;j++){
        const t=(j+.5)/count,x=a[0]+dx*t+nx*.653,z=a[1]+dz*t+nz*.653,w=len/count-.025;
        b.box(cut,x,prayerY+y+h/2,z,w,h-.02,.11,yaw,.83+((i*3+row*11+j*5)%9)*.025);
      }
      y+=h;
    }
  }
  // Leave the centre aisle and wall-facing prayer strip open. Furnish the
  // western portion with modest movable tables/chairs, not fixed layout.
  const chair=(u,v)=>{
    block(cream,u,v,.45,.43,.065,.45);
    block(cream,u,v+.21,.76,.43,.23,.055);
    for(const du of [-.17,.17]){
      block(cream,u+du,v+.2,.4,.043,.8,.045);
      block(cream,u+du,v-.2,.22,.043,.44,.045);
    }
  };
  for(const v of [-8,-10,-14,-16])for(const u of [-2.6,-1.95,3.65,4.3])chair(u,v);
  for(const u of [-2,3.9])for(const v of [-11.2,-17.2]){
    block(wood,u,v,.96,1.15,.09,.56);
    for(const side of [-.48,.48])block(iron,u+side,v,.48,.075,.96,.075);
    block(book[(v<-15?1:0)],u,v,.99,.23,.055,.3);
  }
  // Representative dark wooden Torah ark with red velvet panels; backed
  // against the eastern wall, preserving a free walkway beside the stone.
  block(dark,6.65,-13,1.45,1,2.9,2.45);
  block(red,6.08,-13,1.55,.045,1.86,1.47);
  for(const v of [-13.82,-12.18])block(wood,6.03,v,1.45,.13,2.8,.13);
  for(const y of [.22,2.65,2.84])block(bronze,6.03,-13,y,.16,.09,2.3);
  for(const v of [-7.75,-11.0,-16.4]){
    block(dark,-4.5,v,1.13,.42,2.25,2.15);
    for(let row=0;row<5;row++){
      const y=.15+row*.4;
      block(wood,-4.18,v,y,.36,.055,2.18);
      for(let j=0;j<12;j++)block(book[(j+row)%4],-4.11,v-.97+j*.17,y+.17,.24,.31+(j%3)*.025,.15);
    }
  }
  for(const v of [-6.5,-12,-17]){
    const [x,z]=at(center,v);
    b.cylinder(bronze,x,prayerY+8.4,z,.055,4.5);
    block(bronze,center,v,6.1,1.1,.11,.6);
    for(const u of [center-.43,center,center+.43])block(lend,u,v,6.05,.19,.24,.19);
    const light=new THREE.PointLight(0xffe1b5,25,12,1.7);
    light.position.set(x,prayerY+5.9,z);group.add(light);
  }
  b.flushParts();
  // Entrance/floor checkpoints shared by camera and regression, all on
  // the same public floor rather than teleported into a disconnected box.
  group.userData.walk=[at(0,4),at(0,0),at(0,-5),at(.2,-9),at(.2,-13),at(.2,-17)];
  return group;
}
