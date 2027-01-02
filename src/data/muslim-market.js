// OpenStreetMap geometry © OpenStreetMap contributors, ODbL 1.0.
// Beit HaBad / Suq Khan al-Zeit pedestrian ways 256298879, 362057744, 362070010.
// This is the mapped central spine, not every lane of the larger market network.
export const muslimMarket = {
  anchor: [-478, -213],
  span: 329,
  // OSM ways lack surveyed width tags. Use the map import's standard 2.9m
  // pedestrian corridor, tapering against neighboring mapped building edges.
  nominalWidth: 2.9,
  route: [
    [-482.2,-375.2],[-486.7,-371.7],[-486.7,-348.8],[-484.7,-327.9],
    [-484.6,-322.8],[-483.1,-281.8],[-481.1,-276.7],[-479.2,-227.3],
    [-477.8,-207.4],[-477.6,-205.8],[-476.7,-178.8],[-473.2,-171.2],
    [-472.2,-142.8],[-470.6,-114.8],[-470.7,-95.6],[-470.4,-92.9],
    [-469.7,-75.7],[-469.6,-71.4],[-469.4,-50],
  ],
};
