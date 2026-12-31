import { Vector3 } from 'three';

// Translate both ends of the orbit rig horizontally, even when looking down.
export function moveCamera(controls, keys, seconds) {
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
  const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
  if (!forward && !right) return;
  const yaw = controls.getAzimuthalAngle();
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const speed = Math.min(300, controls.getDistance() * 0.55);
  const delta = new Vector3(right * cos - forward * sin, 0, -right * sin - forward * cos);
  delta.setLength(speed * seconds);
  controls.object.position.add(delta);
  controls.target.add(delta);
  controls.update();
}

export function bindMovement(controls) {
  const held = new Set();
  let frame, last;
  function tick(now) {
    moveCamera(controls, held, Math.max(0, Math.min(0.1, (now - last) / 1000)));
    last = now;
    frame = requestAnimationFrame(tick);
  }
  function stop() {
    held.clear();
    cancelAnimationFrame(frame);
  }
  function blocked(target) {
    return target.isContentEditable || target.closest('dialog, select, textarea, input:not([type=range])');
  }
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return stop();
    if (event.defaultPrevented || event.isComposing || blocked(event.target)) return;
    if (!['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) return;
    event.preventDefault();
    if (event.repeat || held.has(event.code)) return;
    held.add(event.code);
    if (held.size === 1) {
      // A quick tap can finish before the next animation frame.
      moveCamera(controls, held, 1 / 60);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  });
  document.addEventListener('keyup', event => {
    if (held.delete(event.code) && !held.size) stop();
  });
  document.addEventListener('focusin', event => {
    if (blocked(event.target)) stop();
  });
  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', stop);
}
