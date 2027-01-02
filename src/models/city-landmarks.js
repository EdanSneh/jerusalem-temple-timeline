import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { detailDemand, worldBounds } from '../core/distance-lod.js';
import { loadScenes } from './landmark.js';
import { placeHurva } from './hurva.js';
import { bench } from './ground.js';
import * as THREE from 'three';
import { ashlarTexture } from '../textures/stone-textures.js';
import { cityHeight } from './site-plan.js';

export function createCityLandmarks(builder, loader, lodEnabled=!loader) {
  const { use, box, boxBetween, cylinder, slab, solid, part, material, flushParts,
    limestone, ashlar, marble, recess, brightStone } = builder;
  const landmarks = new THREE.Group();
  landmarks.name = 'Standing Old City landmarks';
  const hurva = new THREE.Group();
  hurva.name = 'Hurva Synagogue';
  const dormition = new THREE.Group();
  dormition.name = 'Dormition Abbey';
  const scopus = new THREE.Group();
  scopus.name = 'Mount Scopus water tower';
  use(landmarks);
  const ancientStone = material(0xc9b48d);
  ancientStone.map = ashlarTexture();
  const gray = material(0x656d72);
  const bronze = material(0xb58239, 0.53, 0.45);
  const vault = new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const conicalRoof = new THREE.ConeGeometry(1, 1, 16);
  function greyDome(x, y, z, diameter, rise) {
    cylinder(limestone, x, y + 1.45, z, diameter, 2.9);
    part(vault, gray, x, y + 2.9, z, diameter / 2 + 0.26, rise, diameter / 2 + 0.26);
  }
  function cross(x,y,z,size) {
    box(bronze, x, y + size / 2, z, 0.11, size, 0.12);
    box(bronze, x, y + size * 0.66, z, size * 0.63, 0.11, 0.14);
  }
  const sepulchreY = cityHeight(-560, -64);
  box(limestone, -551, sepulchreY + 6.3, -58, 73.8, 12.6, 39);
  box(limestone, -582, sepulchreY + 9.8, -62, 30.6, 19.6, 29.4);
  greyDome(-581, sepulchreY + 19.3, -65, 28.8, 12.5);
  greyDome(-545, sepulchreY + 13.0, -72, 17.1, 8.45);
  box(ancientStone, -542, sepulchreY + 10, -34, 13.5, 20, 12.4);
  cross(-581, sepulchreY + 34.9, -65, 2.1);
  cross(-545, sepulchreY + 24.4, -72, 1.5);
  flushParts();
  const original = new THREE.Group();
  const rebuilt = placeHurva(new THREE.Group());
  hurva.add(original, rebuilt);
  function setHurvaYear(year) {
    original.visible = year < 2010;
    rebuilt.visible = !original.visible;
  }
  setHurvaYear(2010);
  const prepareHurva = loadScenes('hurva', loader, get => {
    original.add(get('original'));
    rebuilt.add(get('representative'));
  },lodEnabled?'../lod/hurva.glb':'hurva/model.glb');
  let hurvaFull,hurvaPending,hurvaWanted=false,hurvaBounds;
  function updateHurvaLOD(camera,selected,human,onChange){
    if(!lodEnabled||!hurva.visible||!original.children.length||!rebuilt.children.length)return;
    hurvaBounds??=worldBounds(rebuilt);
    hurvaWanted=detailDemand(camera,hurvaBounds,36,selected==='hurva',Boolean(hurvaFull),human);
    if(!hurvaWanted&&hurvaFull){
      for(const [parent,full] of [[original,hurvaFull[0]],[rebuilt,hurvaFull[1]]]){
        parent.remove(full);parent.children[0].visible=true;full.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
      }
      hurvaFull=null;onChange(false);
    }
    if(!hurvaWanted||hurvaFull||hurvaPending)return;
    hurvaPending=loadScenes('hurva',new GLTFLoader(),get=>{
      if(!hurvaWanted)return;
      hurvaFull=[get('original'),get('representative')];
      for(const [parent,full] of [[original,hurvaFull[0]],[rebuilt,hurvaFull[1]]]){
        parent.children[0].visible=false;parent.add(full);
      }
      onChange(true);
    })().catch(error=>console.warn('Detailed Hurva unavailable',error)).finally(()=>{hurvaPending=null;});
  }
  use(landmarks);

  // Visible non-residential structures reinforce the perimeter silhouette.
  function minaret(x, z, base, height) {
    box(limestone, x, base + height * 0.3, z, 3.02, height * 0.60, 3.02);
    cylinder(limestone, x, base + height * 0.73, z, 2.64, height * 0.29);
    cylinder(marble, x, base + height * 0.6, z, 3.87, 0.6);
    cylinder(gray, x, base + height * 0.885, z, 3.37, 0.41);
    part(conicalRoof, gray, x, base + height * 0.949, z, 1.17, height * 0.115, 1.17);
  }
  const citadelY = cityHeight(-796, 178);
  slab([[-826,137],[-778,142],[-759,165],[-758,218],[-794,233],[-826,212]], citadelY + 2.4, 5.2, ashlar);
  for (const [x1,z1,x2,z2] of [[-826,137,-778,142],[-778,142,-759,165],[-759,165,-758,218],
    [-758,218,-794,233],[-794,233,-826,212],[-826,212,-826,137]]) {
    boxBetween(ancientStone, [x1,z1], [x2,z2], citadelY + 6.45, 12.9, 2.25);
  }
  box(ancientStone, -780, citadelY + 11.25, 146.4, 16, 22.5, 13.2);
  box(ancientStone, -816, citadelY + 6.0, 213.4, 15, 12, 13.8);
  minaret(-807.8, 212.6, citadelY + 8.4, 20.8);
  flushParts();
  const prepareDormition = loadScenes('dormition', loader, get => dormition.add(get('representative')), 'dormition.glb');
  use(landmarks);

  function gate(x, z, angle, width, height) {
    const y = cityHeight(x, z);
    const gateFace = new THREE.Shape();
    gateFace.moveTo(-0.5, 0);
    gateFace.lineTo(-0.19, 0);
    gateFace.lineTo(-0.19, 0.31);
    gateFace.absarc(0, 0.31, 0.19, Math.PI, 0, true);
    gateFace.lineTo(0.19, 0);
    gateFace.lineTo(0.5, 0);
    gateFace.lineTo(0.5, 0.87);
    gateFace.lineTo(-0.5, 0.87);
    gateFace.closePath();
    const geo = new THREE.ExtrudeGeometry(gateFace, { depth: 1, bevelEnabled: false, curveSegments: 16 });
    geo.scale(width, height, 5.1);
    solid(geo, ancientStone, x, y - 0.2, z, angle);
    for (let i = 0; i < 7; i++) {
      const dx = (i - 3) * (width - 1.0) / 7;
      box(limestone, x + Math.cos(angle) * dx, y + height * 0.9, z - Math.sin(angle) * dx,
        width / 17, height * 0.12, 1.36, angle);
    }
  }
  gate(-525, -439, -0.19, 25, 17);
  gate(97, -347, Math.PI / 2, 15.4, 11.2);
  gate(-164, 321, 0.15, 13.8, 10.1);
  gate(-792, 122, Math.PI * 0.45, 14.4, 13.9);
  const annY = cityHeight(50, -406);
  box(limestone, 50, annY + 7, -406, 23.5, 14, 32.2, -0.19);
  box(gray, 50, annY + 14.25, -406, 24.2, 0.79, 32.8, -0.19);
  part(vault, marble, 48, annY + 14.6, -415, 5.2, 4.58, 5.2);
  flushParts();
  const prepareWaterTower = loadScenes('scopus-water-tower', loader, get => scopus.add(get('representative')));
  return { landmarks, hurva, setHurvaYear, dormition, scopus, prepareDormition, prepareWaterTower, prepareHurva, updateHurvaLOD };
}
