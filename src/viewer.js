import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createDetailLevels } from './core/detail.js';
import { events } from './timeline.js';
import { createModelBuilder } from './core/modeling.js';
import { createPeopleBuilder } from './core/actors.js';
import { addLandscape, landscapeLabels, sharedViews } from './core/background.js';
import { createEffects } from './core/effects.js';
import { createPerformancePanel } from './core/performance.js';
import { createViewerUI } from './core/ui.js';
import { createTemple, templeLabels, templeViews } from './scenes/temple.js';
import { createDestruction, destructionLabels, destructionViews } from './scenes/destruction.js';
import { createDome, domeLabels, domeViews } from './scenes/dome.js';
import { templeTransition } from './transitions/temple.js';
import { destructionTransition } from './transitions/destruction.js';
import { domeTransition } from './transitions/dome.js';
import { createLandmarkTransition } from './transitions/landmarks.js';
import { ascensionClearings, ascensionLabels, ascensionViews, createAscension } from './scenes/ascension.js';
import { cemeteryLabels, cemeterySite, cemeteryViews, createCemetery } from './scenes/cemetery.js';
import { churchClearings, createGethsemane, gethsemaneLabels, gethsemaneViews } from './scenes/gethsemane.js';
import { createScopus, scopusLabels, scopusSite, scopusViews } from './scenes/scopus.js';
import { createCityLandmarks } from './models/city-landmarks.js';
import { createCityscape } from './models/cityscape.js';
import { alignHerodianPoint, createHerodianFrame } from './models/herodian-layout.js';
import { createLaterTempleMount } from './models/later-temple-mount.js';
import { createTempleMount } from './models/temple-mount.js';
import { createPrayerCourts } from './models/western-wall.js';
import { createModernJerusalem, modernLabels, modernViews } from './scenes/modern-jerusalem.js';
import { cityClearing, createFoundationSection, createOldCity, oldCityLabels, oldCityViews } from './scenes/old-city.js';

const herodianViews = Object.fromEntries(Object.entries({ ...templeViews, ...destructionViews })
  .map(([name, view]) => [name, {
    ...view, position: alignHerodianPoint(view.position), focus: alignHerodianPoint(view.focus),
  }]));
const herodianLabels = [...templeLabels, ...destructionLabels]
  .map(([name, point, ...options]) => [name, alignHerodianPoint(point), ...options]);
const views = { ...sharedViews, ...herodianViews, ...domeViews,
  ...ascensionViews, ...cemeteryViews, ...gethsemaneViews, ...scopusViews, ...oldCityViews, ...modernViews };
const labelSpecs = [...herodianLabels, ...domeLabels, ...landscapeLabels,
  ...ascensionLabels, ...cemeteryLabels, ...gethsemaneLabels, ...scopusLabels, ...oldCityLabels, ...modernLabels];
const transitions = { temple: templeTransition, destruction: destructionTransition, dome: domeTransition };
const timelineOrder = Object.keys(events);

export function buildViewer(stage) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label', '3D model. Use arrow keys to rotate and plus or minus to zoom.');
  stage.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xf1f4ff, 0x786550, 2.1));
  const sun = new THREE.DirectionalLight(0xffe1aa, 3.05);
  sun.position.set(-340, 420, 180);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -300, right: 300, top: 328, bottom: -310, near: 15, far: 970 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.23;
  sun.shadow.bias = -0.00035;
  scene.add(sun);

  const builder = createModelBuilder();
  const createPeople = createPeopleBuilder(builder);
  const detail = createDetailLevels();
  const { group: platform, westernWall } = createTempleMount(builder, detail);
  const temple = createTemple(builder);
  const destruction = createDestruction(builder, createPeople);
  const dome = createDome(builder, createPeople);
  dome.reset();
  const chapters = { temple: temple.group, destruction: destruction.group, dome: dome.group };
  const effects = createEffects(builder);
  effects.group.visible = false;
  const herodianFrame = createHerodianFrame();
  herodianFrame.add(temple.group, destruction.group, temple.enclosures, destruction.romans.group);
  scene.add(platform, herodianFrame, dome.group, effects.group);
  addLandscape(scene, builder, detail, [cemeterySite, ...churchClearings, ...ascensionClearings, scopusSite, cityClearing]);
  const oldCity = createOldCity(builder, detail);
  const laterTempleMount = createLaterTempleMount(builder);
  const plaza = createPrayerCourts(builder);
  const { landmarks, hurva, dormition, scopus } = createCityLandmarks(builder);
  const section = createFoundationSection(builder);
  const { burialCaves, cemetery } = createCemetery(builder, detail);
  const { russian, augusta } = createAscension(builder, detail);
  const { magdalene, basilica } = createGethsemane(builder, detail);
  const { estate, opening } = createScopus(builder, detail);
  const layers = {
    burialCaves, cemetery, magdalene, basilica, russian, augusta, estate, opening, lateMount: laterTempleMount.group,
    oldCity: oldCity.group, plaza, lane: oldCity.lane, mughrabi: oldCity.mughrabi,
    landmarks, hurva, dormition, scopusTower: scopus,
  };
  scene.add(section, ...Object.values(layers));
  const introductions = {
    cemetery: [{ group: cemetery, depth: 4 }],
    magdalene: [{ group: magdalene, depth: 33 }],
    russian: [{ group: russian, depth: 68 }],
    augusta: [{ group: augusta, depth: 65 }],
    basilica: [{ group: basilica, depth: 21 }],
    estate: [{ group: estate, depth: 11 }],
    opening: [{ group: opening, depth: 11 }],
    mughrabi: oldCity.mughrabiBlocks.map(group => ({ group, depth: 14 })),
  };

  function newStructures(from, to) {
    const previous = events[from]?.layers ?? [];
    return events[to].layers.flatMap(name => previous.includes(name) ? [] : introductions[name] ?? []);
  }

  function previousEvent(name) {
    return timelineOrder[timelineOrder.indexOf(name) - 1];
  }

  function canReplay(name) {
    return !motionPreference.matches && !events[name].instant
      && Boolean(transitions[name] || newStructures(previousEvent(name), name).length);
  }

  const initialView = views.mount;
  const camera = new THREE.PerspectiveCamera(initialView.fov, 1, 0.5, 6200);
  camera.position.set(...initialView.position);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...initialView.focus);
  controls.update();
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.487;
  controls.minDistance = 24;
  controls.maxDistance = 1900;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dateTags = new Set();
  let presentCity;
  let cityBuild;
  let pendingStage;
  let activeStage = 'temple';
  let activeView = 'mount';
  let transition = null;
  let frameRequest = 0;
  let detailFrame = 0;
  let settingView = false;
  const recordStatsFrame = createPerformancePanel(scene, camera, renderer);
  const ui = createViewerUI({
    events, views, labelSpecs, onEvent: selectStage, onView: setView,
    onRecenter: () => setView(activeView), onSkip: skipTransition, onReplay: () => {
      selectStage(activeStage, true);
      ui.focusTimeline();
    }, onLabels: draw,
  });

  function draw() {
    const { changed, pending } = detail.update(camera);
    if (changed) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    recordStatsFrame();
    const stageViews = events[activeStage];
    const labelView = stageViews.views.includes(activeView) ? activeView : stageViews.defaultView;
    ui.drawLabels(camera, dateTags, labelView, transition !== null);
    if (pending && !transition && !detailFrame) {
      detailFrame = requestAnimationFrame(() => {
        detailFrame = 0;
        if (!transition) draw();
      });
    }
  }

  function applyLens(fov) {
    camera.aspect = stage.clientWidth / stage.clientHeight;
    const halfAngle = THREE.MathUtils.degToRad(fov / 2);
    const framing = Math.min(1, camera.aspect * 0.87);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfAngle) / framing));
    camera.updateProjectionMatrix();
  }

  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const pixelBudget = 2500000;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(pixelBudget / Math.max(1, width * height))));
    renderer.setSize(width, height, false);
    effects.resize(height * renderer.getPixelRatio());
    applyLens(views[activeView].fov);
    draw();
  }

  function setView(name) {
    activeView = name;
    ui.selectView(name);
    if (!transition && !pendingStage) syncScene(activeStage);
    const view = views[name];
    camera.position.set(...view.position);
    controls.target.set(...view.focus);
    settingView = true;
    controls.update();
    settingView = false;
    applyLens(view.fov);
    draw();
  }

  function showOnly(stageName) {
    for (const [name, group] of Object.entries(chapters)) group.visible = name === stageName;
    temple.enclosures.visible = stageName === 'temple';
  }

  function prepareCityscape() {
    if (cityBuild) return cityBuild;
    // Keep unfinished geometry and its detail levels out of the active scene.
    const levels = [];
    const steps = createCityscape(createModelBuilder(), { add: (...level) => levels.push(level) });
    cityBuild = new Promise((resolve, reject) => {
      function buildBatch() {
        const deadline = performance.now() + 6;
        try {
          do {
            const result = steps.next();
            if (result.done) {
              const { group, present } = result.value;
              for (const level of levels) detail.add(...level);
              layers.cityFabric = group;
              presentCity = present;
              scene.add(group);
              resolve();
              return;
            }
          } while (performance.now() < deadline);
          requestAnimationFrame(buildBatch);
        } catch (error) {
          reject(error);
        }
      }
      requestAnimationFrame(buildBatch);
    }).catch(error => {
      cityBuild = undefined;
      throw error;
    });
    return cityBuild;
  }

  function syncScene(stageName) {
    const event = events[stageName];
    if (event.layers.includes('modern') && !layers.modern) {
      layers.modern = createModernJerusalem(builder, westernWall);
      scene.add(layers.modern);
    }
    const cutaway = !transition && activeView === 'foundations' && event.views.includes('foundations');
    if (presentCity) presentCity.visible = event.layers.includes('modern');
    platform.visible = event.platform !== false && !cutaway;
    westernWall.notes.visible = event.layers.includes('prayerNotes');
    section.visible = cutaway;
    for (const [name, model] of Object.entries(layers)) {
      model.visible = event.layers.includes(name) && !(cutaway && (name === 'lateMount' || name === 'cityFabric'));
    }
    laterTempleMount.setShrineFinish(event.shrineFinish ?? 'ottoman');
    dateTags.clear();
    dateTags.add(stageName);
    for (const [layer, tag] of [
      ['burialCaves', 'burials'], ['cemetery', 'cemetery'], ['magdalene', 'magdalene'],
      ['basilica', 'nations'], ['russian', 'russian'], ['augusta', 'augusta'], ['oldCity', 'quarters'], ['mughrabi', 'historicQuarter'],
      ['plaza', 'westernWall'], ['lane', 'prayerLane'], ['hurva', 'hurva'],
    ]) {
      if (event.layers.includes(layer)) dateTags.add(tag);
    }
    if (event.layers.includes('opening')) dateTags.add('university');
    else if (event.layers.includes('estate')) dateTags.add('cornerstones');
    if (cutaway) {
      dateTags.add('section');
      ui.showHeading({ date: event.date, title: 'Under the platform',
        summary: 'A schematic section through the limestone ridge, fill, and southern vaults' });
    } else if (!transition) ui.showHeading(event);
    showOnly(cutaway ? null : event.chapter);
    destruction.romans.group.visible = !cutaway && event.chapter === 'destruction';
    renderer.shadowMap.needsUpdate = true;
  }

  function stopAnimation() {
    if (!transition) return;
    cancelAnimationFrame(frameRequest);
    transition.animation.reset?.();
    transition = null;
    temple.reset();
    dome.reset();
    effects.group.visible = false;
  }

  function settle(stageName) {
    stopAnimation();
    activeStage = stageName;
    const event = events[stageName];
    if (event.chapter === 'destruction') destruction.romans.update(1, 0, false);
    ui.showStatus();
    ui.setPlaying(false, canReplay(stageName));
    ui.showEvent(stageName);
    ui.showViews(stageName);
    ui.selectView(activeView);
    syncScene(stageName);
    draw();
  }

  function playFrame(now) {
    if (!transition) return;
    const state = transition;
    state.start ??= now;
    const t = Math.min((now - state.start) / 1000, state.duration);
    const { animation } = state;
    const phase = animation.phaseAt?.(t);
    if (phase !== state.phase) {
      ui.showHeading(phase);
      state.phase = phase;
    }
    animation.animate(t, {
      from: state.from, temple, destruction, dome, effects, showOnly,
    });
    if (t >= state.duration) {
      settle(state.to);
      return;
    }
    if (state.frame++ % 5 === 0) renderer.shadowMap.needsUpdate = true;
    draw();
    frameRequest = requestAnimationFrame(playFrame);
  }

  function enterStage(to, from, play) {
    const event = events[to];
    const targets = play ? newStructures(from, to) : [];
    const animation = play && !motionPreference.matches && !event.instant
      ? transitions[to] ?? (targets.length ? createLandmarkTransition(targets) : null)
      : null;
    if (!animation) {
      settle(to);
      return;
    }
    if (to === 'dome') scene.add(effects.group);
    if (to === 'temple' || to === 'destruction') herodianFrame.add(effects.group);
    const phase = animation.phaseAt?.(0);
    transition = { to, from: events[from]?.chapter, start: null, frame: 0, duration: animation.duration, phase, animation };
    syncScene(to);
    ui.showStatus();
    ui.showEvent(to, phase);
    ui.showViews(to);
    ui.selectView(activeView);
    ui.setPlaying(true);
    frameRequest = requestAnimationFrame(playFrame);
  }

  function selectStage(to, replay = false) {
    if (transition?.to === to && !replay) return;
    const interrupted = Boolean(transition || pendingStage);
    pendingStage = undefined;
    stopAnimation();
    if (activeStage === to && !replay) {
      if (interrupted) settle(to);
      return;
    }

    const event = events[to];
    const from = replay ? previousEvent(to) : activeStage;
    const adjacent = previousEvent(to) === activeStage || (activeStage === 'destruction' && to === 'temple');
    const play = replay || (!interrupted && adjacent);
    if (!event.layers.includes('cityFabric') || layers.cityFabric) {
      enterStage(to, from, play);
      return;
    }

    const request = { to };
    pendingStage = request;
    if (interrupted) syncScene(activeStage);
    ui.showEvent(to);
    ui.setPlaying(false);
    ui.showStatus('Preparing the Old City…');
    prepareCityscape().then(() => {
      if (pendingStage !== request) return;
      pendingStage = undefined;
      enterStage(request.to, from, play);
    }, error => {
      if (pendingStage !== request) return;
      pendingStage = undefined;
      console.error(error);
      settle(activeStage);
      ui.showStatus('The Old City could not load. Select a date to retry.');
    });
  }

  function skipTransition() {
    if (!transition) return;
    settle(transition.to);
    ui.focusTimeline();
  }

  const rotate = {
    ArrowLeft: () => controls.rotateLeft(0.12), ArrowRight: () => controls.rotateLeft(-0.12),
    ArrowUp: () => controls.rotateUp(-0.12), ArrowDown: () => controls.rotateUp(0.12),
  };
  renderer.domElement.addEventListener('keydown', event => {
    if (Object.hasOwn(rotate, event.key)) {
      event.preventDefault();
      rotate[event.key]();
    } else if (['+', '=', '-'].includes(event.key)) {
      event.preventDefault();
      if (event.key === '-') controls.dollyOut(0.89);
      else controls.dollyIn(0.89);
    }
  });
  controls.addEventListener('change', () => { if (!transition && !settingView) draw(); });
  motionPreference.addEventListener('change', event => {
    if (event.matches && transition) settle(transition.to);
    else if (!transition && !pendingStage) ui.setPlaying(false, canReplay(activeStage));
  });
  window.addEventListener('resize', resize);
  settle(activeStage);
  resize();
}
