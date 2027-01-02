// Local body coordinates are shared by the neutral GLB poses and the animated crews.
export function poseActor(limb, {
  roman, cargo, climbing = false, stride = 0, handlingLift = 0, poised = 0, thrust = 0,
}) {
  limb('torso', 0, 1.24, 0, 0.83, 0.59, 0.62);
  limb('skirt', 0, 0.86, 0, 0.58, roman ? 0.35 : 0.52, 0.52);
  limb('head', 0, 1.73, 0, 0.98, 0.99, 0.95);
  limb('hat', 0, 1.84, -0.032, 1.19, roman ? 0.67 : 0.53, 1.1);
  limb('leftLeg', -0.135, 0.4, stride * 0.29, 0.19, 0.74, 0.18, stride);
  limb('rightLeg', 0.135, 0.4, -stride * 0.29, 0.19, 0.74, 0.18, -stride);
  if (climbing) {
    limb('leftArm', -0.27, 1.46 + stride * 0.18, 0.31, 0.15, 0.57, 0.18, -1.27);
    limb('rightArm', 0.27, 1.46 - stride * 0.18, 0.31, 0.15, 0.57, 0.18, -1.27);
  } else {
    limb('leftArm', -0.31, 1.17, roman || cargo ? 0.16 : -stride * 0.18, 0.15, 0.57, 0.18,
      roman || cargo ? -0.68 : -stride);
    limb('rightArm', 0.31, 1.17 + handlingLift + poised * 0.16,
      roman ? 0.13 + thrust * 0.43 : cargo ? 0.17 : stride * 0.18, 0.15, 0.57, 0.18,
      roman ? -0.73 - poised * 0.79 : cargo ? -0.7 : stride);
  }
  if (roman) {
    limb('cargo', -0.24, 1.02, 0.32, 0.5, 0.78, 0.14);
    limb('strap', -0.24, 1.02, 0.41, 0.13, 0.13, 0.065);
    const spearPitch = 0.18 + poised * 1.39;
    const gripY = 1.09 + poised * 0.28;
    const gripZ = 0.32 + thrust * 0.62;
    const spearRise = Math.cos(spearPitch);
    const spearReach = Math.sin(spearPitch);
    limb('spear', 0.34, gripY + spearRise * 0.19, gripZ + spearReach * 0.19,
      0.085, 1.65, 0.085, spearPitch);
    limb('spearPoint', 0.34, gripY + spearRise * 1.12, gripZ + spearReach * 1.12,
      0.19, 0.33, 0.19, spearPitch);
  } else if (cargo) {
    const beam = cargo === 'timber';
    limb('cargo', 0.04, 1.08 + handlingLift, 0.39, beam ? 1.24 : 0.55, beam ? 0.14 : 0.28, beam ? 0.14 : 0.39);
    limb('strap', 0, 1.08 + handlingLift, 0.49, beam ? 1.14 : 0.23, 0.055, 0.065);
  } else {
    limb('cargo', 0, 0, 0, 0, 0, 0);
    limb('strap', 0, 0, 0, 0, 0, 0);
  }
}
