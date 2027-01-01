import { ease } from '../core/motion.js';

export function createLandmarkTransition(targets) {
  // Carry roof-mounted structures with their moving support on long jumps.
  const byGroup = new Map(targets.map((target, index) => [target.group, { ...target, index }]));
  const buildings = targets.map(({ group, support, removeFrom }) => {
    const { depth, index } = byGroup.get(support) ?? byGroup.get(group);
    return {
      group,
      motion: { y: 0 },
      depth,
      removeFrom,
      rest: group.position.clone(),
      delay: (index % 8) * 0.044,
    };
  });
  return {
    duration: 1.82 + Math.max(...buildings.map((building) => building.delay)),
    animate(time) {
      for (const { group, depth, rest, delay, removeFrom, motion } of buildings) {
        if (removeFrom && group.parent !== removeFrom) removeFrom.add(group);
        const age = (removeFrom ? 1.82 - time : time) - delay;
        const rise = 0.22 * ease(0.07, 0.48, age) + 0.78 * ease(0.31, 1.53, age);
        const shaking = ease(0.04, 0.26, age) * (1 - ease(1.08, 1.74, age));
        const jitter = Math.min(0.33, depth * 0.034) * shaking;
        motion.y = -depth * (1 - rise);
        group.userData.rise = motion;
        group.position.set(
          rest.x + Math.sin(age * 49) * jitter,
          rest.y + motion.y - Math.abs(Math.sin(age * 37)) * jitter * 0.56,
          rest.z + Math.sin(age * 42) * jitter * 0.54,
        );
      }
    },
    reset() {
      for (const { group, rest, removeFrom, motion } of buildings) {
        if (!removeFrom) motion.y = 0;
        delete group.userData.rise;
        group.position.copy(rest);
        removeFrom?.remove(group);
      }
    },
  };
}
