import { ease } from '../core/motion.js';

export const destructionTransition = {
  duration: 6.55,
  animate(t, { temple, destruction, effects, showOnly }) {
    const { romans, courtFloor } = destruction;
    const { hallPivot, sanctuaryBase, wallSections } = temple;
    const collapse = ease(1.58, 2.64, t);
    showOnly(t < 2.92 ? 'temple' : 'destruction');
    romans.group.visible = true;
    romans.update(ease(0.03, 1.1, t), t, true);
    hallPivot.rotation.set(-0.15 * collapse, 0.1 * collapse, -0.67 * collapse);
    hallPivot.position.y = sanctuaryBase - collapse * 42;
    hallPivot.visible = t < 2.75;

    // Keep the perimeter above the ruins until each section has toppled below grade.
    temple.enclosures.visible = true;
    for (const { pivot, start, drop, tiltX, tiltZ } of wallSections) {
      const age = t - start;
      const fall = Math.min(1, Math.max(0, (age - 0.23) / 1.72));
      const tremor = Math.sin(age * 35) * ease(-0.23, 0.05, age) * (1 - ease(0.21, 0.83, age));
      const tilt = ease(0.18, 1.68, age);
      pivot.position.y = tremor * 0.32 - drop * fall ** 2;
      pivot.rotation.set(tiltX * tilt + tremor * 0.021, 0, tiltZ * tilt + tremor * 0.018);
      pivot.visible = fall < 1;
    }
    effects.group.visible = t > 1.57;
    effects.flyingMesh.visible = true;
    effects.scatterStones(t - 0.29, courtFloor);
    effects.rollDust(t - 1.72, (1 - ease(4.05, 6.55, t)) * 1.35);
  },
};
