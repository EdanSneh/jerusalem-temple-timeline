// Historical phases and distance variants share one multi-scene asset.
export function modelPath(id, model) {
  const grouped = Object.keys(model.scenes).length > 1 || model.losses || model.mapScenes || model.distant;
  return grouped ? id + '/model.glb' : id + '.glb';
}
