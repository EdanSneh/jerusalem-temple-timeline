import { russianCandleScene } from './russian-candle.mjs';
import { augustaScene } from './augusta-victoria.mjs';
import { burialCaveScene, cemeteryScene } from './cemetery.mjs';
import { churchScene } from './gethsemane.mjs';

import { scopusScene } from './scopus.mjs';

import { dormitionScene, waterTowerScene, originalHurvaScene } from './city-landmarks.mjs';

export const nativeScenes = {
  hurva: phase => phase === 'original' ? originalHurvaScene() : null,
  dormition: dormitionScene,
  'scopus-water-tower': waterTowerScene,
  'hebrew-university': phase => phase === 'representative' ? null : scopusScene(phase),
  'olives-cemetery': phase => phase === 'burial-caves' ? burialCaveScene() : cemeteryScene(phase),
  'all-nations': phase => ['representative', 'distant'].includes(phase) ? churchScene('all-nations', phase) : null,
  'mary-magdalene': phase => churchScene('mary-magdalene', phase),
  'russian-ascension': russianCandleScene,
  'augusta-victoria': phase => ['representative', 'distant'].includes(phase) ? augustaScene(phase) : null,
};
