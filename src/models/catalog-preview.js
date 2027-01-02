import { modelPath } from './catalog/path.js';
import { passages } from '../data/passage-studies.js';
import { passageReference } from './passage-reference.js';
import { restoreSurfaces } from './landmark.js';
import { assetURL } from '../core/asset-url.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const el = (id) => document.getElementById(id);
const canvas = document.querySelector('canvas');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const camera = new T.PerspectiveCamera(36, 1, 0.05, 1000);
const controls = new OrbitControls(camera, canvas);
const scene = new T.Scene();
const sun = new T.DirectionalLight(0xfff3da, 2.2);
sun.position.set(6, 10, 5);
scene.add(sun, new T.HemisphereLight(0xffffff, 0xdfd0b7, 1.8));
const draw = () => renderer.render(scene, camera);
controls.addEventListener('change', draw);
const loader = new GLTFLoader();
const folder = './src/models/catalog/';
const site = el('site'),
  phase = el('phase');
const labels = {
  hurva: 'Hurva Synagogue',
  'dome-of-the-rock': 'Dome of the Rock',
  'dome-of-the-chain': 'Dome of the Chain',
  'all-nations': 'Church of All Nations',
  'al-aqsa': 'Al-Aqsa Mosque',
  'byu-center': 'BYU Center',
  'mary-magdalene': 'St. Mary Magdalene',
  ymca: 'YMCA',
  'tower-of-david': 'Tower of David',
  'tomb-of-mary': 'Tomb of Mary',
  'herods-gate': 'Herod’s Gate',
  'wilsons-arch': 'Wilson’s Arch',
  'robinsons-arch': 'Robinson’s Arch',
  'davids-tomb': 'David’s Tomb',
};
const title = (s) => labels[s] ?? s.replaceAll('-', ' ').replace(/^.|(?<= )\w/g, (c) => c.toUpperCase());
const year = (y) => (y < 0 ? -y + ' BCE' : y + ' CE');
const json = async (path) => (await fetch(assetURL(path, document.baseURI))).json();
const { models } = await json(folder + 'index.json');
for (const id of Object.keys(models).sort((a, b) => title(a).localeCompare(title(b))))
  site.add(new Option(title(id), id));
let file,
  current,
  generation = 0;
function frame() {
  if (!current) return;
  const sphere = new T.Box3().setFromObject(current).getBoundingSphere(new T.Sphere());
  const angle = T.MathUtils.degToRad(camera.fov / 2);
  const distance =
    (1.12 * sphere.radius) / Math.sin(Math.min(angle, Math.atan(Math.tan(angle) * camera.aspect)));
  camera.far = Math.max(1000, distance + 4 * sphere.radius);
  camera.updateProjectionMatrix();
  controls.target.copy(sphere.center);
  camera.position.set(0.65, 0.53, 1).setLength(distance).add(sphere.center);
  controls.update();
  draw();
}
new ResizeObserver(() => {
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  camera.updateProjectionMatrix();
  frame();
}).observe(canvas);
el('reset').onclick = frame;
function dispose(asset) {
  const maps = new Set();
  for (const root of asset.scenes)
    root.traverse((o) => {
      if (o.isMesh) {
        if (o.material.map) maps.add(o.material.map);
        o.geometry.dispose();
        o.material.dispose();
      }
    });
  for (const map of maps) {
    map.dispose();
    map.image?.close?.();
  }
}
const centuries = new Map();
async function fact(ref) {
  const [century, index] = ref.split(':');
  if (!centuries.has(century))
    centuries.set(century, json('./research/historical-facts/' + century + '.json'));
  return (await centuries.get(century))[index - 1];
}
async function show() {
  const request = ++generation;
  const [key, stage, eventRef] = location.hash.slice(1).split('/');
  const id = Object.hasOwn(models, key) ? key : 'dome-of-the-rock';
  const model = models[id];
  site.value = id;
  const views = [...Object.keys(model.scenes), ...(model.mapScenes ?? []).filter(name => name !== 'study')];
  phase.replaceChildren(...views.map((s) => new Option(title(s), s)));
  if (views.includes(stage)) phase.value = stage;
  el('removed').hidden = true;
  const url = assetURL(folder + modelPath(id, model), document.baseURI);
  el('download').href = url;
  el('status').textContent = 'Loading…';
  el('facts').replaceChildren();
  el('loss').replaceChildren();
  const event = model.losses?.find((l) => l.fact === eventRef && ['before', 'after'].includes(stage));
  for (const l of model.losses ?? []) {
    const p = document.createElement('p');
    const date = l.destructionYearRange?.map(year).join(' – ') ?? year(l.destructionYear);
    p.textContent =
      date + ' · ' + l.scope + (l.qualification ? ' (' + l.qualification + ')' : '') + ' · ' + l.fact;
    for (const action of ['before', 'after']) {
      const value = action + '/' + l.fact;
      phase.add(new Option(title(action) + ' · ' + date + ' · ' + l.scope, value));
      const link = document.createElement('a');
      link.textContent = title(action);
      link.href = '#' + id + '/' + value;
      p.append(action === 'before' ? document.createElement('br') : ' · ', link);
    }
    el('loss').append(p);
  }
  if (model.losses) el('loss').prepend('Recorded losses across all scenes');
  if (current) {
    scene.remove(current);
    current = null;
    draw();
  }
  if (file) {
    dispose(file);
    file = null;
  }
  try {
    if (event) phase.value = stage + '/' + eventRef;
    const refs = event ? [eventRef] : model.scenes[phase.value] ?? [];
    const records = await Promise.all(refs.map(fact));
    if (request !== generation) return;
    if (event && records[0].is_destruction !== true)
      throw Error('This record has no removal or replacement.');
    const name = event ? event[stage] : phase.value;
    if (name === null) {
      el('removed').textContent = title(id) + ' · Removed';
      el('removed').hidden = false;
    } else {
      const asset = await loader.loadAsync(url);
      if (request !== generation) {
        dispose(asset);
        return;
      }
      file = asset;
      current = file.scenes.find((s) => s.name === name);
      restoreSurfaces(current);
      if(passages[id]&&['section','cutaway'].includes(name)){
        const reference=passageReference(passages[id],name);
        if(reference)current.add(reference);
      }
      scene.add(current);
      frame();
    }
    const rows = records.map((row, i) => {
      const ref = refs[i];
      const card = document.createElement('article'),
        heading = document.createElement('small');
      heading.textContent =
        year(row.startYear) + (row.startYear === row.endYear ? '' : ' – ' + year(row.endYear)) + ' · ' + ref;
      card.append(heading, row.information);
      return card;
    });
    if(passages[id]){
      const heading=document.createElement('article');
      const small=document.createElement('small');
      small.textContent='Metric passage study';
      heading.append(small,passages[id].summary+' '+(name==='section'?'Covered close section.':'Roof opened for inspection; outline illustrative, not a survey.')+(current?.getObjectByName('1.75 m reference figure')?' Blue 1.75 m figure stands on the passage floor.':''));
      rows.unshift(heading);
    }
    el('facts').replaceChildren(...rows);
    el('status').textContent = passages[id] && name !== null
      ? (name==='section'?'Covered section':name==='cutaway'?'Close cutaway':'Metric length study')+' · '+(['section','cutaway'].includes(name)?passages[id].sectionLength:passages[id].modelLength)+' m represented'
      : rows.length
      ? rows.length + ' linked record' + (rows.length === 1 ? '' : 's')
      : 'Map reconstruction';
  } catch (error) {
    if (request === generation) el('status').textContent = 'Could not load this view. ' + error.message;
  }
}
site.onchange = () => (location.hash = site.value);
phase.onchange = () => (location.hash = site.value + '/' + phase.value);
window.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target.matches('select, input, textarea') || event.target.isContentEditable) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  const step = event.key === 'ArrowRight' ? 1 : -1;
  site.selectedIndex = (site.selectedIndex + step + site.length) % site.length;
  location.hash = site.value;
});
window.addEventListener('hashchange', show);
show();
