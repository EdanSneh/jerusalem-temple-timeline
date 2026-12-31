import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { terrainHeight } from './background.js';
import { cityHeight, inside, isOnTempleMount, pointsFrom } from '../models/site-plan.js';
import { shrineTerrace } from '../data/jerusalem-2026.js';
import { calendar } from './calendar.js';

const terrace = pointsFrom(shrineTerrace);
const folder = new URL('../models/catalog/', import.meta.url);
const loader = new GLTFLoader();
const labels = {
  'dome-of-the-rock': 'Dome of the Rock',
  'al-aqsa': 'Al-Aqsa Mosque',
  hurva: 'Hurva Synagogue',
  'all-nations': 'Church of All Nations',
  'mary-magdalene': 'St. Mary Magdalene',
  'tower-of-david': 'Tower of David',
  'holy-sepulchre': 'Church of the Holy Sepulchre',
  'jaffa-clock': 'Jaffa Gate clock tower',
  'russian-ascension': 'Russian Candle',
  'byu-center': 'BYU Center',
  ymca: 'YMCA',
};
const title = (id) => labels[id] ?? id.replaceAll('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase());

// Retain the higher detail native reconstructions in the periods they cover.
function native(id, year) {
  if (['second-temple', 'royal-stoa', 'antonia'].includes(id)) return year >= -18 && year < 135;
  if (['temple-mount', 'southern-wall', 'western-wall'].includes(id)) return year >= -20;
  if (id === 'dome-of-the-rock') return year >= 691 && !(year >= 1015 && year < 1022);
  if (id === 'al-aqsa')
    return year >= 715 && !(year >= 1015 && year < 1022) && !(year >= 1937 && year < 1943);
  if (['dome-of-the-chain', 'western-arcade'].includes(id)) return year >= 1301;
  if (['olives-cemetery', 'russian-ascension', 'mary-magdalene', 'western-plaza'].includes(id)) return true;
  if (id === 'all-nations') return year >= 1924;
  if (id === 'augusta-victoria') return year < 1967 || year >= 1988;
  if (id === 'hebrew-university') return year <= 1925;
  if (id === 'mughrabi-quarter') return year >= 1886;
  if (id === 'hurva') return (year >= 1864 && year < 1948) || year >= 2010;
  if (id === 'dormition') return year >= 1910;
  if (id === 'city-walls') return year >= 1886;
  if (['mughrabi-bridge', 'scopus-water-tower'].includes(id)) return year === 2026;
  return false;
}

function ground(site, year) {
  const { x, z } = site;
  if (site.id === 'jaffa-clock') return cityHeight(x, z) + 6;
  if (year >= -20 && isOnTempleMount(x, z)) return year >= 1301 && inside(x, z, terrace) ? 3.14 : 0.09;
  return year >= 1886 && !isOnTempleMount(x, z) ? cityHeight(x, z) : terrainHeight(x, z);
}

// Merge the small mesh parts once per scene, preserving UVs and material groups.
function batch(root) {
  root.updateMatrixWorld(true);
  const parts = new Map();
  root.traverse((child) => {
    if (!child.isMesh) return;
    if (!parts.has(child.material)) parts.set(child.material, []);
    parts.get(child.material).push(child.geometry.clone().applyMatrix4(child.matrixWorld));
  });
  const group = new THREE.Group();
  for (const [material, geometries] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

export async function createMapLandmarks(scene) {
  const { models } = await (await fetch(new URL('index.json', folder))).json();
  const sites = calendar(models);
  const root = new THREE.Group();
  scene.add(root);
  const cache = new Map();
  const mounted = new Map();
  function load(site) {
    if (!cache.has(site.id)) {
      const asset = loader
        .loadAsync(new URL(site.id + '.glb', folder).href)
        .then((file) => {
          const size = new THREE.Box3().setFromObject(file.scene).getSize(new THREE.Vector3());
          const scale = site.span / Math.max(size.x, size.z);
          const variants = new Map();
          return (name) => {
            if (!variants.has(name)) {
              const group = batch(file.scenes.find((s) => s.name === name));
              const bounds = new THREE.Box3().setFromObject(group);
              const center = bounds.getCenter(new THREE.Vector3());
              const outer = new THREE.Group();
              group.position.set(-center.x, -bounds.min.y, -center.z);
              outer.add(group);
              outer.name = site.id;
              outer.scale.setScalar(scale);
              // The broad citadel footprint otherwise stretches its towers above the skyline.
              if (site.id === 'tower-of-david') outer.scale.y = Math.min(scale, 32 / size.y);
              outer.userData.height = (bounds.max.y - bounds.min.y) * outer.scale.y;
              if (
                ['west-portico', 'western-arcade', 'western-wall', 'cotton-market', 'chain-street'].includes(
                  site.id,
                )
              )
                outer.rotation.y = Math.PI / 2;
              variants.set(name, outer);
            }
            return variants.get(name);
          };
        })
        .catch((error) => {
          cache.delete(site.id);
          throw error;
        });
      cache.set(site.id, asset);
    }
    return cache.get(site.id);
  }
  async function prepare(year, cancelled, play) {
    const visible = sites.filter((s) => s.at(year) && !native(s.id, year));
    const next = new Map();
    const departures = [];
    // Explicit play can revisit a removal even if its landmark is no longer on screen.
    if (play) {
      for (const site of sites) {
        if (!site.steps.some((step) => step.year === year) || site.at(year)) continue;
        const prior = site.at(year === 1 ? -1 : year - 1);
        if (!prior) continue;
        const get = await load(site);
        if (cancelled()) return;
        departures.push({ site, group: get(prior) });
      }
    }
    let cursor = 0;
    async function worker() {
      while (cursor < visible.length && !cancelled()) {
        const site = visible[cursor++];
        const get = await load(site);
        if (!cancelled()) next.set(site, get(site.at(year)));
      }
    }
    await Promise.all(Array.from({ length: 8 }, worker));
    // Do not mutate the displayed map until both the city and the models are ready.
    return () => {
      root.clear();
      const targets = [];
      for (const [site, group] of next) {
        group.position.set(site.x, ground(site, year), site.z);
        root.add(group);
        const depth = group.userData.height;
        if (play ? site.steps.some((step) => step.year === year) : mounted.get(site) !== group)
          targets.push({ group, depth });
      }
      for (const { site, group } of departures) {
        group.position.set(site.x, ground(site, year), site.z);
        targets.push({ group, depth: group.userData.height, removeFrom: root });
      }
      mounted.clear();
      for (const [site, group] of next) mounted.set(site, group);
      return targets;
    };
  }
  function view(site, year) {
    const { x, z, span } = site;
    const h = mounted.get(site)?.userData.height ?? (site.id === 'jaffa-clock' ? 24 : span * 0.6);
    const distance = Math.max(span, h, 15) * 2;
    const y = ground(site, year) + h * 0.42;
    if (['jaffa-clock', 'jaffa-gate'].includes(site.id))
      return { title: title(site.id), position: [x - 36, y + 30, z - 44], focus: [x, y, z], fov: 39 };
    return {
      title: title(site.id),
      position: [x + distance * 0.55, y + distance * 0.72, z + distance],
      focus: [x, y, z],
      fov: 40,
    };
  }
  for (const site of sites) site.title = title(site.id);
  return { root, sites, prepare, view };
}
