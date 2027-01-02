import * as THREE from 'three';
import { bindInspection } from './core/inspection.js';
import { bindMovement } from './core/camera/movement.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createDetailLevels } from './core/detail.js';
import { events } from './timeline.js';
import { createMapLandmarks } from './core/map-landmarks.js';
import { eightOldCityStreets } from './data/eight-old-city-streets.js';
import { eightStreetView } from './models/eight-old-city-streets.js';
import { passages } from './data/passage-studies.js';
import { chapters as dates, stageAt, formatYear } from './core/calendar.js';
import { createModelBuilder } from './core/modeling.js';
import { createPeopleBuilder } from './models/actors/index.js';
import { addLandscape, landscapeLabels, sharedViews } from './core/background.js';
import { createEffects } from './core/effects.js';
import { createPerformancePanel } from './core/performance.js';
import { createViewerUI } from './core/ui.js';
import { createTemple, templeLabels, templeViews } from './scenes/temple.js';
import { createDestruction, destructionLabels, destructionViews } from './scenes/destruction.js';
import { createDome, domeLabels, domeViews } from './scenes/dome.js';
import { templeTransition } from './transitions/temple.js';
import { destructionTransition } from './transitions/destruction.js';
import { shrineTransition, mosqueTransition } from './transitions/dome.js';
import { datedWalks,findWalkSupports,createWalkAnimation } from './transitions/walks.js';
import { deirViews } from './models/deir-sultan.js';
import { redeemerViews } from './data/redeemer.js';
import { createLandmarkTransition } from './transitions/landmarks.js';
import { ascensionClearings, ascensionLabels, ascensionViews, createAscension } from './scenes/ascension.js';
import { cemeteryLabels, cemeterySite, cemeteryViews, createCemetery } from './scenes/cemetery.js';
import { churchClearings, createGethsemane, gethsemaneLabels, gethsemaneViews } from './scenes/gethsemane.js';
import { createScopus, scopusLabels, scopusSite, scopusViews } from './scenes/scopus.js';
import { createCityLandmarks } from './models/city-landmarks.js';
import { createCityscape } from './models/cityscape.js';
import { createHistoricalWalls } from './models/historical-city-walls.js';
import { wallPeriodAt } from './data/city-walls.js';
import { alignHerodianPoint, createHerodianFrame } from './models/herodian-layout.js';
import { createLaterTempleMount } from './models/later-temple-mount.js';
import { createTempleMount } from './models/temple-mount.js';
import { createPrayerCourts } from './models/western-wall.js';
import { createModernJerusalem, modernLabels, modernViews } from './scenes/modern-jerusalem.js';
import {
  cityClearing,
  createFoundationSection,
  createOldCity,
  oldCityLabels,
  oldCityViews,
} from './scenes/old-city.js';

const herodianViews = Object.fromEntries(
  Object.entries({ ...templeViews, ...destructionViews }).map(([name, view]) => [
    name,
    {
      ...view,
      position: alignHerodianPoint(view.position),
      focus: alignHerodianPoint(view.focus),
    },
  ]),
);
const herodianLabels = [...templeLabels, ...destructionLabels].map(([name, point, ...options]) => [
  name,
  alignHerodianPoint(point),
  ...options,
]);
const views = {
  ...sharedViews,
  ...herodianViews,
  ...domeViews,
  ...ascensionViews,
  ...cemeteryViews,
  ...gethsemaneViews,
  ...scopusViews,
  ...oldCityViews,
  ...modernViews,
  ...redeemerViews,
  ...deirViews,
  cityWalls: { title: 'City walls', position: [-480, 1550, 790], focus: [-480, 0, -75], fov: 54 },
};
for (const event of Object.values(events)) {
  if (!event.views.includes('cityWalls')) event.views = [...event.views, 'cityWalls'];
}
const labelSpecs = [
  ...herodianLabels,
  ...domeLabels,
  ...landscapeLabels,
  ...ascensionLabels,
  ...cemeteryLabels,
  ...gethsemaneLabels,
  ...scopusLabels,
  ...oldCityLabels,
  ...modernLabels,
];
const transitions = {
  [dates.temple]: templeTransition,
  [dates.destruction]: destructionTransition,
  [dates.dome]: shrineTransition,
  715: mosqueTransition,
};
const layerYears = {
  burialCaves: [dates.burials],
  cemetery: [dates.cemetery],
  russian: [dates.russian],
  magdalene: [dates.magdalene],
  augusta: [dates.augusta, 1988],
  basilica: [dates.nations],
  estate: [dates.cornerstones],
  opening: [dates.university],
  plaza: [dates.plaza],
  hurva: [1864, 2010],
  dormition: [1910],
  scopusTower: [2026],
};

export async function buildViewer(stage) {
  const scene = new THREE.Scene();
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
    ?? canvas.getContext('webgl2', { antialias: false, alpha: true });
  if (!context) throw new Error('WebGL 2 is unavailable. Enable graphics acceleration or try another browser.');
  // Human mode needs a close near plane even when entered from the aerial
  // camera. Keep depth precision across the full landscape during the drop.
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, logarithmicDepthBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute(
    'aria-label',
    '3D map. E inspects a building. Double Space toggles flight and human mode. WASD moves, Space rises or jumps, Shift descends or sprints. Arrow keys rotate.',
  );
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
  const detail = createDetailLevels();
  const [createPeople, { group: platform, westernWall }, temple, laterTempleMount, plaza, section] = await Promise.all([
    createPeopleBuilder(), createTempleMount(builder, detail), createTemple(),
    createLaterTempleMount(createModelBuilder(713921700)), createPrayerCourts(), createFoundationSection(),
  ]);
  const destruction = createDestruction(temple.ruins, createPeople);
  const dome = await createDome(createPeople);
  dome.reset();
  const chapters = { temple: temple.group, destruction: destruction.group, dome: dome.group };
  const effects = createEffects(createModelBuilder(3923937945));
  effects.group.userData.noCollision = true;
  effects.group.visible = false;
  const herodianFrame = createHerodianFrame();
  herodianFrame.add(temple.group, destruction.group, temple.enclosures, destruction.romans.group);
  scene.add(platform, herodianFrame, dome.group, effects.group);
  const map = await createMapLandmarks(scene);
  const setModernTerrain = addLandscape(scene, createModelBuilder(720363739), detail, [
    cemeterySite,
    ...churchClearings,
    ...ascensionClearings,
    scopusSite,
    cityClearing,
    // The documented public iron staircase is not a planting site. Suppress
    // only procedural scenery that otherwise overlaps its approach.
    [-470.4,120.7,9],
    ...map.sites.filter(site => !site.metricRoute && !site.referenceLocations && !site.metricBuilding).map(({ x, z, span }) => [x, z, span * 0.6 + 2]),
  ]);
  const historicalWalls = createHistoricalWalls(undefined, detail);
  scene.add(historicalWalls.group);
  const oldCity = createOldCity(createModelBuilder(2916326988), detail);
  const { landmarks, hurva, setHurvaYear, dormition, scopus, prepareDormition, prepareWaterTower, prepareHurva, updateHurvaLOD } = createCityLandmarks(builder);
  const { burialCaves, cemetery, prepareCemetery } = createCemetery(detail);
  const { russian, augusta, prepareRussian, prepareAugusta } = createAscension(detail);
  const { magdalene, basilica, prepareMagdalene, prepareBasilica } = createGethsemane(detail);
  const { estate, opening, prepareScopus } = createScopus(detail);
  const layers = {
    burialCaves,
    cemetery,
    magdalene,
    basilica,
    russian,
    augusta,
    estate,
    opening,
    lateMount: laterTempleMount.group,
    oldCity: oldCity.group,
    plaza,
    lane: oldCity.lane,
    mughrabi: oldCity.mughrabi,
    landmarks,
    hurva,
    dormition,
    scopusTower: scopus,
  };
  scene.add(section, ...Object.values(layers));
  const introductions = {
    burialCaves: [{ group: burialCaves, depth: 5 }],
    hurva: [{ group: hurva, depth: 31 }],
    dormition: [{ group: dormition, depth: 37 }],
    scopusTower: [{ group: scopus, depth: 34 }],
    plaza: [{ group: plaza, depth: 4 }],
    cemetery: [{ group: cemetery, depth: 4 }],
    magdalene: [{ group: magdalene, depth: 33 }],
    russian: [{ group: russian, depth: 68 }],
    augusta: [{ group: augusta, depth: 65 }],
    basilica: [{ group: basilica, depth: 21 }],
    estate: [{ group: estate, depth: 11 }],
    opening: [{ group: opening, depth: 11 }],
    mughrabi: oldCity.mughrabiBlocks.map((group) => ({ group, depth: 14 })),
  };

  const initialView = views.mount;
  const camera = new THREE.PerspectiveCamera(initialView.fov, 1, 0.5, 6200);
  const defaultNear=camera.near;
  camera.position.set(...initialView.position);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...initialView.focus);
  controls.update();
  controls.enablePan = false;
  controls.enableRotate = false;
  controls.minDistance = 24;
  controls.maxDistance = 3100;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dateTags = new Set();
  let setModernCity;
  let cityBuild;
  let pendingStage;
  let activeStage = 'temple';
  let activeYear = dates.temple;
  let lastAnimation;
  let selectedSite;
  let passageMode='route';
  const siteView = 'catalogue';
  let activeView = 'mount';
  let transition = null;
  let frameRequest = 0;
  let detailFrame = 0;
  let settingView = false;
  let movement, inspection;
  let walkRequest,activeWalk,streetRequest;
  const recordStatsFrame = createPerformancePanel(scene, camera, renderer);
  const ui = createViewerUI({
    events,
    views,
    labelSpecs,
    sites: map.sites,
    onYear: (...args)=>{walkRequest=streetRequest=undefined;return selectYear(...args);},
    streetViews:eightOldCityStreets,
    onStreet:focusStreet,
    walks: datedWalks,
    onWalk: startWalk,
    onInspect: id => inspection.show(id),
    onView: name=>{
      if(Object.hasOwn(redeemerViews,name))return goRedeemer(name);
      if(name==='passage-cutaway'||name==='passage-route'||name==='passage-tour'){
        if(!selectedSite)return;
        passageMode=name==='passage-tour'?'tour':name==='passage-cutaway'?'cutaway':'route';
        views[siteView]=map.view(selectedSite,activeYear,passageMode);
        setView(siteView);
        ui.showHeading(yearHeading());
        inspection.show(selectedSite.id);
        return;
      }
      setView(name);
    },
    onFind: (site) => {walkRequest=streetRequest=undefined;return selectYear(site.at(activeYear) ? activeYear : site.steps[0].year, false, site);},
    onRecenter: () => activeWalk?startWalk(activeWalk.walk):Object.hasOwn(redeemerViews,activeView)?goRedeemer(activeView):setView(activeView),
    onSkip: skipTransition,
    onReplay: () => {
      if (lastAnimation?.walking)startWalk(datedWalks.find(w=>w.id===lastAnimation.walkId));
      else if (lastAnimation) animateYear(lastAnimation);
      ui.focusTimeline();
    },
    onLabels: draw,
  });

  let lodFrame=0, lodCollision=false, lastWalkLod=0;
  function lodChanged(near){
    lodCollision ||= near;
    if(lodFrame)return;
    lodFrame=requestAnimationFrame(()=>{
      lodFrame=0;renderer.shadowMap.needsUpdate=true;
      if(lodCollision&&movement?.human)movement.refresh();
      lodCollision=false;draw();
    });
  }
  function draw() {
    if((!transition||(transition.animation.walking&&performance.now()-lastWalkLod>120))&&!pendingStage){
      if(transition?.animation.walking)lastWalkLod=performance.now();
      const selected=inspection?.selectedId??selectedSite?.id;
      map.updateLOD(camera,activeYear,selected,movement?.human||Boolean(transition?.animation.walking),lodChanged,activeYear>=2011?cityOccluded:undefined,()=>(!transition||transition.animation.walking)&&!pendingStage);
      updateHurvaLOD(camera,selected,movement?.human,lodChanged);
    }
    const { changed, pending } = detail.update(camera);
    if (changed) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    inspection.render();
    recordStatsFrame();
    const stageViews = events[activeStage];
    const labelView = activeWalk ? activeWalk.walk.id :
      activeView === siteView || stageViews.views.includes(activeView) ? activeView : stageViews.defaultView;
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
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(pixelBudget / Math.max(1, width * height))),
    );
    renderer.setSize(width, height, false);
    effects.resize(height * renderer.getPixelRatio());
    applyLens(activeWalk?(activeWalk.arrived?activeWalk.walk.endFov??70:70):views[activeView].fov);
    draw();
  }

  function setView(name, defer = false) {
    if(name!=='street-study')streetRequest=undefined;
    if(!defer)walkRequest=undefined;
    if(transition?.animation.walking)settle();
    const wasWalk=Boolean(activeWalk);activeWalk=undefined;
    inspection.clear();
    movement.fly();
    if(wasWalk){camera.near=defaultNear;camera.updateProjectionMatrix();}
    activeView = name;
    if (name !== siteView) { selectedSite = null; passageMode='route'; }
    const view = views[name];
    controls.minDistance=view.minDistance ?? (name===siteView&&passageMode==='cutaway'?2:24);
    ui.showViews(activeStage,Boolean(passages[selectedSite?.id]),selectedSite?.id==='wall-tunnels'&&activeYear>=1996);
    ui.selectView(name===siteView&&passages[selectedSite?.id]?'passage-'+passageMode:name);
    if (!transition && !pendingStage) syncScene(activeStage);
    camera.position.set(...view.position);
    controls.target.set(...view.focus);
    settingView = true;
    controls.update();
    settingView = false;
    applyLens(view.fov);
    if (!defer) draw();
  }

  async function goRedeemer(name){
    // Explicit in-app shortcut, not a depiction of a real lift. Both poses
    // stand on real loaded geometry; human mode is activated automatically.
    if(activeYear<1898||pendingStage)return;
    movement.stop();
    setView(name);
    await movement.walk();
  }

  function showOnly(stageName) {
    for (const [name, group] of Object.entries(chapters)) group.visible = name === stageName;
    temple.enclosures.visible = stageName === 'temple';
  }

  let cityBuildings, cityOccluded;
  function prepareCityscape() {
    if (cityBuild) return cityBuild;
    // Keep unfinished geometry and its detail levels out of the active scene.
    const levels = [];
    const steps = createCityscape(
      createModelBuilder(),
      { add: (...level) => levels.push(level) },
      map.sites.filter((site) => site.at(2026) && site.span < 100 && !site.referenceLocations && (!(site.subsurfaceFrom<=2026)||site.retainClearing) && !(site.mappedFrom<=2026)),
    );
    cityBuild = new Promise((resolve, reject) => {
      function buildBatch() {
        const deadline = performance.now() + 6;
        try {
          do {
            const result = steps.next();
            if (result.done) {
              const { group, setModern } = result.value;
              for (const level of levels) detail.add(...level);
              layers.cityFabric = group;
              setModernCity = setModern;
              cityBuildings = result.value.buildings;
              cityOccluded = result.value.occluded;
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
    }).catch((error) => {
      cityBuild = undefined;
      throw error;
    });
    return cityBuild;
  }

  function syncScene(stageName) {
    const event = events[stageName];
    const cutaway = !transition && activeView === 'foundations' && event.views.includes('foundations');
    const modern = event.layers.includes('modern');
    setModernCity?.(modern);
    setModernTerrain(modern);
    westernWall.wall.visible = !modern;
    platform.visible = activeYear >= -20 && !cutaway;
    map.root.visible = !cutaway;
    map.showPassage(cutaway ? null : selectedSite?.id, activeYear, passageMode);
    historicalWalls.setYear(activeYear);
    historicalWalls.group.visible = !cutaway;
    westernWall.notes.visible = !modern && event.layers.includes('prayerNotes');
    section.visible = cutaway;
    for (const [name, model] of Object.entries(layers)) {
      model.visible =
        event.layers.includes(name) && !(cutaway && (name === 'lateMount' || name === 'cityFabric'));
    }
    if (modern) {
      plaza.visible = false;
      layers.modern.getObjectByName('modern-bridge').visible = activeYear >= 2012;
    }
    // The calendar is finer than the original chapter presets.
    layers.burialCaves.visible = activeYear >= dates.burials;
    setHurvaYear(activeYear);
    layers.hurva.visible = (activeYear >= 1864 && activeYear < 1948) || activeYear >= 2010;
    layers.dormition.visible = activeYear >= 1910;
    layers.augusta.visible = activeYear >= 1910 && (activeYear < 1967 || activeYear >= 1988);
    layers.opening.visible = activeYear === 1925;
    layers.estate.visible = activeYear >= 1918 && activeYear < 1967;
    // The combined static landmark layer is replaced by dated catalogue models.
    layers.landmarks.visible = false;
    dome.aqsa.visible = activeYear >= 715;
    dome.mosqueCrew.group.visible = activeYear === 715;
    laterTempleMount.qibli.visible = activeYear < 1937 || activeYear >= 1943;
    laterTempleMount.setShrineFinish(activeYear < 1545 ? 'medieval' : activeYear < 1964 ? 'ottoman' : 'gold');
    dateTags.clear();
    dateTags.add(stageName);
    if (modern) dateTags.add('modern');
    for (const [layer, tag] of [
      ['burialCaves', 'burials'],
      ['cemetery', 'cemetery'],
      ['magdalene', 'magdalene'],
      ['basilica', 'nations'],
      ['russian', 'russian'],
      ['augusta', 'augusta'],
      ['oldCity', 'quarters'],
      ['mughrabi', 'historicQuarter'],
      ['plaza', 'westernWall'],
      ['lane', 'prayerLane'],
      ['hurva', 'hurva'],
    ]) {
      if (layers[layer].visible) dateTags.add(tag);
    }
    if (layers.opening.visible) dateTags.add('university');
    else if (layers.estate.visible) dateTags.add('cornerstones');
    if (cutaway) {
      dateTags.add('section');
      ui.showHeading({
        date: formatYear(activeYear),
        title: 'Under the platform',
        summary: 'A schematic section through the limestone ridge, fill, and southern vaults',
      });
    } else if (!transition) ui.showHeading(yearHeading());
    const gap = (activeYear >= 135 && activeYear < 691) || (activeYear >= 1015 && activeYear < 1022);
    showOnly(cutaway || gap ? null : event.chapter);
    if (gap || activeYear < dates.burials) dateTags.delete(stageName);
    if (activeYear !== 70) dateTags.delete('destruction');
    destruction.romans.group.visible = !cutaway && activeYear === 70;
    renderer.shadowMap.needsUpdate = true;
  }

  function stopAnimation() {
    if (!transition) return;
    cancelAnimationFrame(frameRequest);
    const wasWalk=transition.animation.walking;transition.animation.reset?.();
    if(wasWalk&&activeWalk){camera.near=.08;camera.updateProjectionMatrix();}
    movement.follow();
    transition = null;
    temple.reset();
    dome.reset();
    effects.group.visible = false;
  }

  function yearHeading() {
    const date = formatYear(activeYear);
    if(activeView==='deirRoof')return {date,title:'Deir es-Sultan rooftop',summary:'Open courtyard above the Armenian St Helena chapel. Follow the public staircase through the two adjacent chapels back to the Holy Sepulchre parvis.'};
    if(activeView==='copticCisternEntrance')return {date,title:'Coptic St Helena chapel entrance',summary:'A distinct public entrance near Station IX. Enter and descend the 51 steps into the echoing ancient cistern.'};
    if(activeView==='copticCisternRoom')return {date,title:'Coptic St Helena cistern',summary:'In-app chamber view. Enter Human mode to explore and hear original reverberating footfalls; the 51 physical stairs lead back to the separate Coptic chapel.'};
    if(activeView==='redeemerTower')return {date,title:'Church of the Redeemer · tower lookout',summary:'In-app fast travel skips the 177 steps to the belfry and the final staircase. Walk within the open arcade, look in every direction, or use the church entrance button to return.'};
    if(activeView==='redeemerEntrance')return {date,title:'Church of the Redeemer · entrance',summary:'Enter the church and tower base on foot. The tower fast-climb button takes you to the real-height viewing arcade (an in-app shortcut, not a lift).'};
    if(activeWalk&&activeWalk.walk.year===activeYear){
      const {walk,arrived}=activeWalk;
      return {date,title:arrived?walk.arrivalTitle:walk.title,summary:arrived?'Walk complete · '+walk.summary:'Walking route · '+walk.summary};
    }
    if(activeYear===2026&&activeView==='street-study' && views['street-study'])return {date,title:views['street-study'].title,summary:'Modern mapped corridor · photo-informed architecture and street furniture'};
    if (activeView === 'cityWalls') {
      const [, title, summary] = wallPeriodAt(activeYear);
      return { date, title, summary: summary + ' · Pale stone: attested stretch; muted stone: proposed route; broken or low masonry: illustrative ruins or surviving remains. Approximate reconstruction.' };
    }
    if (selectedSite)
      return {
        date,
        title: selectedSite.title,
        summary: !selectedSite.at(activeYear)
          ? 'Not shown in this year'
          : selectedSite.referenceLocations ? 'Hosted in '+selectedSite.referenceLocations.findLast(location=>location.year<=activeYear).host+' · location marker, not an independent building'
          : selectedSite.subsurfaceFrom<=activeYear ? 'Below-ground site · surface location marker; model preserved in catalogue'
          : selectedSite.mappedFrom<=activeYear ? 'Modern mapped fabric · location marker for the historic regional study'
          : selectedSite.id==='wilsons-arch'&&activeYear>=2011?'Covered prayer hall · 12.9m archaeologically measured span; walk in from the plaza.':passages[selectedSite.id] ? (passageMode==='tour'?'Walkable metric archaeological exhibit · public Great Bridge and Great Stone highlights, 80m water channel and pool. Not a surveyed modern visitor route.':passages[selectedSite.id].summary+(passageMode==='cutaway'?' · Raised 1:1 illustrative cutaway':' · Schematic surface guide'))
          : ['kathisma', 'sanhedrin', 'solomons-pools'].includes(selectedSite.id)
            ? 'Off-map study placed at the landscape edge'
            : 'Schematic placement · estimated proportions',
      };
    const event = events[activeStage];
    if (activeYear === 715) return { ...mosqueTransition.phaseAt(), date };
    if (activeYear === dates.dome) return { ...shrineTransition.phaseAt(), date };
    if (activeYear === dates[activeStage]) return { ...event, date };
    const changed = map.sites.filter((site) => site.steps.some((step) => step.year === activeYear));
    return {
      date,
      title: changed[0]?.title ?? 'Jerusalem Through Time',
      summary:
        changed.length > 1
          ? changed.length + ' sites change this year'
          : changed.length
            ? 'Landmark change · illustrative reconstruction'
            : 'Historical reconstruction · approximate dates and locations',
    };
  }

  function settle() {
    stopAnimation();
    if (activeStage === 'destruction') destruction.romans.update(1, 0, false);
    ui.showStatus();
    ui.setPlaying(false, Boolean(lastAnimation) && !motionPreference.matches,activeWalk?.walk.id);
    ui.showEvent(activeStage, yearHeading());
    ui.showViews(activeStage,Boolean(passages[selectedSite?.id]),selectedSite?.id==='wall-tunnels'&&activeYear>=1996);
    ui.selectView(activeWalk?.walk.id??(activeView===siteView&&passages[selectedSite?.id]?'passage-'+passageMode:activeView));
    syncScene(activeStage);
    movement.refresh();
    draw();
  }

  function playFrame(now) {
    if (!transition) return;
    const state = transition;
    state.start ??= now;
    const t = Math.min((now - state.start) / 1000, state.duration);
    const { animation } = state;
    const phase = animation.phaseAt?.(t);
    if (phase && phase !== state.phase) {
      ui.showHeading(phase);
      state.phase = phase;
    }
    animation.animate(t, {
      from: state.from,
      temple,
      destruction,
      dome,
      effects,
      showOnly,
    });
    if(!animation.walking){
      if (!state.frame) movement.refresh();
      else movement.follow();
    }
    if(transition!==state)return;
    if (t >= state.duration) {
      if(animation.walking&&activeWalk)activeWalk.arrived=true;
      settle();
      return;
    }
    if (state.frame++ % 5 === 0) renderer.shadowMap.needsUpdate = true;
    draw();
    frameRequest = requestAnimationFrame(playFrame);
  }

  function animateYear(animation) {
    stopAnimation();
    inspection.clear();
    lastAnimation = animation;
    if (!animation || motionPreference.matches) {
      settle();
      return;
    }
    if (activeStage === 'dome') scene.add(effects.group);
    if (activeStage === 'temple' || activeStage === 'destruction') herodianFrame.add(effects.group);
    const phase = animation.phaseAt?.(0) ?? yearHeading();
    transition = {
      to: activeStage,
      from: activeStage === 'destruction' ? 'temple' : undefined,
      start: null,
      frame: 0,
      duration: animation.duration,
      phase,
      animation,
    };
    syncScene(activeStage);
    ui.showStatus();
    ui.showEvent(activeStage, phase);
    ui.showViews(activeStage,Boolean(passages[selectedSite?.id]),selectedSite?.id==='wall-tunnels'&&activeYear>=1996);
    ui.selectView(activeWalk?.walk.id??(activeView===siteView&&passages[selectedSite?.id]?'passage-'+passageMode:activeView));
    ui.setPlaying(true,false,animation.walkId);
    frameRequest = requestAnimationFrame(playFrame);
  }

  async function focusStreet(id){
    const view=eightStreetView(id);if(!view)return;
    const request={id};streetRequest=request;walkRequest=undefined;
    if(activeYear!==2026||pendingStage)await selectYear(2026,false);
    if(streetRequest!==request||pendingStage||activeYear!==2026)return;
    if(transition)settle();
    selectedSite=null;views['street-study']=view;
    setView('street-study');ui.showHeading(yearHeading());
  }

  async function startWalk(walk) {
    if(!walk)return;
    const request={walk};walkRequest=request;streetRequest=undefined;
    if(motionPreference.matches){ui.showStatus('Walking animations are disabled by your reduced-motion preference.');return;}
    stopAnimation();movement.fly();movement.stop();
    if(activeYear!==walk.year||pendingStage)await selectYear(walk.year,false);
    if(walkRequest!==request||pendingStage||activeYear!==walk.year)return;
    selectedSite=null;passageMode='route';activeView=events[activeStage].defaultView;
    syncScene(activeStage);
    scene.updateMatrixWorld(true);
    const supports=findWalkSupports(scene,walk);
    if(!supports.length){ui.showStatus('Could not locate the walking surfaces.');return;}
    activeWalk={walk,arrived:false};
    const animation=createWalkAnimation(walk,{camera,controls,supports,scene,applyLens,
      onError:()=>{settle();ui.showStatus('The walking route is interrupted at this location.');}});
    animation.walkId=walk.id;
    animateYear(animation);
  }

  function combine(targets, special) {
    if (!targets.length) return special;
    const rise = createLandmarkTransition(targets);
    if (!special) return rise;
    return {
      duration: Math.max(rise.duration, special.duration),
      phaseAt: special.phaseAt,
      animate(t, context) {
        rise.animate(Math.min(t, rise.duration));
        special.animate(Math.min(t, special.duration), context);
      },
      reset: rise.reset,
    };
  }

  async function selectYear(year, play = false, focus = null, initial = false) {
    if (activeView === 'cityWalls' && !focus) play = false;
    if (!initial && !pendingStage && year === activeYear && !play && !focus) {
      ui.showYear(activeYear);
      return;
    }
    stopAnimation();
    if(activeWalk){activeWalk=undefined;camera.near=defaultNear;camera.updateProjectionMatrix();}
    const request = { year };
    ui.showStatus();
    pendingStage = request;
    ui.showYear(year);
    ui.setPlaying(false);
    const to = stageAt(year);
    const needsCity = events[to].layers.includes('cityFabric') && !layers.cityFabric;
    let loading = false;
    const message = 'Preparing ' + formatYear(year);
    const timer = setTimeout(() => {
      loading = true;
      if (pendingStage === request) ui.showStatus(message + '…');
    }, 180);
    function progress(done, total) {
      if (loading && pendingStage === request && (done % 10 === 0 || done === total))
        ui.showStatus(message + ' · ' + done + ' of ' + total + ' models');
    }
    try {
      const [commit] = await Promise.all([
        map.prepare(year, () => pendingStage !== request, play, progress),
        focus ? map.preparePassage(focus.id) : null,
        needsCity ? prepareCityscape() : null,
        year >= dates.burials ? prepareCemetery() : null,
        year >= dates.russian ? prepareRussian() : null,
        year >= 1910 ? prepareDormition() : null,
        (year >= 1864 && year < 1948) || year >= 2010 ? prepareHurva() : null,
        year === dates.modern ? prepareWaterTower() : null,
        year >= dates.magdalene ? prepareMagdalene() : null,
        year >= dates.nations ? prepareBasilica() : null,
        year >= dates.cornerstones && year < 1967 ? prepareScopus() : null,
        year >= dates.augusta && (year < 1967 || year >= 1988) ? prepareAugusta() : null,
      ]);
      if (pendingStage !== request) return;
      // Construct the modern layer before committing the year. A failed build
      // must leave the current map and its date intact so a retry can succeed.
      if (events[to].layers.includes('modern') && !layers.modern) {
        const modern = await createModernJerusalem(createModelBuilder(),undefined,detail);
        if (pendingStage !== request) return;
        modern.userData.landmark = 'western-plaza';
        modern.visible = false;
        scene.add(modern);
        layers.modern = modern;
      }
      const previous = activeYear;
      const oldLayers = new Set(Object.keys(layers).filter((key) => layers[key].visible));
      const targets = commit();
      activeYear = year;
      activeStage = to;
      if(activeView==='street-study'&&year!==2026&&!focus)setView(events[to].defaultView,true);
      const special = play ? transitions[year] : null;
      if (focus || (play && !movement.human)) {
        const changed = map.sites.find((site) => site.steps.some((s) => s.year === year));
        selectedSite = focus ?? (dates[to] === year || year === 715 ? null : changed);
        const view = selectedSite ? siteView : year === 715 ? 'mosque' : events[to].defaultView;
        passageMode=focus?.id==='wall-tunnels'&&year>=1996?'tour':focus&&passages[focus.id]?'cutaway':'route';
        if (selectedSite) views[siteView] = map.view(selectedSite, year,passageMode);
        setView(view, true);
      }
      syncScene(to);
      for (const [key, entries] of Object.entries(introductions)) {
        const added = play ? layerYears[key]?.includes(year) : !oldLayers.has(key);
        if (layers[key].visible && added) targets.push(...entries);
      }
      if (!play && year >= -18 && year < 70 && (previous < -18 || previous >= 70)) {
        targets.push({ group: temple.group, depth: 56 }, { group: temple.enclosures, depth: 24 });
      }
      if (
        !special &&
        year >= 691 &&
        (play ? [1022, 1545, 1964].includes(year) : previous < 691 || (previous >= 1015 && previous < 1022))
      )
        targets.push({ group: year >= 1301 ? laterTempleMount.group : dome.group, depth: 44 });
      else if (
        !special &&
        year >= 715 &&
        (play
          ? [775, 1033, 1345, 1943].includes(year)
          : previous < 715 || (previous >= 1937 && previous < 1943))
      )
        targets.push({ group: year >= 1301 ? laterTempleMount.qibli : dome.aqsa, depth: 22 });
      if (year >= -20 && (play ? year === -20 : previous < -20)) targets.push({ group: platform, depth: 27 });
      if (layers.cityFabric?.visible && (play ? year === 1886 : !oldLayers.has('cityFabric')))
        targets.push({ group: cityBuildings, depth: 18 });
      if (
        play &&
        !targets.length &&
        !special &&
        ['western-wall', 'western-arcade'].includes(selectedSite?.id)
      ) {
        targets.push({ group: platform, depth: 6 });
      }
      const animation = initial ? null : combine(targets, special);
      animateYear(animation);
      pendingStage = undefined;
      if (focus) inspection.show(focus.id);
      else if (play) inspection.showEvent(year);
      if (!transition) draw();
    } catch (error) {
      if (pendingStage !== request) return;
      pendingStage = undefined;
      if (initial) throw error;
      console.error(error);
      ui.showYear(activeYear);
      settle();
      ui.showStatus('Could not prepare this year. Select it again to retry.');
    } finally {
      clearTimeout(timer);
    }
  }

  function skipTransition() {
    if (!transition) return;
    settle();
    ui.focusTimeline();
  }

  movement = bindMovement(controls, scene, draw);
  // A nested building takes precedence over the surrounding compound.
  for (const [group, id] of [
    [platform, 'temple-mount'], [westernWall.wall, 'western-wall'], [westernWall.notes, 'western-wall'], [section, 'temple-mount'],
    [temple.group, 'second-temple'], [temple.enclosures, 'second-temple'], [destruction.group, 'second-temple'],
    [dome.group, 'dome-of-the-rock'], [dome.aqsa, 'al-aqsa'],
    [laterTempleMount.group, 'temple-mount'], [laterTempleMount.qibli, 'al-aqsa'],
    [hurva, 'hurva'], [dormition, 'dormition'], [scopus, 'scopus-water-tower'],
    [cemetery, 'olives-cemetery'], [burialCaves, 'olives-cemetery'],
    [russian, 'russian-ascension'], [augusta, 'augusta-victoria'],
    [magdalene, 'mary-magdalene'], [basilica, 'all-nations'],
    [opening, 'hebrew-university'], [estate, 'hebrew-university'],
    [plaza, 'western-plaza'], [oldCity.lane, 'western-wall'], [oldCity.mughrabi, 'mughrabi-quarter'],
  ]) group.userData.landmark = id;
  inspection = bindInspection({
    scene, camera, renderer, map, year: () => activeYear, draw,
  });
  const cancelWalk=()=>{walkRequest=undefined;if(transition?.animation.walking)settle();};
  renderer.domElement.addEventListener('pointerdown',cancelWalk,true);
  renderer.domElement.addEventListener('wheel',cancelWalk,true);
  document.querySelector('#movement-mode').addEventListener('click',cancelWalk,true);
  document.addEventListener('keydown',event=>{if(['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape'].includes(event.code))cancelWalk();},true);
  const rotate = {
    ArrowLeft: [0.12, 0],
    ArrowRight: [-0.12, 0],
    ArrowUp: [0, 0.12],
    ArrowDown: [0, -0.12],
  };
  renderer.domElement.addEventListener('keydown', (event) => {
    if (Object.hasOwn(rotate, event.key)) {
      event.preventDefault();
      movement.look(...rotate[event.key]);
    } else if (['+', '=', '-'].includes(event.key)) {
      event.preventDefault();
      if (movement.human) return;
      if (event.key === '-') controls.dollyOut(0.89);
      else controls.dollyIn(0.89);
    }
  });
  controls.addEventListener('change', () => {
    if (!movement.human && !transition && !settingView) draw();
  });
  motionPreference.addEventListener('change', (event) => {
    if (event.matches && transition) settle();
    else if (!transition && !pendingStage) ui.setPlaying(false, Boolean(lastAnimation) && !event.matches);
  });
  window.addEventListener('resize', resize);
  syncScene(activeStage);
  resize();
  await selectYear(activeYear, false, null, true);
}
