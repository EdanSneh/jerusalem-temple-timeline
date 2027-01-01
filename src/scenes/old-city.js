export { createOldCity } from '../models/old-city-quarters.js';
export { createFoundationSection } from '../models/temple-foundations.js';

export const cityClearing = [-238, 40, 167];

export const oldCityViews = {
  wall: { title: 'Western Wall', position: [-237, 9, 188], focus: [-151, -9.4, 110], fov: 49 },
  quarters: { title: 'Old City streets', position: [-515, 121, 248], focus: [-270, -14, 21], fov: 48 },
  foundations: { title: 'Under the platform', position: [-357, 133, 384], focus: [9, -14, 34], fov: 43 },
};

export const oldCityLabels = [
  ['Western Wall', [-146, 5.4, 110], 'westernWall', ['wall', 'quarters'], 'western-wall'],
  ['Prayer lane', [-144, -18, 109], 'prayerLane', ['wall', 'quarters'], 'western-wall'],
  ['Jewish Quarter', [-299, 5, 147], 'quarters', ['quarters', 'wall']],
  ['Muslim Quarter', [-242, 6, -75], 'quarters', ['quarters']],
  ['Mughrabi Quarter', [-205, -7, 125], 'historicQuarter', ['quarters', 'wall'], 'mughrabi-quarter'],
  ['Limestone ridge', [-64, 1, -48], 'section', ['foundations']],
  ['Level esplanade', [83, 1, -137], 'section', ['foundations']],
  ['Terrace fill', [19, -13.5, 74], 'section', ['foundations']],
  ['Southern vaults', [44, -10, 154], 'section', ['foundations']],
];
