import * as THREE from 'three';

// Municipal signage survey, Jerusalem Development Authority (2011), pp. 19, 21, 26–27.
export const plaqueSpecs = {
  bezalel: { width: .45, height: .45, from: 1923, lines: ['JAFFA GATE', 'باب الخليل', 'שער יפו', 'קרמיקה בצלאל'] },
  jordanian: { width: .8, height: .4, from: 1966, lines: ['ميدان عمر بن الخطاب', 'OMAR IBN EL-KHATTAB SQ.'] },
  hebrew: { width: .8, height: .16, from: 1968, lines: ['ככר עמר אבן כ׳טאב'] },
};
const tiles = new Map();
function ceramic(kind, damaged = false) {
  const key = kind + ':' + damaged;
  if (tiles.has(key)) return tiles.get(key);
  const { width, height, lines } = plaqueSpecs[kind];
  const canvas = globalThis.document?.createElement('canvas');
  const ctx = canvas?.getContext('2d');
  const green = '#505b38', ivory = '#e9dfc4';
  let map;
  if (ctx) {
    const w = 1024, h = Math.round(w * height / width);
    canvas.width = w; canvas.height = h;
    const rectangle = (x,y,a,b,color) => {ctx.fillStyle=color;ctx.fillRect(x,y,a,b);};
    rectangle(0,0,w,h,ivory);
    const border = kind === 'bezalel' ? 87 : 37;
    rectangle(6,6,w-12,h-12,green);
    if(kind==='bezalel' && ctx.roundRect) {
      ctx.beginPath();ctx.roundRect(border,border,w-2*border,h-2*border,120);
      ctx.fillStyle=ivory;ctx.fill();
    } else rectangle(border,border,w-2*border,h-2*border,ivory);
    // Original alternating ornamental leaves/lozenges, not a photo texture.
    for (let x=border/2;x<w-border/2;x+=border*.8) {
      for (const y of [border*.2,h-border*.8]) rectangle(x,y,border*.4,border*.6,'#c4be80');
    }
    for (let y=border;y<h-border;y+=border*.8)
      for (const x of [border*.2,w-border*.8]) rectangle(x,y,border*.6,border*.4,'#c4be80');
    ctx.textAlign='center';ctx.textBaseline='middle';
    const line = (text,y,size,direction,color,font='serif') => {
      ctx.direction=direction;ctx.font='bold '+size+'px '+font;
      ctx.fillStyle=color;ctx.fillText(text,w/2,y,w-border*2-25);
    };
    if(kind==='bezalel') {
      line(lines[0],h*.28,104,'ltr',green);
      line(lines[1],h*.45,138,'rtl',green);
      line(lines[2],h*.62,156,'rtl',green);
      line(lines[3],h*.78,48,'rtl',green);
      for (let i=1;i<3;i++){rectangle(w*i/3-2,0,4,h,'#c7bfa8');rectangle(0,h*i/3-2,w,4,'#c7bfa8');}
      if(damaged) for(const [i,j] of [[0,0],[1,0],[2,0],[2,1]]) {
        rectangle(i*w/3+3,j*h/3+3,w/3-6,h/3-6,'#b6a58c');
        rectangle(i*w/3+32,j*h/3+35,w/3-70,8,'#d7ccb4');
      }
    } else if(kind==='jordanian') {
      line(lines[0],h*.35,100,'rtl','#302f29');
      line(lines[1],h*.70,66,'ltr','#302f29','Arial');
    } else line(lines[0],h*.5,100,'rtl','#302f29');
    map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  }
  const material=new THREE.MeshStandardMaterial({color:map?0xffffff:0xe9dfc4,map,roughness:.62});
  tiles.set(key,material);
  return material;
}
function plaque(kind, position, heading, damaged=false) {
  const spec=plaqueSpecs[kind];
  const group=new THREE.Group();
  group.name=damaged?'Outer damaged Bezalel plaque':kind==='bezalel'?'Inner Bezalel Jaffa Gate plaque':kind==='jordanian'?'Jordanian Omar square plaque':'Later Hebrew square-name strip';
  group.position.fromArray(position);group.rotation.y=heading;
  group.userData={noCollision:true, plaqueKind:kind, from:spec.from, lines:spec.lines};
  const backing=new THREE.Mesh(new THREE.BoxGeometry(spec.width,spec.height,.018),new THREE.MeshStandardMaterial({color:0xa89e83,roughness:.84}));
  const front=new THREE.Mesh(new THREE.PlaneGeometry(spec.width,spec.height),ceramic(kind,damaged));
  front.position.z=.0095;
  group.add(backing,front);
  return group;
}
function setYear(root,year) {
  for(const child of root.children) child.visible=year>=child.userData.from;
  return root;
}
function pair(root,place,heading) {
  root.add(plaque('bezalel',place(-.29,3.55),heading),
    plaque('jordanian',place(0,2.25),heading),
    plaque('hebrew',place(0,2.54),heading));
}
// Interior northwest-facing wall return and exterior southern facade.
// Surveyed tile dimensions, photo-relative mounts on the schematic gate geometry.
export function modernJaffaPlaques(parent,grade) {
  const group=new THREE.Group();group.name='Historic Jaffa Gate plaques';group.userData.noCollision=true;
  const inside=(u,y)=>[-6.011,grade(-6,-9.5)+y,-9.48+u];
  pair(group,inside,-Math.PI/2);
  group.add(plaque('bezalel',[6.011,grade(6,-3.5)+6.1,-3.5],Math.PI/2,true));
  parent.add(group);return setYear(group,2026);
}
// Pre-2011 GLBs have a schematic straight portal. Mount on the closest
// supported jamb rather than floating a modern side-return in absent geometry.
export function historicalJaffaPlaques(parent,year) {
  let group=parent.getObjectByName('Historic Jaffa Gate plaques');
  if(!group){
    group=new THREE.Group();group.name='Historic Jaffa Gate plaques';group.userData.noCollision=true;
    parent.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(parent);
    const center=bounds.getCenter(new THREE.Vector3()), size=bounds.getSize(new THREE.Vector3());
    const centerX=center.x+size.x*.30;
    function mount(x,y,side){
      const origin=new THREE.Vector3(x,y,side>0?bounds.max.z+1:bounds.min.z-1);
      const hit=new THREE.Raycaster(origin,new THREE.Vector3(0,0,-side)).intersectObject(parent,true)[0];
      return [x,y,(hit?hit.point.z:side>0?bounds.max.z:bounds.min.z)+side*.011];
    }
    pair(group,(u,y)=>mount(centerX-u,y,-1),Math.PI);
    group.add(plaque('bezalel',mount(center.x-size.x*.3,6.1,1),0,true));
    parent.add(group);
  }
  return setYear(group,year);
}
