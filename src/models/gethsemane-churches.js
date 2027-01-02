import { createLandmark } from './landmark.js';
import { bench } from './ground.js';
import { churchSites } from '../core/background.js';

const { mary, nations } = churchSites;
export const churchPad = site => bench(site.x, site.z, site.length + 2.3, site.width + 2.5);
const maryGround = churchPad(mary).top;
const nationsGround = churchPad(nations).top;
export { mary, nations, maryGround, nationsGround };

export function createGethsemane(detail, loader) {
  const magdalene = createLandmark(
    'mary-magdalene', 'Church of St. Mary Magdalene', [mary.x, maryGround, mary.z], detail, 220, 8, loader, Math.PI / 2,
  );
  const basilica = createLandmark(
    'all-nations', 'Church of All Nations', [nations.x, nationsGround, nations.z], detail, 220, 8, loader, Math.PI / 2,
  );
  return {
    magdalene: magdalene.group, basilica: basilica.group,
    prepareMagdalene: magdalene.prepare, prepareBasilica: basilica.prepare,
  };
}
