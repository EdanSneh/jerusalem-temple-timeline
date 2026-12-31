import * as THREE from 'three';

export function createPerformancePanel(scene, camera, renderer) {
  const notes = document.querySelector('#notes');
  const panel = document.querySelector('#performance-panel');
  const toggle = document.querySelector('#performance-toggle');
  const numbers = new Intl.NumberFormat();
  const fps = document.querySelector('#stat-fps');
  const visible = document.querySelector('#stat-visible');
  const peak = document.querySelector('#stat-peak');
  const total = document.querySelector('#stat-total');
  const calls = document.querySelector('#stat-calls');
  const triangles = document.querySelector('#stat-triangles');
  const frustum = new THREE.Frustum();
  const projection = new THREE.Matrix4();
  const instanceMatrix = new THREE.Matrix4();
  const bounds = new THREE.Sphere();
  const frameTimes = [];
  const idleAfter = 300;
  let peakCount = 0;
  let recount = true;
  let refreshTimer;
  let frameSample;

  function countMeshes() {
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let inView = 0;
    let inScene = 0;
    scene.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      const geometry = mesh.geometry;
      if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
      const localBounds = geometry.boundingSphere;

      if (mesh.isInstancedMesh) {
        for (let index = 0; index < mesh.count; index++) {
          mesh.getMatrixAt(index, instanceMatrix);
          bounds.copy(localBounds).applyMatrix4(instanceMatrix.premultiply(mesh.matrixWorld));
          // The transition hides unused instances with zero-scale matrices.
          if (bounds.radius <= 0) continue;
          inScene++;
          if (frustum.intersectsSphere(bounds)) inView++;
        }
      } else {
        inScene++;
        if (frustum.intersectsSphere(bounds.copy(localBounds).applyMatrix4(mesh.matrixWorld))) inView++;
      }
    });
    peakCount = Math.max(peakCount, inView);
    visible.textContent = numbers.format(inView);
    peak.textContent = numbers.format(peakCount);
    total.textContent = numbers.format(inScene);
  }

  function refresh() {
    const now = performance.now();
    while (frameTimes.length && frameTimes[0] < now - 1000) frameTimes.shift();
    const latest = frameTimes.at(-1);
    fps.textContent = frameTimes.length >= 2 && now - latest < idleAfter
      ? numbers.format(Math.round((frameTimes.length - 1) * 1000 / (latest - frameTimes[0])))
      : 'Idle';

    if (recount) {
      countMeshes();
      const render = renderer.info.render;
      calls.textContent = numbers.format(render.calls);
      triangles.textContent = numbers.format(render.triangles);
      recount = false;
    }
  }

  function show(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    frameTimes.length = 0;
    if (open) {
      recount = true;
      refresh();
      refreshTimer = window.setInterval(refresh, 250);
    } else {
      window.clearInterval(refreshTimer);
      if (frameSample !== undefined) cancelAnimationFrame(frameSample);
      frameSample = undefined;
    }
  }

  toggle.disabled = false;
  toggle.onclick = () => show(panel.hidden);
  document.addEventListener('keydown', event => {
    if (notes.open || event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    // Toggle statistics without stopping Tab from moving keyboard focus.
    if (event.key === 'Tab' && !event.shiftKey) show(panel.hidden);
    if (event.key === 'Escape' && !panel.hidden) show(false);
  });

  return () => {
    if (panel.hidden) return;
    recount = true;
    if (frameSample !== undefined) return;
    frameSample = requestAnimationFrame(time => {
      frameSample = undefined;
      if (time - (frameTimes.at(-1) ?? -Infinity) >= idleAfter) frameTimes.length = 0;
      // Count at most one rendered update per browser frame.
      frameTimes.push(time);
    });
  };
}
