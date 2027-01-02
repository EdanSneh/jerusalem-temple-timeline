import { pilgrimageChurches } from "./pilgrimage-churches.js";
// Detailed assets with independently generated lightweight phase-matched GLBs.
export const distantLandmarks = new Set([
  'muristan-bazaar','cotton-market','austrian-hospice','tower-of-david',
  'khan-sultan','hezekiah-pool','chain-gate','western-cardo','eastern-cardo',
  'decumanus','muslim-market','hurva','saint-james','jaffa-road','omar',
  ...Object.keys(pilgrimageChurches),
]);
