import * as T from 'three';
import { mergeGeometries,mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { texture } from './model-textures.mjs';
import { grade, footprint } from '../src/models/ground.js';
import { pilgrimageChurches } from '../src/data/pilgrimage-churches.js';

const material=(name,color,pattern='limestone')=>new T.MeshStandardMaterial({name,color,map:texture(pattern),roughness:.88});
const masonry=material('Limestone ashlar',0xdbccb4), dress=material('Dressed limestone',0xf2dfbc);
const shade=material('Recessed vault',0x574d3e,'sand'), clay=material('Clay tiles',0xaa6251,'terracotta');
const slate=material('Lead roofing',0x7e8485,'qibli-lead-dome'), black=material('Dark metal roof',0x3b4144,'metal');
const wood=material('Dark timber joinery',0x513f2e,'cedar'), gold=material('Bronze details',0xb59a62,'metal');
const tile=material('Blue ceramic panels',0x6985b3,'glazed-tile');
const boxGeo=new T.BoxGeometry();
const TAU=Math.PI*2;
const center=pts=>[pts.reduce((a,p)=>a+p[0],0)/pts.length,pts.reduce((a,p)=>a+p[1],0)/pts.length];
const area=pts=>pts.reduce((a,p,i)=>a+p[0]*pts[(i+1)%pts.length][1]-p[1]*pts[(i+1)%pts.length][0],0)/2;
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const inset=(pts,f)=>{const [x,z]=center(pts);return pts.map(([a,b])=>[x+(a-x)*f,z+(b-z)*f]);};

export function pilgrimageChurchScene(id,phase,{coarse=false}={}){
  const site=pilgrimageChurches[id], modern=phase!=='earlier', far=phase==='distant', simple=far||coarse;
  const scene=new T.Scene();scene.name=phase;
  scene.userData={landmark:id,metricBuilding:true,registeredMetres:true,reconstruction:true,
    interpretation:'Mapped extant exterior envelope; architectural elevations and historical phases are source-informed estimates.'};
  const ps=site.polygons.map(poly=>poly.map(([x,z])=>[x-site.anchor[0],z-site.anchor[1]]));
  let p=ps[0], [cx,cz]=center(p);
  const [wx,wz]=site.anchor, g=grade(footprint(wx,wz,site.span,site.span),2026);
  const y0=g.high+.07, low=g.low-y0-.25;
  const parts=new Map();
  function add(geometry,m,x=0,y=0,z=0,a=0) {
    let geo=geometry.index?geometry.toNonIndexed():geometry;
    geo.rotateY(a).translate(x,y,z);
    const pos=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
    if(uv)for(let i=0;i<pos.count;i++){
      const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),s=m===tile?.85:2.2;
      uv.setXY(i,(ax>ay&&ax>az?pos.getZ(i):pos.getX(i))/s,(ay>ax&&ay>az?pos.getZ(i):pos.getY(i))/(s*.76));
    }
    if(!parts.has(m))parts.set(m,[]);parts.get(m).push(geo);
  }
  function box(x,y,z,w,h,d,m=masonry,a=0){if(Math.min(w,h,d)>0)add(boxGeo.clone().scale(w,h,d),m,x,y+h/2,z,a)}
  function slab(pts,y,h,m=masonry){
    const shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)));
    add(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:2}).rotateX(-Math.PI/2),m,0,y,0);
  }
  function cylinder(x,y,z,r,h,m=masonry,rTop=r,n=coarse?16:far?12:28){add(new T.CylinderGeometry(rTop,r,h,n),m,x,y+h/2,z);}
  function dome(x,y,z,r,h,m){
    add(new T.SphereGeometry(1,coarse?20:far?14:32,coarse?10:far?6:12,0,TAU,0,Math.PI/2).scale(r,h,r),m,x,y,z);
  }
  function cross(x,y,z,h=1.3){box(x,y,z,.13,h,.13,gold);box(x,y+h*.63,z,h*.62,.13,.13,gold);}
  function edge(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
    return {L,angle:-Math.atan2(dz,dx),P:(u,v=0)=>[a[0]+dx*u/L-dz*v/L,a[1]+dz*u/L+dx*v/L]};
  }
  // Recessed stone surrounds and arched timber/glazed panels, all attached to a wall.
  function arch(x,y,z,w,h,angle,door=false,face=shade){
    const outline=new T.Shape();outline.moveTo(-w/2,0);outline.lineTo(w/2,0);outline.lineTo(w/2,h-w/2);
    outline.absarc(0,h-w/2,w/2,0,Math.PI,false);outline.lineTo(-w/2,0);
    add(new T.ExtrudeGeometry(outline,{depth:.035,bevelEnabled:false,curveSegments:coarse?4:8}),face,x,y,z,angle);
    if(simple)return;
    const q=w*.5+.10,spring=h-w*.5;
    for(let i=0;i<8;i++){let t=(i+.5)*Math.PI/8;let v=q*Math.cos(t),u=spring+q*Math.sin(t);
      box(x+v*Math.cos(angle),y+u-.065,z-v*Math.sin(angle),.17,.13,.09,dress,angle);}
    for(let side of [-1,1])box(x+side*q*Math.cos(angle),y,z-side*q*Math.sin(angle),.16,spring,.10,dress,angle);
    if(door){box(x,y,z,.065,h*.85,.08,dress,angle);}
  }
  function facade(pts,H,doorEdge=0,doorW=1.4){
    const ccw=area(pts)>0;
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length],{L,P,angle}=edge(a,b),inward=ccw?1:-1;
      let [x,z]=P(L/2,inward*.095);
      box(x,low,z,L+.02,H-low,.19,masonry,angle);
      [x,z]=P(L/2,inward*.085);box(x,H-.19,z,L,.19,.17,dress,angle);
      if(far||L<2.6)continue;
      const sign=ccw?Math.PI:0, facing=angle+sign;
      const count=Math.max(1,Math.floor(L/4.1));
      for(let j=0;j<count;j++){
        const u=(j+.5)*L/count;
        [x,z]=P(u,-inward*.023);
        if(i===doorEdge&&j===Math.floor(count/2))arch(x,.03,z,Math.min(doorW,L*.53),Math.min(3.5,H*.68),facing,true,wood);
        else {
          arch(x,H*.46,z,Math.min(1.10,L*.40),Math.min(2.0,H*.32),facing);
          if(id==='greek-saint-stephen'){
            arch(x,H*.12,z,Math.min(1.0,L*.4),1.7,facing);
            arch(x,H*.78,z,Math.min(1.0,L*.4),1.9,facing);
          }
        }
      }
    }
    slab(pts,low,.2,dress);slab(pts,H-.07,.17,dress);
  }
  function roof(pts,H,rise,m=clay){
    const [x,z]=center(pts),xi=pts.map(p=>p[0]),zi=pts.map(p=>p[1]);
    const EW=Math.max(...xi)-Math.min(...xi)>Math.max(...zi)-Math.min(...zi);
    const long=(EW?Math.max(...xi)-Math.min(...xi):Math.max(...zi)-Math.min(...zi))*.27;
    const vertices=[];
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length];
      const peak=q=>[x+(EW?Math.sign(q[0]-x)*long:0),H+rise,z+(!EW?Math.sign(q[1]-z)*long:0)];
      const A=[a[0],H,a[1]],B=[b[0],H,b[1]],C=peak(b),D=peak(a);
      if(area(pts)>0)vertices.push(...A,...C,...B,...A,...D,...C);
      else vertices.push(...A,...B,...C,...A,...C,...D);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
    geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));add(geo,m);
  }
  // Bell apertures are formed by supported masonry corners and cross beams, not floating arches.
  function belfry(x,z,w,d,y,h,roofMat=slate,cap=true){
    const pier=Math.min(w,d)*.20;
    for(const sx of [-1,1])for(const sz of [-1,1])box(x+sx*(w-pier)/2,y,z+sz*(d-pier)/2,pier,h,pier,dress);
    const rise=Math.min(w,d)*.35;
    for(const sx of [-1,1])box(x+sx*(w-pier)/2,y+h-rise,z,pier,rise,d,dress);
    for(const sz of [-1,1])box(x,y+h-rise,z+sz*(d-pier)/2,w,rise,pier,dress);
    slab(rect(x,z,w,d),y+h,.24,dress);
    if(!simple)for(const sx of [-1,1])for(const sz of [-1,1])box(x+sx*(w-pier)/2,y+h-.48,z+sz*(d-pier)/2,pier,.45,pier,masonry);
    cylinder(x,y+.2,z,w*.14,h*.5,gold,w*.095,12);
    if(cap){dome(x,y+h+.24,z,Math.min(w,d)*.45,Math.min(w,d)*.42,roofMat);
    cross(x,y+h+.24+Math.min(w,d)*.42,z,1.0);}
  }
  if(id==='kidane-mehret'){
    // Round church with a tall drum and dark domed superstructure; no invented bell tower.
    facade(p,9,5,2.4);
    cylinder(cx,9,cz,10,4.3,dress);cylinder(cx,13.3,cz,10,.5,masonry);
    for(let i=0;i<16;i++){const a=i*TAU/16,r=10.013;arch(cx+r*Math.sin(a),9.65,cz+r*Math.cos(a),.85,2.35,a);}
    dome(cx,13.8,cz,10,12.5,black);cross(cx,26.3,cz,2.0);
  }else if(id==='monastery-cross'){
    // Fortress envelope with open courtyard (not a giant filled block). East-side basilica.
    const ccw=area(p)>0;
    for(let i=0;i<p.length;i++){
      const {P,L,angle}=edge(p[i],p[(i+1)%p.length]);const [x,z]=P(L/2,(ccw?1:-1)*1.5);
      box(x,low,z,L+.03,8-low,3,masonry,angle);box(x,8,z,L,.32,3,dress,angle);
      if(!simple)for(let j=1;j<L/10;j++){let [a,b]=P(j*10,(ccw?-1:1)*.12);arch(a,4.4,b,.75,1.4,angle+(ccw?Math.PI:0));}
    }
    // Narrow perimeter wings; courtyard between the wings and sanctuary.
    for(const [x,z,w,d] of [[-19,-7,10,47],[0,-29,26,10],[13,29,19,15]]){
      facade(rect(x,z,w,d),7,0);roof(rect(x,z,w,d),7.1,1.7,clay);
    }
    const church=rect(13,0,17,34);
    facade(church,9,3,2);roof(church,9.1,2,clay);
    cylinder(13,10.8,0,4,2.4,dress);dome(13,13.2,0,4,3.4,slate);cross(13,16.6,0);
    for(const z of [-10,10]){cylinder(13,10.7,z,2.8,.8,masonry);dome(13,11.5,z,2.8,2.0,clay);}
    if(modern){box(2,0,11,4.2,11,4.2,masonry);belfry(2,11,3.8,3.8,11,3.2);}
  }else{
    // Named building outlines, self-contained volume. Shapes follow each church's plan and photographed roof type.
    let H=id==='greek-saint-stephen'?12.5:site.height;
    if(id==='bethphage'&&!modern){p=inset(p,.72);H=5.2;}
    const entrance=(id==='alexander-nevsky'?0:id==='saint-saviour'?0:id==='holy-archangels'?3:id==='saint-john-baptist'?8:3);
    facade(p,H,entrance,2);
    switch(id){
      case 'saint-john-baptist':
        slab(p,H,.22,dress);cylinder(cx,H+.22,cz,4.7,1.5,masonry);
        dome(cx,H+1.72,cz,4.7,3.2,modern?slate:clay);cross(cx,H+4.92,cz);
        if(modern){
          const [tx,tz]=center(ps[1]);slab(ps[1],low,H-low+1,dress); // tower exactly on mapped western footprint
          belfry(tx,tz,1.8,1.8,H+1,3.4);
        }
        break;
      case 'alexander-nevsky':
        roof(p,H+.12,1.4,clay);cross(cx,H+1.52,cz,.85);
        break;
      case 'saint-saviour': {
        roof(p,H+.12,2.2,clay);
        const [tx,tz]=center(p.slice(3,6));
        const tower=rect(tx,tz,4.5,4.5);
        slab(tower,0,modern?25:17,masonry);
        if(modern&&!simple){
          for(let a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){const r=2.27;add(new T.CylinderGeometry(.64,.64,.08,18).rotateX(Math.PI/2),dress,tx+r*Math.sin(a),22.3,tz+r*Math.cos(a),a);}
        }
        belfry(tx,tz,4.2,4.2,modern?25:17,4.0);
        break;}
      case 'holy-archangels':
        slab(p,H,.3,dress);dome(cx,H+.3,cz,3.0,1.7,clay);cross(cx,H+2,cz,.9);
        if(modern&&!simple){
          const {P,L,angle}=edge(p[3],p[0]);const [x,z]=P(L/2,-.05);box(x,2.2,z,1.8,.48,.10,tile,angle);
        }break;
      case 'dominican-saint-stephen':
        roof(p,H+.1,3.3,clay);
        // Raised bell tower at the western end integrated with nave.
        box(-17,0,1,5.1,17,5.1,masonry);belfry(-17,1,4.8,4.8,17,4.5);
        cross(cx,H+3.4,cz);
        break;
      case 'greek-saint-stephen':
        slab(p,H,.25,dress);
        // The photographed tower at the western return is mapped separately as a building part.
        const tower=[ [236.6,-270.9],[242.8,-272.1],[243.5,-267.9],[237.3,-266.8] ].map(([x,z])=>[x-site.anchor[0],z-site.anchor[1]]);
        const [tx,tz]=center(tower);
        slab(tower,H,2.1,masonry);
        belfry(tx,tz,3.6,3.6,H+2.1,3.0,dress,false);
        belfry(tx,tz,2.5,2.5,H+5.35,2.2,dress);
        cylinder(cx+3,H+.25,cz,2.7,.9,masonry);
        dome(cx+3,H+1.15,cz,2.7,1.85,dress);
        dome(cx+11,H-.4,cz+1.0,2.2,1.05,slate);
        break;
      case 'bethphage':
        roof(p,H+.12,1.45,clay);
        if(modern){box(-3.8,0,-2,2.9,8.3,2.9,masonry);belfry(-3.8,-2,2.7,2.7,8.3,2.2);}
        cross(cx,H+1.57,cz);
        break;
    }
  }
  for(const [mat,gs] of parts){let merged=mergeGeometries(gs);const material=coarse?new T.MeshStandardMaterial({name:mat.name,color:mat.color,roughness:mat.roughness}):mat;if(coarse){merged.deleteAttribute('uv');merged=mergeVertices(merged);}const mesh=new T.Mesh(merged,material);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}
  const b=new T.Box3().setFromObject(scene);scene.userData.baseY=y0+b.min.y;
  for(const mesh of scene.children)mesh.geometry.translate(0,-b.min.y,0);
  return scene;
}
