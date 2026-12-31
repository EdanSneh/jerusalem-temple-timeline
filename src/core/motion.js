import * as THREE from 'three';

export function ease(start, end, time) {
  return THREE.MathUtils.smoothstep(time, start, end);
}
