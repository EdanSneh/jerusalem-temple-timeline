import { loadScenes } from './landmark.js';

export async function createFoundationSection(loader) {
  let section;
  await loadScenes('temple-mount', loader, get => { section = get('foundations'); })();
  return section;
}
