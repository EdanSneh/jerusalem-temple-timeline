import { Group, Matrix4, Vector3 } from 'three';

// Fit the interpretive Herodian precinct to the shared retaining-wall footprint.
// Temple buildings, ruins, figures and effects use this same local coordinate frame.
const layout = new Matrix4().set(
  0.95, 0, 0.14, -12,
  0, 1, 0, 0,
  -0.15, 0, 0.94, -34,
  0, 0, 0, 1,
);

export function createHerodianFrame() {
  const frame = new Group();
  frame.name = 'Herodian precinct';
  frame.matrix.copy(layout);
  frame.matrixAutoUpdate = false;
  return frame;
}

export function alignHerodianPoint([x, y, z]) {
  return new Vector3(x, y, z).applyMatrix4(layout).toArray();
}
