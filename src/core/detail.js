import { Vector3 } from 'three';

export function createDetailLevels() {
  const sites = [];

  function add(parent, center, variants) {
    const levels = variants.map(([distance, model]) => typeof model === 'function'
      ? { distance, build: model }
      : { distance, object: model });
    const index = levels.length - 1;
    levels.forEach(({ object }, i) => {
      if (!object) return;
      object.visible = i === index;
      parent.add(object);
    });
    sites.push({ parent, center: new Vector3(...center), levels, index });
  }

  function isVisible(object) {
    for (let parent = object; parent; parent = parent.parent) {
      if (!parent.visible) return false;
    }
    return true;
  }

  function update(camera) {
    let changed = false;
    let pending = false;
    const deadline = performance.now() + 4;
    for (const site of sites) {
      const { parent, center, levels, index } = site;
      if (!isVisible(parent)) continue;
      const distance = camera.position.distanceTo(center);
      // Require a small extra movement before reversing a level change.
      const next = levels.findIndex(({ distance: limit }, i) => distance < limit * (i >= index ? 1.08 : 0.92));
      if (next === index) continue;
      const target = levels[next];
      if (!target.object) {
        if (performance.now() >= deadline) {
          pending = true;
          continue;
        }
        target.object = target.build();
        delete target.build;
        parent.add(target.object);
      }
      levels[index].object.visible = false;
      target.object.visible = true;
      site.index = next;
      changed = true;
    }
    return { changed, pending };
  }

  return { add, update };
}
