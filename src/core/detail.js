import { Vector3, Frustum, Sphere, Matrix4 } from 'three';

export function createDetailLevels() {
  const sites = [];

  function add(parent, center, variants, options) {
    const levels = variants.map(([distance, model]) => typeof model === 'function'
      ? { distance, build: model }
      : { distance, object: model });
    const index = levels.length - 1;
    levels.forEach(({ object }, i) => {
      if (!object) return;
      object.visible = i === index;
      parent.add(object);
    });
    sites.push({ parent, center: new Vector3(...center), levels, index, options });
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
    const frustum=new Frustum();let didFrustum=false;
    let occlusionChecks=0;
    for (const site of sites) {
      const { parent, center, levels, index, options } = site;
      if (!isVisible(parent)) continue;
      const distance = camera.position.distanceTo(center);
      // Require a small extra movement before reversing a level change.
      let next = levels.findIndex(({ distance: limit }, i) => distance < limit * (i >= index ? 1.08 : 0.92));
      if(options?.visibilityAware&&distance>65&&next===0){
        if(!didFrustum){camera.updateMatrixWorld();frustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));didFrustum=true;}
        if(!frustum.intersectsSphere(new Sphere(center,options.radius+(index===0?25:12))))next=levels.length-1;
        else if(options.occluded&&distance>75){
          const key=camera.position.toArray().map(n=>Math.floor(n/6)).join(',');
          if(site.occlusionKey!==key&&occlusionChecks<1){site.occlusionKey=key;site.occluded=options.occluded(camera.position,options.bounds,options.ignore);occlusionChecks++;}
          if(site.occlusionKey===key&&site.occluded)next=levels.length-1;
        }
      }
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
