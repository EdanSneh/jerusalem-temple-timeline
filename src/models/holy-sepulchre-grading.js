import * as THREE from 'three';
import { parvisFloor } from '../data/holy-sepulchre-parvis.js';

// Smooth the schematic terrain beneath the documented stepped courtyard.
// The steps and their exact threshold are supplied by the precinct itself.
export function parvisGrade(x, y, z) {
  const d = Math.max(Math.abs(x + 575) - 20, Math.abs(z + 48) - 22);
  const mix = 1 - THREE.MathUtils.smoothstep(d, 0, 31);
  const level = parvisFloor - 0.25 + 0.68 * THREE.MathUtils.smoothstep(z, -39, -32);
  return THREE.MathUtils.lerp(y, Math.min(y, level), mix);
}

