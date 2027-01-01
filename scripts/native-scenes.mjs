import { russianCandleScene } from './russian-candle.mjs';
import { augustaScene } from './augusta-victoria.mjs';

export const nativeScenes = {
  'russian-ascension': russianCandleScene,
  'augusta-victoria': phase => ['representative', 'distant'].includes(phase) ? augustaScene(phase) : null,
};
