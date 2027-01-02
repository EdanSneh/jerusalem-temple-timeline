import { russianCandleScene } from './russian-candle.mjs';
import { augustaScene } from './augusta-victoria.mjs';
import { burialCaveScene, cemeteryScene } from './cemetery.mjs';
import { churchScene } from './gethsemane.mjs';
import { scopusScene } from './scopus.mjs';
import { dormitionScene, waterTowerScene, originalHurvaScene } from './city-landmarks.mjs';
import { rebuiltHurvaScene } from './hurva.mjs';
import { herodianScene } from './herodian-temple.mjs';
import { ruinsScene } from './temple-ruins.mjs';
import { shrineScene, mosqueScene } from './umayyad.mjs';
import { createFoundationSection } from './temple-foundations.mjs';
import { Scene, Matrix4, Mesh } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildOmarMosque } from '../src/models/holy-sepulchre-parvis.js';
import { createModelBuilder } from '../src/core/modeling.js';
import { prayerCourtsScene, westernWallScene } from './western-wall.mjs';
import { rockShrineScene } from './rock-shrine.mjs';
import { qibliScene, chainScene, arcadeScene } from './later-mount.mjs';

import { marketScene, metricBuildings } from './mamluk-markets.mjs';
import { jaffaRoadScene } from './jaffa-road.mjs';
import { romanStreetScene } from './roman-streets.mjs';
import { towerOfDavidScene } from './tower-of-david.mjs';
import { hezekiahPoolScene } from './hezekiah-pool.mjs';
import { muslimMarketScene } from './muslim-market.mjs';
import { viaScene,ecceScene } from './via-dolorosa.mjs';
import { redeemerScene } from './redeemer-tower.mjs';
import { saintJamesScene } from './saint-james.mjs';

import { pilgrimageChurchScene } from './pilgrimage-churches.mjs';
import { pilgrimageChurches } from '../src/data/pilgrimage-churches.js';

export const nativeScenes = {
  ...Object.fromEntries(Object.keys(pilgrimageChurches).map(id => [id, phase => pilgrimageChurchScene(id, phase)])),
  omar: phase => {
    const scene=new Scene();scene.name=phase;scene.userData={landmark:'omar',reconstruction:true};
    buildOmarMosque(scene,createModelBuilder(),phase,false);
    scene.updateMatrixWorld(true);
    const parts=new Map(), instance=new Matrix4();
    scene.traverse(mesh=>{
      if(!mesh.isMesh)return;
      if(!parts.has(mesh.material))parts.set(mesh.material,[]);
      const group=parts.get(mesh.material);
      for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
        const transform=mesh.matrixWorld.clone();
        if(mesh.isInstancedMesh){mesh.getMatrixAt(i,instance);transform.multiply(instance);}
        const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
        group.push(geometry.applyMatrix4(transform));
      }
    });
    scene.clear();
    for(const [material,geometries] of parts){const merged=mergeGeometries(geometries);scene.add(new Mesh(merged,material));}
    return scene;
  },
  ...Object.fromEntries(Object.keys(metricBuildings).map(id => [id, phase => marketScene(id, phase)])),
  'jaffa-road': jaffaRoadScene,
  'via-dolorosa': viaScene,
  'ecce-homo': ecceScene,
  'tower-of-david': towerOfDavidScene,
  'hezekiah-pool': hezekiahPoolScene,
  'muslim-market': muslimMarketScene,
  'saint-james': saintJamesScene,
  redeemer: redeemerScene,
  'western-cardo': phase => romanStreetScene('western-cardo', phase),
  'eastern-cardo': phase => romanStreetScene('eastern-cardo', phase),
  decumanus: phase => romanStreetScene('decumanus', phase),
  'western-arcade': phase => phase === 'later' ? arcadeScene() : null,
  'dome-of-the-chain': phase => phase === 'later' ? chainScene() : null,
  'western-wall': phase => phase.startsWith('wall') ? westernWallScene(phase) : null,
  'western-plaza': phase => phase.startsWith('courts') ? prayerCourtsScene(phase) : null,
  'temple-mount': phase => phase === 'foundations' ? createFoundationSection(createModelBuilder()) : null,
  'al-aqsa': phase => phase === 'umayyad' ? mosqueScene() : phase === 'qibli' ? qibliScene() : null,
  'dome-of-the-rock': phase => phase === 'umayyad' ? shrineScene() : phase === 'later-shrine' ? rockShrineScene() : null,
  'second-temple': phase => phase === 'herodian' ? herodianScene() : phase === 'ruins-70' ? ruinsScene() : null,
  hurva: phase => phase === 'original' ? originalHurvaScene() : phase === 'representative' ? rebuiltHurvaScene() : null,
  dormition: dormitionScene,
  'scopus-water-tower': phase => phase === 'representative' ? waterTowerScene() : null,
  'hebrew-university': phase => phase === 'representative' ? null : scopusScene(phase),
  'olives-cemetery': phase => phase === 'burial-caves' ? burialCaveScene() : cemeteryScene(phase),
  'all-nations': phase => ['representative', 'distant'].includes(phase) ? churchScene('all-nations', phase) : null,
  'mary-magdalene': phase => churchScene('mary-magdalene', phase),
  'russian-ascension': russianCandleScene,
  'augusta-victoria': phase => ['representative', 'distant'].includes(phase) ? augustaScene(phase) : null,
};
