import { russianCandleScene } from './russian-candle.mjs';
import { augustaScene } from './augusta-victoria.mjs';

import { churchScene } from './gethsemane.mjs';

export const nativeScenes = {
  'mary-magdalene': phase => churchScene('mary-magdalene', phase),
  'russian-ascension': russianCandleScene,
  'augusta-victoria': phase => ['representative', 'distant'].includes(phase) ? augustaScene(phase) : null,
};
