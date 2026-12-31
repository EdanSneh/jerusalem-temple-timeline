import { ease } from '../core/motion.js';

const duration = 2.15;

export const templeTransition = {
  duration,
  animate(t, { from, temple, destruction, effects, showOnly }) {
    const { hallPivot, sanctuaryBase } = temple;
    showOnly(t < 0.65 ? from : 'temple');
    destruction.romans.group.visible = from === 'destruction' && t < 0.65;
    effects.group.visible = t > 0.22;
    effects.flyingMesh.visible = false;
    hallPivot.visible = true;
    hallPivot.position.y = sanctuaryBase - (1 - ease(0.51, 1.5, t)) * 26;
    effects.rollDust(t - 0.22, 0.73 * (1 - ease(0.75, duration, t)));
  },
};
