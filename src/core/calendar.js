import { placements } from '../data/landmark-years.js';

export const startYear = -1800;
export const endYear = 2026;
// A contiguous range of ordinals leaves no slider position for year zero.
export const ordinal = (year) => (year < 0 ? year + 1 : year);
export const yearAt = (value) => (value <= 0 ? value - 1 : value);
export const formatYear = (year) => Math.abs(year) + (year < 0 ? ' BCE' : ' CE');
export const chapters = {
  burials: -800,
  temple: -18,
  destruction: 70,
  dome: 691,
  cemetery: 1301,
  russian: 1886,
  magdalene: 1888,
  augusta: 1910,
  cornerstones: 1918,
  nations: 1924,
  university: 1925,
  plaza: 1967,
  streets: 2011,
  modern: 2026,
};
export const stageAt = (year) =>
  Object.keys(chapters)
    .reverse()
    .find((key) => chapters[key] <= year) ?? 'burials';

export function calendar(models) {
  return placements.map((site) => {
    // For uncertain losses keep the earlier view until the end of the interval.
    // Explicit steps override simultaneous events, including delayed rebuilds.
    const losses = (models[site.id].losses ?? []).map((loss) => ({
      year: loss.destructionYear ?? loss.destructionYearRange[1],
      name: loss.after,
    }));
    const steps = [...losses, ...site.steps].sort((a, b) => a.year - b.year);
    return { ...site, steps, at: (year) => steps.findLast((step) => step.year <= year)?.name ?? null };
  });
}

// Range input fires repeatedly while dragging. Commit only on native change,
// including one keyboard step, so intermediate years never enqueue a city build.
export function bindYearSlider(slider, preview, commit) {
  slider.min = ordinal(startYear);
  slider.max = ordinal(endYear);
  slider.oninput = () => preview(yearAt(slider.valueAsNumber));
  slider.onchange = () => commit(yearAt(slider.valueAsNumber));
  slider.disabled = false;
}
