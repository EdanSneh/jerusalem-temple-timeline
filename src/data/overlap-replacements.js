// Named map polygons that duplicate a separately modelled landmark.
export const duplicateFootprints = new Map([
  [280347366, 'mary-magdalene'], // OSM name: Church of Mary Magdalene
  [290821793, 'omar'], // OSM name: Mosque of Omar
]);

// The historical synagogue model represents this parcel before its destruction.
// Preserve mapped present-day reconstruction, but don't render the modern
// polygon a second time in the earlier illustrative city fabric.
export const modernOnlyFootprints = new Map([
  [195100862, 'tiferet'],
]);
