// Explicit material palette for previously untextured architectural scenes.
// Do not use it on distant/actor proxies or on an unknown material/color.
import { texture } from './model-textures.mjs';

export const texturedNativePhases = {
  dormition:['representative'],
  'mary-magdalene':['representative'],
  'olives-cemetery':['representative','burial-caves'],
  'russian-ascension':['representative'],
  'al-aqsa':['umayyad'],
  'all-nations':['representative'],
  'augusta-victoria':['representative'],
  'dome-of-the-chain':['later'],
  'dome-of-the-rock':['umayyad'],
  'hebrew-university':['cornerstone','opening'],
  hurva:['original'],
  'scopus-water-tower':['representative'],
  'second-temple':['herodian','ruins-70'],
  'western-arcade':['later'],
};
const masonry=['dressed-stone',[2.8,2.4]];
const largeStone=['dressed-stone',[4.0,3.2]];
const stone=['stone-grain',[1.6,1.6]];
const marble=['marble-grain',[1.4,2.0]];
const metal=['sheet-metal',[2.5,2.5]];
const leaf=['gold-grain',[1.2,1.2]];
const roof=['roof-tile-soft',[1.6,1.2]];
const wood=['cedar',[1.6,2.4]];
const mosaic=['tesserae',[.36,.36]];
// The named shared builder colors denote architectural elements, not a
// generic color-to-texture guess. Bright sculpted trim/columns and monolithic
// stone slabs use fine grain, not fake brick joints.
const shared={
  [0xd6bd93]:masonry, [0xa48a6a]:largeStone, [0xf1e2c2]:stone,
  [0xd4bf9f]:stone, [0xf0dfba]:stone, [0xe0ccac]:largeStone,
  [0xdec9aa]:marble, [0xd7c4a8]:stone,
};
const overrides={
  dormition:{[0x656d72]:metal},
  'mary-magdalene':{[0xe4ccb2]:masonry,[0xf0e3d0]:stone,[0xca9650]:leaf},
  'olives-cemetery':{[0xb3a386]:masonry,[0xd0b991]:stone,[0xe1cdaa]:stone,[0xbfac8e]:stone,[0xd6bd93]:stone},
  'russian-ascension':{[0xded0ad]:masonry,[0x9b9d88]:metal},
  'al-aqsa':{[0xcfb98e]:stone,[0x686b65]:metal,[0x707876]:metal,[0x80654b]:wood},
  'all-nations':{[0xe4ccb2]:masonry,[0xf0e3d0]:stone,[0x647374]:metal,[0x978458]:mosaic},
  'augusta-victoria':{[0xba9e73]:masonry,[0x7c6156]:roof,[0x616d66]:metal},
  'dome-of-the-chain':{[0x656d72]:metal},
  'dome-of-the-rock':{[0xefe3cb]:marble,[0x41645b]:mosaic,[0x597f71]:mosaic,[0x997341]:leaf,[0x7e8272]:metal,[0xaaa08a]:stone},
  'hebrew-university':{[0x9b6850]:roof},
  hurva:{[0xf1e2c2]:masonry,[0xdec9aa]:stone},
  'scopus-water-tower':{[0x656d72]:metal},
  'second-temple':{[0x976349]:roof,[0xb78261]:roof,[0xca9650]:leaf,[0xaf9680]:stone,[0xb4a18d]:stone,[0xc7b196]:stone,[0x49372e]:wood},
};
export function decorateNativeMaterials(id,scene) {
  if(!texturedNativePhases[id]?.includes(scene.name))return;
  const palette={...shared,...overrides[id]};
  scene.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.geometry.attributes.uv)return;
    for(const material of [mesh.material].flat()){
      if(material.map||material.userData.finish||material.userData.masonry)continue;
      const spec=palette[material.color?.getHex()];
      if(!spec)continue;
      const [pattern,tileMetres]=spec;
      material.map=texture(pattern);
      material.userData.metricSurface={pattern,tileMetres};
      material.name ||= pattern;
    }
  });
}
