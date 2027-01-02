import { bench } from './ground.js';

export const hurvaView = {
  title: 'Hurva Synagogue',
  position: [-383, 26, 279],
  focus: [-425, 35, 265],
  fov: 49,
};

export function placeHurva(hall) {
  hall.name = 'Rebuilt Hurva · 2010';
  hall.position.set(-424.7, bench(-431, 265, 36, 24).top, 265);
  hall.rotation.y = -0.035;
  return hall;
}
