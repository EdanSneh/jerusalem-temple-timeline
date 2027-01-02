import { Group } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetURL } from '../core/asset-url.js';

import { masonryTexture } from '../textures/stone-textures.js';

export function restoreSurfaces(model) {
  model.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.renderOrder = mesh.userData.renderOrder ?? 0;
    const matrix = mesh.geometry.getAttribute('_MATRIX');
    if (matrix) {
      mesh.instanceMatrix.array.set(matrix.array);
      mesh.geometry.deleteAttribute('_MATRIX');
    }
    const { material } = mesh;
    if (material.userData.masonry && !material.map) {
      material.map = masonryTexture();
      material.map.repeat.set(...material.userData.masonry);
    }
  });
}

const catalog = new URL('./catalog/', import.meta.url);

export function loadScenes(id, loader = new GLTFLoader(), assemble, path = id + '/model.glb') {
  let loading;
  return function prepare() {
    if (loading) return loading;
    loading = loader.loadAsync(assetURL(path, catalog))
      .then(({ scenes }) => {
        function get(name) {
          const model = scenes.find(scene => scene.name === name);
          if (!model) throw new Error('Missing ' + id + ' scene: ' + name);
          restoreSurfaces(model);
          model.traverse(mesh => {
            if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
          });
          return model;
        }
        assemble(get);
      })
      .catch(error => {
        loading = undefined;
        throw error;
      });
    return loading;
  };
}

export function createLandmark(id, title, position, detail, distance, height, loader, rotation = 0) {
  const group = new Group();
  group.name = title;
  const prepare = loadScenes(id, loader, get => {
    const variants = ['representative', 'distant'].map(name => {
      const model = get(name);
      model.position.set(...position);
      model.rotation.y = rotation;
      return model;
    });
    const [x, y, z] = position;
    detail.add(group, [x, y + height, z], [[distance, variants[0]], [Infinity, variants[1]]]);
  });
  return { group, prepare };
}
