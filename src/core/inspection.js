import { assetURL } from './asset-url.js';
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

// A mouse parked over an anonymous roof can outlive a camera jump.
// Prefer a named site at the cursor, then one at the center of the view.
// Clicks always use only the exact hit, including ordinary buildings.
export function keyboardTarget(scene, camera, pointer) {
  const hit = pointer && pick(scene, camera, pointer);
  if (hit?.userData?.landmark) return hit;
  const center = pick(scene, camera, { x: 0, y: 0 });
  return center?.userData?.landmark || !hit ? center : hit;
}

// The featured event can differ from the first alphabetic change that year.
const featured = new Map([
  [-800, 'olives-cemetery'], [-18, 'second-temple'], [70, 'second-temple'],
  [691, 'dome-of-the-rock'], [715, 'al-aqsa'], [1301, 'olives-cemetery'],
  [1886, 'russian-ascension'], [1888, 'mary-magdalene'], [1910, 'augusta-victoria'],
  [1918, 'hebrew-university'], [1924, 'all-nations'], [1925, 'hebrew-university'],
  [1967, 'western-plaza'],
]);

export function eventSites(sites, year) {
  const ids = sites.filter(site => site.steps.some(step => step.year === year)).map(site => site.id);
  const primary = featured.get(year);
  return primary ? [primary, ...ids.filter(id => id !== primary)] : ids;
}

// Some variants are only available through a before/after record in models.html.
export function galleryLink(id, model, phase) {
  const base = './models.html#' + id;
  if (phase && Object.hasOwn(model.scenes, phase)) return base + '/' + phase;
  for (const loss of model.losses ?? []) {
    for (const side of ['after', 'before']) {
      if (phase && loss[side] === phase) return base + '/' + side + '/' + loss.fact;
    }
  }
  return base;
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
    const url = assetURL('../../research/historical-facts/' + century + '.json', import.meta.url);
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
    keyboardSelection = false,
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
  function coordinates(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * 2) / rect.width - 1,
      y: 1 - ((e.clientY - rect.top) * 2) / rect.height,
    };
  }

  // A drag can finish at its starting point. Cancel the tap as soon as it
  // exceeds the threshold, or when a second finger starts a pinch.
  let tap;
  canvas.addEventListener('pointerdown', e => {
    tap = e.isPrimary && e.button === 0 ? e : null;
  });
  function moved(e) {
    return !tap || tap.pointerId !== e.pointerId ||
      Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 5;
  }
  // After changing periods, a select can still own keyboard input. Hand
  // control back only when the user deliberately points into the scene.
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || e.buttons) return;
    if (e.target !== canvas && !e.target.closest('.label[data-site]')) return;
    if (document.activeElement.matches('#period-picker, #find-site, #building-info select'))
      canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener('pointermove', e => {
    if (moved(e)) tap = null;
    pointer = e.pointerType === 'touch' || e.buttons ? null : coordinates(e);
  });
  canvas.addEventListener('pointercancel', () => { tap = null; });
  canvas.addEventListener('pointerup', e => {
    if (!moved(e)) inspectAt(coordinates(e), false);
    tap = null;
  });
  canvas.addEventListener('pointerleave', () => (pointer = null));

  function inspectAt(point, keyboard = true) {
    const hit = keyboard ? keyboardTarget(scene, camera, point) : pick(scene, camera, point);
    activate(hit?.userData?.landmark ?? hit, keyboard);
  }

  function activate(target, keyboard) {
    if (!keyboard && !target) return close();
    if (selected && target === selected) {
      if (!keyboard) return;
      if (keyboardSelection) return close();
      // A timeline jump or click already opened the card. Keep its site
      // picker and show the records on the first E instead of dismissing it.
      const notes = body.querySelector('details');
      if (notes) notes.open = true;
    } else {
      void inspect(target);
    }
    keyboardSelection = keyboard;
  }

  // A catalogue ID also works for a small, hidden or removed site that has
  // records for a timeline event but no exposed triangle to click.
  async function inspect(target, choices = []) {
    const ticket = ++request;
    keyboardSelection = false;
    selected = target;
    panel.hidden = false;
    body.scrollTop = 0;
    draw();
    if (!target) {
      title.textContent = 'No building selected';
      body.textContent = human()
        ? 'Point at a building or center it in view and press E.'
        : 'Point at a building and press E.';
      return;
    }
    if (typeof target !== 'string') {
      title.textContent = 'Mapped building · ' + target.height + ' m';
      body.textContent =
        'This building is modeled from an OpenStreetMap footprint. Its height is an estimate. The project has no recorded name or construction date for it.';
      return;
    }
    const id = target;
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
    if (choices.length > 1) {
      const picker = document.createElement('select');
      picker.setAttribute('aria-label', 'Sites changing in ' + formatYear(date));
      for (const key of choices) picker.add(new Option(descriptions[key].name, key));
      picker.value = id;
      picker.onchange = () => {
        void inspect(picker.value, choices);
        body.querySelector('select').focus({ preventScroll: true });
      };
      body.prepend(picker);
    }
    const gallery = document.createElement('a');
    const phase = site.at(date);
    gallery.href = galleryLink(id, map.models[id], phase);
    gallery.target = '_blank';
    gallery.rel = 'noopener';
    gallery.textContent = 'View in model gallery ↗';
    body.append(gallery);
    try {
      const refs = references(map.models[id], phase);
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
  // Movement consumes these keys before the inspection handler runs.
  document.addEventListener('keydown', event => {
    if (/^(Key[WASD]|Arrow|Space|Shift)/.test(event.code))
      pointer = null;
  }, true);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden && !event.target.closest('dialog')) return close();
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
    if (event.code === 'KeyE' || event.key.toLowerCase() === 'e') {
      event.preventDefault();
      const label = document.querySelector('.label[data-site]:hover');
      if (label) activate(label.dataset.site, true);
      else inspectAt(pointer);
    }
  });
  return {
    clear() {
      pointer = null;
      clear();
    },
    show: inspect,
    showEvent(date) {
      const ids = eventSites(map.sites, date);
      if (ids.length) void inspect(ids[0], ids);
    },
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
        mesh.material = landmark(mesh)?.userData.landmark === selected ? white : black;
        const geometry = mesh.geometry;
        const block = geometry.userData.buildings;
        if (!block || typeof selected === 'string') return;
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
