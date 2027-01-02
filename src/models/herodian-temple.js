import { loadScenes } from './landmark.js';

export async function createTemple(loader) {
  let group, enclosures;
  await loadScenes('second-temple', loader, get => {
    const scene = get('herodian');
    group = scene.getObjectByName('court');
    enclosures = scene.getObjectByName('enclosures');
  })();
  const hallPivot = group.getObjectByName('sanctuary');
  const sanctuaryBase = hallPivot.position.y;
  const wallSections = enclosures.children.map(pivot => ({ pivot, ...pivot.userData.motion }));

  function reset() {
    hallPivot.position.y = sanctuaryBase;
    hallPivot.rotation.set(0, 0, 0);
    hallPivot.visible = true;
    for (const { pivot } of wallSections) {
      pivot.position.y = 0;
      pivot.rotation.set(0, 0, 0);
      pivot.visible = true;
    }
  }

  return { group, enclosures, wallSections, hallPivot, sanctuaryBase, reset };
}
