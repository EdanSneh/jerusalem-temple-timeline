// Named map polygons that duplicate a separately modelled landmark.
export const duplicateFootprints = new Map([
  [375040918, 'redeemer'], // OSM bell tower building part replaced by the registered open-arcade model.
  [106249447, 'saint-saviour'],
  [166965387, 'saint-john-baptist'],
  [612045244, 'alexander-nevsky'],
  [290677052, 'holy-archangels'],
  [280346237, 'greek-saint-stephen'],
  [1550641736, 'greek-saint-stephen'], // mapped attached bell tower, represented inside the detailed church
  [280347366, 'mary-magdalene'], // OSM name: Church of Mary Magdalene
  [290821793, 'omar'], // OSM name: Mosque of Omar
  [1393158496, 'ecce-homo'], // OSM overhead arch replaced by open span rather than solid shell.
  [290733222, 'mary-of-the-germans'], // Ruins represented on the surveyed polygon, not five intact floors.
  [265410575, 'saint-james'], // Explicitly named Saint James Cathedral; replaced by the registered model.
]);

// The historical synagogue model represents this parcel before its destruction.
// Preserve mapped present-day reconstruction, but don't render the modern
// polygon a second time in the earlier illustrative city fabric.
export const modernOnlyFootprints = new Map([
  [195100862, 'tiferet'],
]);

// The named museum polygon is the actual host convent, not a duplicate
// museum shell. Keep it even when nearby chapel clearings touch its centre.
export const retainedHostFootprints = new Set([744674896]);
