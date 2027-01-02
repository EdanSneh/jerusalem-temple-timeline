import { Group } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetURL } from '../core/asset-url.js';
import { applyMetricSurface } from '../textures/metric-surface.js';
import * as textures from '../textures/stone-textures.js';

const finishes = {
  masonry: textures.masonryTexture, ashlar: textures.ashlarTexture, paving: textures.pavingTexture,
  ground: () => textures.pavingTexture({ ground: true }), asphalt: textures.asphaltTexture,
  medieval: () => textures.shrineTileTexture(false), ottoman: () => textures.shrineTileTexture(true),
  marble: textures.shrineMarbleTexture, metal: textures.domeMetalTexture, worn: textures.wornLimestoneTexture,
};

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
    const finish = material.userData.finish;
    if (finish && !material.map) {
      material.map = finishes[finish.name]();
      material.map.repeat.fromArray(finish.repeat);
      material.map.rotation = finish.rotation;
      if (material.userData.paving) material.onBeforeCompile = textures.pavingMaterial({}).onBeforeCompile;
    }
    if (material.userData.masonry && !material.map) {
      material.map = textures.masonryTexture();
      material.map.repeat.set(...material.userData.masonry);
    }
    applyMetricSurface(material);
  });
}

const catalog = new URL('./catalog/', import.meta.url);

// One viewer can request different scenes from the same file during startup.
const sharedLoader = new GLTFLoader();
const files = new Map();

function loadFile(url, loader) {
  if (loader !== sharedLoader) return loader.loadAsync(url);
  if (!files.has(url)) {
    const pending = loader.loadAsync(url).catch(error => {
      files.delete(url);
      throw error;
    });
    files.set(url, pending);
  }
  return files.get(url);
}

export function loadScenes(id, loader = sharedLoader, assemble, path = id + '/model.glb') {
  let loading;
  return function prepare() {
    if (loading) return loading;
    loading = loadFile(assetURL(path, catalog), loader)
      .then(({ scenes }) => {
        function get(name) {
          const model = scenes.find(scene => scene.name === name);
          if (!model) throw new Error('Missing ' + id + ' scene: ' + name);
          restoreSurfaces(model);
          model.traverse(mesh => {
            if (!mesh.isMesh) return;
            mesh.castShadow = mesh.userData.castShadow ?? true;
            mesh.receiveShadow = mesh.userData.receiveShadow ?? true;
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
