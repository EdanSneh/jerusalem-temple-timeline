import * as THREE from 'three';
import { createModelBuilder } from '../core/modeling.js';
import { masonryTexture, ashlarTexture, pavingMaterial, pavingTexture } from '../textures/stone-textures.js';

// Public archaeological highlights shown as a walkable museum interpretation,
// not a georeferenced modern tunnel map. Connector lengths/angles are exhibit
// design, not claims about access or passage layout beneath the Old City.
export const tourRoomDimensions={
  bridge:{width:10.8,length:24.5},greatStone:{height:3.3,length:13.6},
  aqueduct:{width:.9,length:80,height:7},pool:{length:52,width:14}
};
export const publicTourOrigin=[-176,185,7];
export const tourWaypoints=[[0,1.7,1.5],[0,1.7,12],[0,1.7,24],[0,1.7,30],[0,1.7,44],[0,1.7,50],[0,1.7,80],[0,1.7,110],[0,1.7,130],[0,1.7,138],[0,1.7,150],[0,1.7,172]];

export function buildWesternWallTour(){
  const group=new THREE.Group();group.name='Western Wall public archaeological tour study';
  group.userData={landmark:'wall-tunnels',schematicExhibit:true,actualRouteLength:500,noOutline:true};
  group.position.set(...publicTourOrigin);
  const b=createModelBuilder(1821);b.use(group);
  const stone=b.material(0xbca383),ashlar=b.material(0xcfb895),rough=b.material(0xa79579),walk=b.material(0xb9aa92),water=b.material(0x4b8588,.5),metal=b.material(0x565b57,.75,.35);
  stone.map=masonryTexture();ashlar.map=ashlarTexture();rough.map=masonryTexture();
  const pavers=pavingMaterial({color:0xc3b497,map:pavingTexture({ground:true}),roughness:.95});
  const lightMat=b.material(0xffd89b);lightMat.emissive=new THREE.Color(0xffb762);lightMat.emissiveIntensity=.8;
  const floor=(w,a,c)=>b.slab([[-w/2,a],[w/2,a],[w/2,c],[-w/2,c]],0,.35,walk,{top:pavers,spacing:1.25});
  function lamp(x,y,z){
    b.box(lightMat,x,y,z,.18,.16,.35);
    const p=new THREE.PointLight(0xffdba6,12,15,1.6);p.position.set(x,y-.12,z);group.add(p);
  }
  function wall(w,a,c,height,mat=stone){
    // Keep texture repeats physically scaled. A single unit-box stretched
    // across a 24m or 80m wall smears the masonry pattern along the passage.
    const backing=b.material(mat.color.getHex());
    for(const side of [-1,1]){
      b.box(backing,side*(w/2+.24),height/2,(a+c)/2,.38,height,c-a);
      const rows=Math.ceil(height/.85),dy=height/rows;
      for(let row=0;row<rows;row++){
        const count=Math.ceil((c-a)/1.65),dz=(c-a)/count;
        for(let j=0;j<count;j++){
          b.box(mat,side*(w/2+.055),(row+.5)*dy,a+(j+.5)*dz,.1,dy-.009,dz-.012,0,.88+((row*17+j*3)%8)*.03);
        }
      }
    }
  }
  function vault(w,a,c,spring,mat=stone,x=0){
    const r=w/2,n=16,depth=c-a;
    for(let i=0;i<n;i++){
      const aa=i*Math.PI/n,bb=(i+1)*Math.PI/n-.0025;
      const shape=new THREE.Shape();shape.moveTo(r*Math.cos(aa),r*Math.sin(aa));
      shape.absarc(0,0,r,aa,bb,false);
      shape.lineTo((r+.3)*Math.cos(bb),(r+.3)*Math.sin(bb));
      shape.absarc(0,0,r+.3,bb,aa,true);shape.closePath();
      const rows=Math.ceil(depth/1.5),g=new THREE.ExtrudeGeometry(shape,{depth:depth/rows+.006,bevelEnabled:false,curveSegments:3});
      const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/1.8,uv.getY(i)/1.8);
      for(let j=0;j<rows;j++)b.part(g,mat,x,spring,a+j*depth/rows,1,1,1,0,.92+(i+j)%4*.025);
    }
  }
  function portal(width,clear,z,spring){
    // Close the entire underside of the vault at an exhibit transition,
    // rather than leaving a sky-visible hole above a low doorway.
    const r=width/2,door=clear/2,top=Math.max(2.22,Math.min(2.75,spring-.18));
    const shape=new THREE.Shape();
    shape.moveTo(-r,-.3);shape.lineTo(-door,-.3);shape.lineTo(-door,top);
    shape.lineTo(door,top);shape.lineTo(door,-.3);shape.lineTo(r,-.3);
    shape.lineTo(r,spring);shape.absarc(0,spring,r,0,Math.PI,false);shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{depth:.33,bevelEnabled:false,curveSegments:16});
    const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2,uv.getY(i)/2);
    b.solid(g,stone,0,0,z-.165);
  }
  function sign(text,x,z){
    const sign=new THREE.Group();sign.name=text;sign.userData.noCollision=true;group.add(sign);
    // Text is held in the actual object name for inspection, not an external link.
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#332a21';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#fff3d8';ctx.font='48px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,64);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2.7,.34),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
    mesh.position.set(x,2.75,z);mesh.rotation.y=Math.PI;sign.add(mesh);
  }
  // 24.5 ×10–11m monumental Herodian building: two public gallery bays
  // either side of the central fountain. Interior circulation is illustrative.
  floor(10.8,0,24.5);wall(10.8,0,24.5,3.4);vault(10.8,0,24.5,3.4);b.box(stone,0,3.0,-.15,11.4,6,.3);portal(10.8,2.7,24.5,3.4);
  for(const z of [6,18])for(const x of [-3.9,3.9]){b.cylinder(ashlar,x,1.55,z,.62,3.1);b.box(ashlar,x,3.13,z,.84,.25,.84);}
  for(const x of [-3.6,3.6])b.box(ashlar,x,.38,12,2.3,.76,2.5);
  b.box(water,-3.6,.76,12,1.75,.025,1.8);b.box(water,3.6,.76,12,1.75,.025,1.8);
  for(const z of [4,12,20])lamp(0,3.2,z);
  sign('Great Bridge · Herodian halls',0,6.2);
  floor(2.7,24.5,30);wall(2.7,24.5,30,2.6);vault(2.7,24.5,30,2.6);
  // Great Stone, original documented 13.6 ×3.3m visible stone face.
  floor(4.4,30,49);wall(4.4,30,49,4.5);vault(4.4,30,49,4.5);portal(4.4,2.7,30,4.5);portal(4.4,.9,49,4.5);
  b.box(ashlar,2.1,1.65,38,0.5,3.3,13.6);
  b.box(ashlar,1.82,1.65,38,.08,2.95,13.25);
  for(let i=0;i<8;i++)b.box(rough,1.8,2.8,32.2+i*1.55,.045,.21,.16);
  lamp(0,3.9,34);lamp(0,3.9,44);sign('The Great Stone · 13.6 × 3.3 m',0,31);
  // Rock-cut channel, real narrow scale and full documented segment length.
  floor(.9,49,129);wall(.9,49,129,6.55,rough);vault(.9,49,129,6.55,rough);
  for(let i=0;i<20;i++){
    const z=51+i*4;
    for(const s of [-1,1])b.box(rough,s*.57,2.4+.25*Math.sin(i),z,.25,4.8,1.25,0,.86+(i%4)*.04);
  }
  for(let z=54;z<128;z+=10)lamp(0,3.5,z);
  sign('Hasmonean water channel · 80 m',0,47.5);
  floor(2.5,129,137);wall(2.5,129,137,2.6);vault(2.5,129,137,2.6);portal(2.5,.9,129,2.6);
  // Twin vaulted Struthion Pool. Show a portion of the full historic pool
  // beside an interpretive railing-protected gallery, not a route through it.
  floor(2.6,137,175);wall(14,137,175,3.25);portal(14,2.5,137,3.25);
  for(const x of [-3.5,3.5]){
    vault(7,137,175,3.25,stone,x);
    b.box(water,x,-1.2,156,6.55,.045,38);
    for(let i=0;i<5;i++){
      const z=137+i*7.6+3.8;
      b.box(stone,x,-2.0,z,6.7,1.2,7.6);
    }
  }
  for(let z=138;z<175;z+=2){
    for(const x of [-1.2,1.2])b.box(metal,x,.48,z,.055,.96,.055);
  }
  for(const x of [-1.2,1.2])b.box(metal,x,.96,156,.055,.06,38);
  for(let z=141;z<175;z+=9)lamp(0,3,z);
  sign('Struthion Pool · twin vaults',0,138.5);
  b.box(stone,0,2.4,175.1,14,4.8,.35);
  b.flushParts();
  // The study's lighting and bounded physical walking geometry exist only
  // while selected. No exterior city structures are duplicated on the map.
  return group;
}
