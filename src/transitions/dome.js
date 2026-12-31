import { ease } from '../core/motion.js';

const mosqueStart = 8.04;
const shrinePhase = {
  date: '691–692 CE',
  title: 'The Dome of the Rock',
  summary: 'Builders complete the shrine under Abd al-Malik',
};
const mosquePhase = {
  date: 'c. 709–715 CE',
  title: 'Building Al-Aqsa Mosque',
  summary: 'A major phase of construction under al-Walid I',
};

export const domeTransition = {
  duration: 15.1,
  phaseAt: t => t < mosqueStart ? shrinePhase : mosquePhase,
  animate(t, { from, destruction, dome, effects, showOnly }) {
    const { buildLayers, scaffold, builders, scaffoldCrew, mosqueCrew, shrineX, shrineZ } = dome;
    showOnly(t < 0.58 && from !== 'dome' ? from : 'dome');
    if (t >= 0.58) destruction.romans.group.visible = false;
    for (const layer of buildLayers) layer.reveal(ease(layer.start, layer.finish, t));
    const buildingShrine = t < mosqueStart;
    scaffold.reveal(buildingShrine ? ease(scaffold.start, scaffold.finish, t) : 0);
    builders.group.visible = scaffoldCrew.group.visible = t > 0.6 && buildingShrine;
    mosqueCrew.group.visible = !buildingShrine;
    if (buildingShrine) {
      builders.update(ease(0.57, 7.44, t), t, true);
      scaffoldCrew.update(ease(scaffold.finish, 7.6, t), t, true);
    } else {
      mosqueCrew.update(ease(mosqueStart, 14.82, t), t, true);
    }
    effects.group.visible = t > 0.56 && t < 3.85;
    effects.flyingMesh.visible = false;
    if (effects.group.visible) {
      effects.rollDust(t - 0.58, 0.57 * (1 - ease(2.0, 3.85, t)), shrineX, shrineZ);
    }
  },
};

// Play the two campaigns independently so a 691 view never builds the later hall.
export const shrineTransition = {
  ...domeTransition, duration: mosqueStart, phaseAt: () => shrinePhase,
};
export const mosqueTransition = {
  duration: domeTransition.duration - mosqueStart,
  phaseAt: () => mosquePhase,
  animate(time, context) { domeTransition.animate(time + mosqueStart, context); },
};
