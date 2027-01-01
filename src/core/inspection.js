import { descriptions } from '../data/site-descriptions.js';
import * as THREE from 'three';
import { formatYear } from './calendar.js';

function landmark(mesh) {
  for (let node = mesh; node; node = node.parent) {
    if (node.userData.landmark) return node;
  }
}

// Batched city geometry is non-indexed. Keep individual houses selectable
// without splitting the normal city render into thousands of draw calls.
export function pick(scene, camera, point) {
  const ray = new THREE.Raycaster();
  ray.setFromCamera(point, camera);
  const meshes = [];
  scene.traverseVisible((node) => {
    if (node.isMesh) meshes.push(node);
  });
  const hit = ray.intersectObjects(meshes, false)[0];
  if (!hit) return;
  const block = hit.object.geometry.userData.buildings;
  return block ? block.find((b) => hit.faceIndex * 3 < b.end) : landmark(hit.object);
}

export function references(model, phase) {
  const records = model.scenes[phase] ?? model.scenes.representative ?? [];
  return [
    ...new Set([
      ...records,
      ...Object.values(model.scenes).flat(),
      ...(model.losses ?? []).map((l) => l.fact),
    ]),
  ];
}

const centuries = new Map();
async function record(ref) {
  const [century, index] = ref.split(':');
  if (!centuries.has(century)) {
    const url = new URL('../../research/historical-facts/' + century + '.json', import.meta.url);
    centuries.set(
      century,
      fetch(url)
        .then((r) => {
          if (!r.ok) throw Error('Missing century');
          return r.json();
        })
        .catch((error) => {
          centuries.delete(century);
          throw error;
        }),
    );
  }
  return (await centuries.get(century))[index - 1];
}

export function bindInspection({ scene, camera, renderer, map, year, draw, human }) {
  const canvas = renderer.domElement;
  const panel = document.querySelector('#building-info');
  const title = panel.querySelector('h2'),
    body = panel.querySelector('div');
  const sites = new Map(map.sites.map((site) => [site.id, site]));
  const glow = createGlow(renderer, scene, camera);
  let selected,
    pointer,
    request = 0;
  function clear() {
    request++;
    selected = undefined;
    panel.hidden = true;
  }
  function close() {
    clear();
    canvas.focus({ preventScroll: true });
    draw();
  }
  panel.querySelector('button').onclick = close;
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer = {
      x: ((e.clientX - rect.left) * 2) / rect.width - 1,
      y: 1 - ((e.clientY - rect.top) * 2) / rect.height,
    };
  });
  canvas.addEventListener('pointerleave', () => (pointer = null));
  async function inspect() {
    const target = pick(scene, camera, !human() && pointer ? pointer : { x: 0, y: 0 });
    if (selected && target === selected) return close();
    const ticket = ++request;
    selected = target;
    panel.hidden = false;
    body.scrollTop = 0;
    draw();
    if (!target) {
      title.textContent = 'No building selected';
      body.textContent = human()
        ? 'Center a building in view and press E.'
        : 'Point at a building and press E.';
      return;
    }
    if (target.height !== undefined && !target.isObject3D) {
      title.textContent = 'Mapped building · ' + target.height + ' m';
      body.textContent =
        'This building is modeled from an OpenStreetMap footprint. Its height is an estimate. The project has no recorded name or construction date for it.';
      return;
    }
    const id = target.userData.landmark;
    const site = sites.get(id);
    const { name, description } = descriptions[id];
    title.textContent = name;
    const intro = document.createElement('p');
    intro.textContent = description;
    const notes = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Historical facts';
    const records = document.createElement('section');
    records.textContent = 'Loading historical notes…';
    notes.append(summary, records);
    body.replaceChildren(intro, notes);
    const date = year();
    try {
      const refs = references(map.models[id], site.at(date));
      const rows = await Promise.all(refs.map(record));
      if (ticket !== request) return;
      const distance = (row) => Math.max(0, row.startYear - date, date - row.endYear);
      rows.sort((a, b) => distance(a) - distance(b));
      records.replaceChildren(
        ...rows.map((row) => {
          const entry = document.createElement('article');
          const label = document.createElement('small');
          label.textContent =
            formatYear(row.startYear) +
            (row.startYear === row.endYear ? '' : ' – ' + formatYear(row.endYear));
          entry.append(label, row.information);
          return entry;
        }),
      );
    } catch (error) {
      console.error(error);
      if (ticket === request)
        records.textContent = 'Historical notes unavailable. Press E to clear and try again.';
    }
  }
  document.addEventListener('keydown', (event) => {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.target.isContentEditable ||
      event.target.closest('dialog,select,textarea,input:not([type=range])')
    )
      return;
    if (event.key === 'Escape' && !panel.hidden) close();
    else if (event.code === 'KeyE') {
      event.preventDefault();
      void inspect();
    }
  });
  return {
    clear,
    render() {
      if (selected) glow(selected);
    },
  };
}

// Render a depth-tested silhouette only while a building is selected.
// Sample around the silhouette in screen pixels so zoom keeps the halo narrow.
function createGlow(renderer, scene, camera) {
  const mask = new THREE.WebGLRenderTarget(1, 1);
  const black = new THREE.MeshBasicMaterial({ color: 0, fog: false });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const size = new THREE.Vector2();
  const overlay = new THREE.Scene();
  const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const shader = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { mask: { value: mask.texture }, size: { value: size } },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
      uniform sampler2D mask;
      uniform vec2 size;
      varying vec2 vUv;
      void main(){
        float center=texture2D(mask,vUv).r;
        float edge=0.;
        for(int i=0;i<8;i++){
          float a=float(i)*0.785398;
          vec2 delta=vec2(cos(a),sin(a))/size;
          edge=max(edge,abs(texture2D(mask,vUv+delta*1.5).r-center)*0.9);
          edge=max(edge,abs(texture2D(mask,vUv+delta*3.).r-center)*0.36);
          edge=max(edge,abs(texture2D(mask,vUv+delta*5.).r-center)*0.14);
        }
        gl_FragColor=vec4(0.16,0.65,1.,max(edge,center*0.1));
      }`,
  });
  overlay.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader));
  return (selected) => {
    renderer.getSize(size);
    mask.setSize(size.x, size.y);
    const saved = [],
      grouped = [];
    const auto = renderer.autoClear;
    try {
      scene.traverseVisible((mesh) => {
        if (!mesh.isMesh) return;
        saved.push([mesh, mesh.material]);
        mesh.material = landmark(mesh) === selected ? white : black;
        const geometry = mesh.geometry;
        const block = geometry.userData.buildings;
        if (!block || selected.isObject3D) return;
        const row = block.find((b) => b.id === selected.id);
        if (!row) return;
        grouped.push(geometry);
        geometry.addGroup(0, row.start, 0);
        geometry.addGroup(row.start, row.end - row.start, 1);
        geometry.addGroup(row.end, geometry.attributes.position.count - row.end, 0);
        mesh.material = [black, white];
      });
      renderer.setRenderTarget(mask);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.autoClear = false;
      renderer.render(overlay, lens);
    } finally {
      renderer.autoClear = auto;
      renderer.setRenderTarget(null);
      for (const [mesh, material] of saved) mesh.material = material;
      for (const geometry of grouped) geometry.clearGroups();
    }
  };
}
