import { Vector3 } from 'three';
import {createCisternEcho} from './cistern-echo.js';

const doubleTapMs = 320;
const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight']);

// WASD follows the camera heading. Vertical travel stays aligned with world up.
export function moveCamera(controls, keys, seconds) {
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
  const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
  const up = Number(keys.has('Space')) - Number(keys.has('ShiftLeft') || keys.has('ShiftRight'));
  if (!forward && !right && !up) return;
  const yaw = controls.getAzimuthalAngle();
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const speed = Math.min(360, controls.getDistance() * 0.66);
  const delta = new Vector3(right * cos - forward * sin, up, -right * sin - forward * cos);
  delta.setLength(speed * seconds);
  controls.object.position.add(delta);
  controls.target.add(delta);
  controls.update();
}

// Keep the focus point on the new sightline so zoom and WASD follow the turn.
export function turnInPlace(controls, dx, dy, distance = controls.getDistance()) {
  const camera = controls.object;
  const direction = camera.getWorldDirection(new Vector3());
  const yaw = Math.atan2(-direction.x, -direction.z) + dx;
  const pitch = Math.max(-1.52, Math.min(1.52, Math.asin(direction.y) + dy));
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  controls.target.copy(camera.position).addScaledVector(camera.getWorldDirection(direction), distance);
  controls.update();
  return yaw;
}

export function bindMovement(controls, scene, draw) {
  const held = new Set();
  const echo=createCisternEcho({active:()=>{let n=scene.getObjectByName('St Helena Coptic church and cistern');if(!n)return false;for(;n;n=n.parent)if(!n.visible)return false;return true;}});
  const camera = controls.object,
    canvas = controls.domElement;
  const button = document.querySelector('#movement-mode');
  const hint = document.querySelector('.mouse-hint');
  const flyHint = hint.textContent,
    near = camera.near;
  let walker, frame, last, pendingSpace, spaceDown, drag, yaw, distance;
  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    const dt = Math.max(0.001, Math.min(0.1, (now - last) / 1000));
    last = now;
    if (walker) {
      camera.position.copy(walker.step(held, yaw, dt));
      echo.update(camera.position,walker.grounded);
      draw();
    } else moveCamera(controls, held, dt);
    if (held.size || (walker && !walker.grounded)) frame = requestAnimationFrame(tick);
  }
  function stop() {
    echo.stop();
    held.clear();
    clearTimeout(pendingSpace);
    pendingSpace = null;
    spaceDown = false;
    drag = null;
    if (!walker || walker.grounded) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  function look(dx, dy) {
    yaw = turnInPlace(controls, dx, dy, walker ? distance : controls.getDistance());
    if (walker) draw();
  }
  function fly() {
    if (!walker) return;
    walker.free();
    walker = null;
    stop();
    camera.near = near;
    camera.updateProjectionMatrix();
    controls.target.copy(camera.position).addScaledVector(camera.getWorldDirection(new Vector3()), distance);
    controls.enabled = true;
    controls.update();
    button.textContent = 'Fly';
    button.setAttribute('aria-pressed', 'false');
    hint.textContent = flyHint;
    draw();
  }
  async function toggle() {
    if (button.disabled) return;
    canvas.focus({ preventScroll: true });
    if (walker) return fly();
    stop();
    button.disabled = true;
    button.textContent = 'Loading…';
    try {
      const { createWalker } = await import('./walker.js');
      distance = controls.getDistance();
      yaw = controls.getAzimuthalAngle();
      walker = createWalker(scene);
      camera.position.copy(walker.place(camera.position));
      controls.enabled = false;
      camera.near = 0.08;
      camera.updateProjectionMatrix();
      button.textContent = 'Human';
      button.setAttribute('aria-pressed', 'true');
      hint.textContent = 'Double Space to fly · WASD walk · Space jump · Shift sprint · Drag to look · E inspect at cursor or center';
      // Hold the entry pose, even in midair, until movement starts.
      draw();
    } catch (error) {
      console.error(error);
      fly();
      button.textContent = 'Fly';
      hint.textContent = 'Walking unavailable. Double Space to retry.';
    } finally {
      button.disabled = false;
    }
  }
  button.addEventListener('click', toggle);
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) {
      // Let a two-finger pinch zoom without also turning the camera.
      drag = null;
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    drag = e;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag?.pointerId !== e.pointerId) return;
    look((drag.clientX - e.clientX) * 0.004, (drag.clientY - e.clientY) * 0.004);
    drag = e;
  });
  canvas.addEventListener('lostpointercapture', () => (drag = null));
  function blocked(target) {
    return target.isContentEditable || target.closest('dialog, select, textarea, input:not([type=range])');
  }
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return stop();
    if (event.defaultPrevented || event.isComposing || blocked(event.target) || button.disabled) return;
    if (!movementKeys.has(event.code)) return;
    if(walker)echo.unlock();
    if ((event.code === 'Space' || event.key === 'Shift') && event.target.closest('button, a')) return;
    event.preventDefault();
    if (event.repeat || held.has(event.code)) return;
    if (event.code === 'Space') {
      if (pendingSpace) return void toggle();
      if (walker) {
        // Start the jump now. A second press can switch to flight mid-jump.
        pendingSpace = setTimeout(() => { pendingSpace = null; }, doubleTapMs);
        walker.jump();
        wake();
        return;
      }
      // In flight, wait so double Space can start walking without rising.
      spaceDown = true;
      pendingSpace = setTimeout(() => {
        pendingSpace = null;
        if (spaceDown) held.add('Space');
        else moveCamera(controls, new Set(['Space']), 1 / 60);
        wake();
      }, doubleTapMs);
      return;
    }
    held.add(event.code);
    if (!frame) {
      if (!walker) moveCamera(controls, held, 1 / 60);
      else camera.position.copy(walker.step(held, yaw, 1 / 60));
      wake();
    }
  });
  document.addEventListener('keyup', (event) => {
    if (event.code === 'Space') spaceDown = false;
    held.delete(event.code);
  });
  document.addEventListener('focusin', (event) => {
    if (blocked(event.target)) stop();
  });
  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', stop);
  return {
    get human() {
      return Boolean(walker);
    },
    fly,
    walk:()=>walker?Promise.resolve():toggle(),
    stop,
    look,
    refresh() {
      if (!walker) return;
      walker.rebuild();
      wake();
    },
    follow() {
      if (!walker) return;
      camera.position.copy(walker.step(held, yaw, 0));
      wake();
    },
  };
}
