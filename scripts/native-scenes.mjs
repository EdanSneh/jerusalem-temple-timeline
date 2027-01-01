import { russianCandleScene } from './russian-candle.mjs';
import { augustaScene } from './augusta-victoria.mjs';
import { burialCaveScene, cemeteryScene } from './cemetery.mjs';
import { churchScene } from './gethsemane.mjs';

export const nativeScenes = {
  'olives-cemetery': phase => phase === 'burial-caves' ? burialCaveScene() : cemeteryScene(phase),
  'all-nations': phase => ['representative', 'distant'].includes(phase) ? churchScene('all-nations', phase) : null,
  'mary-magdalene': phase => churchScene('mary-magdalene', phase),
  'russian-ascension': russianCandleScene,
  'augusta-victoria': phase => ['representative', 'distant'].includes(phase) ? augustaScene(phase) : null,
};
