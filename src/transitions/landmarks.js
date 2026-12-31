import { ease } from '../core/motion.js';

export function createLandmarkTransition(targets) {
  const buildings = targets.map(({ group, depth, removeFrom }, index) => ({
    group, depth, removeFrom, rest: group.position.clone(), delay: index % 8 * 0.044,
  }));
  return {
    duration: 1.82 + Math.max(...buildings.map(building => building.delay)),
    animate(time) {
      for (const { group, depth, rest, delay, removeFrom } of buildings) {
        if (removeFrom && group.parent !== removeFrom) removeFrom.add(group);
        const age = (removeFrom ? 1.82 - time : time) - delay;
        const rise = 0.22 * ease(0.07, 0.48, age) + 0.78 * ease(0.31, 1.53, age);
        const shaking = ease(0.04, 0.26, age) * (1 - ease(1.08, 1.74, age));
        const jitter = Math.min(0.33, depth * 0.034) * shaking;
        group.position.set(
          rest.x + Math.sin(age * 49) * jitter,
          rest.y - depth * (1 - rise) + Math.sin(age * 37) * jitter * 0.56,
          rest.z + Math.sin(age * 42) * jitter * 0.54,
        );
      }
    },
    reset() {
      for (const { group, rest, removeFrom } of buildings) {
        group.position.copy(rest);
        removeFrom?.remove(group);
      }
    },
  };
}
