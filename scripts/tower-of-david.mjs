import * as T from 'three';
import { texture } from './model-textures.mjs';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Surveyed map coordinates (metres, east/south). The north-east keep is the
// surviving Herodian base; the Mamluk circuit follows the mapped east wall.
// See research/tower-of-david.md for the photos, evidence and uncertainties.
const origin = [-796, 178];
const NE = [-795, 151];
const SW = [-808, 212];
const circuit = [[-823,144],[-805,139],[-784,147],[-768,161],[-775,203],[-785,205],[-789,229],[-812,228],[-830,211],[-832,171]];
const material = (color, pattern = 'limestone') => new T.MeshStandardMaterial({color, map: texture(pattern), roughness: .92});
const stone = material(0xc8b796), masonry = material(0xb8a385), trim = material(0xd5c3a3);
const dark = material(0x8e8064), roof = material(0xa29d8e,'metal'), paving = material(0xc4b399);
const ground = material(0xa99978,'sand'), olive = material(0x77865b,'sand');

export function towerOfDavidScene(phase) {
  const scene = new T.Scene();
  scene.name = phase;
  scene.userData = {landmark:'tower-of-david', registeredMetres:true};
  const parts = new Map();
  // Architectural surfaces use metric UVs, not one texture repeat per face.
  function add(g,m,x=0,y=0,z=0,a=0,uv=true) {
    if(g.index) g=g.toNonIndexed();
    if(uv){
      const {position:p,normal:n,uv:u}=g.attributes;
      for(let i=0;i<p.count;i++){
        const ax=Math.abs(n.getX(i)), ay=Math.abs(n.getY(i)), az=Math.abs(n.getZ(i));
        u.setXY(i,(ax>az&&ax>ay?p.getZ(i):p.getX(i))/3.4,(ay>ax&&ay>az?p.getZ(i):p.getY(i))/2.1);
      }
    }
    g.rotateY(a);g.translate(x-origin[0],y,z-origin[1]);
    if(!parts.has(m))parts.set(m,[]);
    parts.get(m).push(g);
  }
  const block=(x,y,z,w,h,d,m=stone,a=0)=>add(new T.BoxGeometry(w,h,d),m,x,y+h/2,z,a);
  function cylinder(x,y,z,rt,rb,h,m=stone,n=16){
    const g=new T.CylinderGeometry(rt,rb,h,n);
    const u=g.attributes.uv,p=g.attributes.position,norm=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      if(Math.abs(norm.getY(i))<.95)u.setXY(i,u.getX(i)*Math.PI*(rt+rb)/3.4,(p.getY(i)+h/2)/2.1);
      else u.setXY(i,p.getX(i)/3.4,p.getZ(i)/3.4);
    }
    add(g,m,x,y+h/2,z,0,false);
  }
  function line(a,b,y,h,w,m=stone){
    const dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz);
    block((a[0]+b[0])/2,y,(a[1]+b[1])/2,l,h,w,m,-Math.atan2(dz,dx));
  }
  function crenels(a,b,y,w=2.1){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.max(1, Math.round(len/3.1));
    line(a,b,y-.35,.35,w+.35,trim);
    for(let i=0;i<n;i++){
      let t=(i+.5)/n;
      block(T.MathUtils.lerp(a[0],b[0],t),y,T.MathUtils.lerp(a[1],b[1],t),Math.min(1.4,len/n*.55),1.25,w,stone,-Math.atan2(b[1]-a[1],b[0]-a[0]));
    }
  }
  function tower(x,z,w,d,h,y=-5,ancient=false,upper=true){
    const batter=ancient?3.1:1.3;
    // Original lower quarry-face courses and later, smaller dressed courses.
    for(let i=0;i<6;i++)block(x,y+i*1.3,z,w+batter*(1-i/6),1.3,d+batter*(1-i/6),i%2?stone:masonry);
    block(x,y+7.8,z,w,Math.max(.2,h-7.8),d,ancient?trim:stone);
    if(!upper)return;
    const top=y+h;
    block(x,top-.45,z,w+.45,.45,d+.45,trim);
    const p=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
    for(let i=0;i<4;i++)crenels(p[i],p[(i+1)%4],top,1.05);
    for(const [axis,s] of [[0,-1],[0,1],[1,-1],[1,1]]){
      // Small slit windows as deeply shaded, recessed-looking inserts.
      const y0=top-4.3;
      if(axis===0)block(x+s*(w/2+.012),y0,z,.032,1.7,.32,dark);
      else block(x,y0,z+s*(d/2+.012),.32,1.7,.032,dark);
    }
  }
  // Real holes through extruded arch frames, with a continuous wall at the crown.
  function arch(x,z,y,w,h,depth,a=0,m=stone){
    const inner=w*.67,r=inner/2,spring=h*.56;
    const shape=new T.Shape();
    shape.moveTo(-w/2,0);shape.lineTo(-inner/2,0);shape.lineTo(-inner/2,spring);
    for(let i=1;i<=16;i++){const t=Math.PI-i*Math.PI/16;shape.lineTo(Math.cos(t)*r,spring+Math.sin(t)*r);}
    shape.lineTo(inner/2,0);shape.lineTo(w/2,0);shape.lineTo(w/2,h);shape.lineTo(-w/2,h);shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:12});geo.translate(0,0,-depth/2);
    add(geo,m,x,y,z,a);
  }
  function slab(points,y,h,m){
    const s=new T.Shape(); points.forEach(([x,z],i)=>i?s.lineTo(x-origin[0],-(z-origin[1])):s.moveTo(x-origin[0],-(z-origin[1])));s.closePath();
    const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);
    add(g,m,...[origin[0],y,origin[1]]);
  }
  const ancient = ['herodian','roman'].includes(phase);
  const ruin = phase==='ruins';
  if(ancient){
    // Three Herodian towers, of which the north-eastern base (21.4 x 17.2 m) survives.
    tower(...NE,21.4,17.2,phase==='herodian'?33:24,-5,true);
    tower(-819,151,15,14,phase==='herodian'?28:22,-5,true);
    tower(-812,175,14,14,phase==='herodian'?26:18,-5,true);
    line([-825,150],[-785,150],-5,13,3.5);
    line([-820,155],[-815,177],-5,11,3.5);
    if(phase==='roman') {
      // Indicative low garrison spaces beside the retained towers.
      block(-794,1.9,172,8,3.6,5,masonry);
      block(-794,5.5,172,8.25,.45,5.25,trim);
    }
    slab([[-826,143],[-783,142],[-781,163],[-806,189],[-822,176]],-6,8,ground);
  } else {
    // Retained massive Herodian tower with medieval upper structure; asymmetric
    // defensive circuit, open court, and a lower south-west mosque platform.
    slab(circuit,-8,10,ground);
    tower(...NE,21.4,17.2,ruin?20:26,-5,true,!ruin);
    for(let i=0;i<circuit.length;i++){
      const a=circuit[i],b=circuit[(i+1)%circuit.length];
      const gate=i===2 && phase!=='medieval';
      const h=ruin?4+(i%3)*1.4:10+(i%3)*1.45;
      if(gate&&!ruin){
        const d=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const dx=(b[0]-a[0])/d,dz=(b[1]-a[1])/d,ang=-Math.atan2(dz,dx);
        const c=[a[0]+dx*d*.54,a[1]+dz*d*.54];
        const left=[c[0]-dx*3.4,c[1]-dz*3.4],right=[c[0]+dx*3.4,c[1]+dz*3.4];
        const gateY=2, gateH=h-gateY;
        // The small arched mouth is part of a full-height wall, not a
        // freestanding oversized arch. Continuous foundations support
        // the piers and compact vaulted gate passage.
        line(a,left,-5,5+h,3.1);
        line(right,b,-5,5+h,3.1);
        line(left,right,-5,7,3.1,masonry);
        arch(c[0],c[1],gateY,6.8,gateH,3.1,ang,trim);
        crenels(a,b,h,2.5);
        if(['ottoman','representative'].includes(phase)){
          const inside=[c[0]-dz*4,c[1]+dx*4];
          // Two bonded side walls carry an inward gatehouse vault/roof.
          const il=[inside[0]-dx*3.4,inside[1]-dz*3.4];
          const ir=[inside[0]+dx*3.4,inside[1]+dz*3.4];
          line(left,il,2,gateH,1.15);
          line(right,ir,2,gateH,1.15);
          arch(inside[0],inside[1],gateY,6.8,gateH,1.25,ang,trim);
          block((c[0]+inside[0])/2,h,(c[1]+inside[1])/2,7.0,.7,6.2,trim,ang);
          // Low stone bridge just outside the gate, at passage-floor level.
          const outer=[c[0]+dz*2.5,c[1]-dx*2.5];
          block((c[0]+outer[0])/2,1.30,(c[1]+outer[1])/2,4.55,.70,5.1,paving,ang);
          block(outer[0],-5,outer[1],4.55,6.3,1.5,masonry,ang);
        }
      } else {
        line(a,b,-5,5+h,3.1,i%3?stone:masonry);
        if(!ruin)crenels(a,b,h,2.3);
      }
    }
    if(ruin){
      for(let i=0;i<7;i++){
        let a=circuit[(i+4)%circuit.length];
        block(a[0]-2,1,a[1]+1,1.4+i%3,1.1+(i%3)*.6,2.1,masonry,.18*i);
      }
    } else {
      tower(-829,184,8,11,17,-5);
      tower(-817,222,13.5,12.5,20,-5);
      tower(-790,219,9.5,11.5,17,-5);
      // Restored vaulted rooms on interior sides, not a filled solid courtyard.
      for(let i=0;i<5;i++)arch(-825,160+i*7,2,7,6,2.1,Math.PI/2);
      block(-829,2,174,2.5,6,35,masonry);
      block(-827,2,156.7,5.5,6,1.65,masonry);
      block(-827,2,191.3,5.5,6,1.65,masonry);
      block(-827,8,174,6.6,.7,35.9,trim);
      for(let i=0;i<4;i++)arch(-818+i*6.7,216,2,6.7,6.2,2);
      block(-808,2,222.8,28,6.2,2,masonry);
      block(-821.1,2,219.2,1.5,6.2,7.7,masonry);
      block(-795,2,219.2,1.5,6.2,7.7,masonry);
      block(-808,8.2,219.8,28.4,.6,9.0,trim);
      // Archaeological courtyard with low masonry remnants and paths.
      slab([[-819,163],[-795,165],[-791,204],[-818,210]],2,.28,paving);
      line([-817,180],[-803,180],2.28,1.2,1.2,masonry);
      line([-817,180],[-815,197],2.28,1.7,1.2,masonry);
      line([-815,197],[-803,195],2.28,.75,1.2,masonry);
      slab([[-813,186],[-802,186],[-800,194],[-811,194]],2.29,.15,olive);
      if(['ottoman','representative'].includes(phase)){
        // Monumental east entrance, crossing and cannon courtyard.
        // Mosque and minaret at the southwest corner, not centre of the fort.
        block(-808,2,211,14,8.5,10,stone);
        block(-808,10.5,211,14.4,.7,10.4,trim);
      }
      if(['mamluk','ottoman','representative'].includes(phase)) {
        slab([[-832,137],[-840.8,172],[-840.8,211],[-818,237],[-812,228],[-830,211],[-832,171],[-823,144]],-8,1.1,ground);
        line([-831,138],[-840,172],-6.9,7,1.5,masonry);
        line([-840,172],[-840,211],-6.9,7,1.5,masonry);
        line([-840,211],[-817,236],-6.9,7,1.5,masonry);
      }
      if(phase==='representative'){
        const [x,z]=SW;
        block(x,11.2,z,4.7,4.2,4.7,trim);
        cylinder(x,15.4,z,1.63,1.92,9.8);
        cylinder(x,25.1,z,2.1,1.55,.85,trim);
        cylinder(x,25.95,z,2.1,2.1,.6,trim);
        cylinder(x,26.55,z,1.2,1.34,4.2);
        cylinder(x,30.75,z,1.55,1.32,.45,trim);
        cylinder(x,31.2,z,.06,1.55,2.9,roof);
        cylinder(x,34.1,z,.045,.045,.75,roof,8);
      }
    }
  }
  for (const [m,geos] of parts) {
    const mesh=new T.Mesh(mergeGeometries(geos),m);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
  }
  return scene;
}
