import { assetURL } from './asset-url.js';
import { periods, periodAt, periodTrack, flagsAt } from './periods.js';
import { wallPeriods, wallPeriodAt } from '../data/city-walls.js';
import { Vector3 } from 'three';
import { chapters, startYear, endYear, ordinal, yearAt, formatYear, bindYearSlider } from './calendar.js';

export function createViewerUI({
  events,
  views,
  labelSpecs,
  sites,
  onYear,
  onFind,
  onInspect,
  onView,
  onRecenter,
  onSkip,
  onReplay,
  onLabels,
  walks = [],
  onWalk,
  streetViews=[],
  onStreet,
}) {
  const labelContainer = document.querySelector('#labels');
  const status = document.querySelector('#status');
  const labelToggle = document.querySelector('#label-toggle');
  const recenter = document.querySelector('#recenter');
  const viewControls = document.querySelector('#views');
  const timeline = document.querySelector('#timeline');
  const mapCredit = document.querySelector('#map-credit');
  const slider = document.querySelector('#timeline-slider');
  const stops = document.querySelector('#timeline-stops');
  const replay = document.querySelector('#replay');
  const yearLabel = document.querySelector('#year-label');
  const finder = document.querySelector('#find-site');
  const count = document.querySelector('#map-count');
  const previous = document.querySelector('#prev-year');
  const next = document.querySelector('#next-year');
  const earlier = document.querySelector('#previous-event');
  const later = document.querySelector('#next-event');
  const dates = new Map();
  for (const site of sites) {
    for (const { year } of site.steps) {
      if (!dates.has(year)) dates.set(year, new Set());
      dates.get(year).add(site);
    }
  }
  const wallPicker = document.createElement('select');
  wallPicker.hidden = true;
  wallPicker.setAttribute('aria-label', 'City wall period');
  for (const [year, heading] of wallPeriods) wallPicker.add(new Option(formatYear(year) + ' · ' + heading, year));
  wallPicker.onchange = () => onYear(Number(wallPicker.value));
  const titles = new Map(Object.entries(chapters).map(([name, year]) => [year, events[name].title]));
  titles.set(691, 'Dome of the Rock');
  titles.set(715, 'Al-Aqsa Mosque');
  const years = [...new Set([...dates.keys(), ...titles.keys()])].sort((a, b) => a - b);
  const ticks = years.map((year) => {
    const changed = [...(dates.get(year) ?? [])];
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.year = year;
    const heading = titles.get(year) ?? changed[0].title;
    button.textContent =
      formatYear(year) +
      ' · ' +
      heading +
      (!titles.has(year) && changed.length > 1 ? ' +' + (changed.length - 1) : '');
    button.title = changed.map((site) => site.title).join(' · ') || heading;
    button.onclick = () => {
      slider.focus({ preventScroll: true });
      onYear(year, true);
    };
    return button;
  });
  const walkTicks=walks.map(walk=>{
    const button=document.createElement('button');
    button.type='button';button.dataset.walk=walk.id;
    button.textContent=formatYear(walk.year)+' · '+walk.title;
    button.title=walk.summary;
    button.onclick=()=>{slider.focus({preventScroll:true});onWalk(walk);};
    return button;
  });
  stops.replaceChildren(...ticks,...walkTicks);
  finder.add(new Option('Find a landmark…', ''));
  for (const site of [...sites].sort((a, b) => a.title.localeCompare(b.title))) {
    finder.add(new Option(site.title, site.id));
  }
  if(streetViews.length){
    const group=document.createElement('optgroup');group.label='Modern Old City streets';
    for(const s of streetViews)group.append(new Option(s.name,'street:'+s.id));
    finder.append(group);
  }
  finder.onchange = () => {
    if(finder.value.startsWith('street:')){
      const id=finder.value.slice(7);finder.value='';slider.focus({preventScroll:true});onStreet?.(id);return;
    }
    const site = sites.find((site) => site.id === finder.value);
    if (site) {
      slider.focus({ preventScroll: true });
      onFind(site);
    }
    finder.value = '';
  };
  const picker = document.querySelector('#period-picker');
  const rule = document.querySelector('#rule');
  const insignia = document.querySelector('#insignia');
  const ruler = document.querySelector('#ruler');
  const ruleDates = document.querySelector('#rule-dates');
  slider.style.setProperty('--periods', periodTrack);
  for (const period of periods) {
    picker.add(new Option(formatYear(period.start) + ' · ' + period.name, period.start));
  }
  picker.onchange = () => onYear(Number(picker.value));

  let displayed, flagKey;
  function showPeriod(year) {
    const period = periodAt(year);
    const flags = flagsAt(year);
    slider.setAttribute('aria-valuetext', formatYear(year) + ', ' + period.name + ', ' + period.dates);
    if (displayed === period && flagKey === flags.join()) return;
    displayed = period;
    flagKey = flags.join();
    picker.value = period.start;
    document.body.style.setProperty('--period', period.color);
    rule.hidden = false;
    ruler.textContent = period.name;
    ruleDates.textContent = period.dates + (flags.length ? '' : ' · Illustrative symbol');
    insignia.replaceChildren(...flags.map(name => {
      const flag = new Image();
      flag.src = assetURL('../data/flags/' + name.replaceAll(' ', '-') + '.svg', import.meta.url);
      flag.alt = name + ' flag';
      return flag;
    }));
    if (!flags.length) insignia.textContent = period.name[0];
  }

  let committed;
  function preview(year) {
    const value = ordinal(year);
    yearLabel.value = formatYear(year);
    slider.value = value;
    rule.toggleAttribute('data-preview', year !== committed);
    showPeriod(year);
    previous.disabled = year === startYear;
    next.disabled = year === endYear;
    if (year !== committed) count.textContent = 'Release to update the map';
  }
  function showYear(year) {
    committed = year;
    wallPicker.value = wallPeriodAt(year)[0];
    preview(year);
    count.textContent = sites.filter((site) => site.at(year)).length + ' sites · approximate locations';
    earlier.disabled = year <= years[0];
    later.disabled = year >= years.at(-1);
    const nearest = years.reduce(
      (best, y, i) => (Math.abs(y - year) < Math.abs(years[best] - year) ? i : best),
      0,
    );
    ticks.forEach((tick, i) => {
      tick.toggleAttribute('data-current', years[i] === year);
      tick.tabIndex = i === nearest ? 0 : -1;
    });
    centerTick(ticks[nearest]);
  }
  function centerTick(tick) {
    if (tick)
      stops.scrollLeft = tick.offsetLeft - stops.offsetLeft - (stops.clientWidth - tick.offsetWidth) / 2;
  }
  // Center again once the hidden startup controls have a width, and on resize.
  new ResizeObserver(() => centerTick(ticks.find((tick) => tick.tabIndex === 0))).observe(stops);
  earlier.onclick = () =>
    onYear(
      years.findLast((y) => y < committed),
      true,
    );
  later.onclick = () =>
    onYear(
      years.find((y) => y > committed),
      true,
    );
  previous.onclick = () => onYear(yearAt(ordinal(committed) - 1));
  next.onclick = () => onYear(yearAt(ordinal(committed) + 1));
  const skip = document.querySelector('#skip');
  const title = document.querySelector('#stage-title');
  const eraText = document.querySelector('#era');
  const summary = document.querySelector('#stage-summary');
  const point = new Vector3();

  const labels = labelSpecs.map(([name, p, stageName, modes, id]) => {
    const element = document.createElement(id ? 'button' : 'span');
    if (id) {
      element.type = 'button';
      element.dataset.site = id;
      element.onclick = () => onInspect(id);
    }
    element.className = 'label';
    element.textContent = name;
    labelContainer.appendChild(element);
    return { element, point: new Vector3(...p), stageName, modes };
  });

  function drawLabels(camera, tags, activeView, playing) {
    const labelsEnabled = labelToggle.getAttribute('aria-pressed') === 'true';
    for (const { element, point: anchor, stageName, modes } of labels) {
      point.copy(anchor).project(camera);
      const canShow =
        !playing &&
        labelsEnabled &&
        (stageName === null || tags.has(stageName)) &&
        modes.includes(activeView) &&
        point.z > -1 &&
        point.z < 1 &&
        Math.abs(point.x) < 0.87 &&
        point.y < 0.65 &&
        point.y > -0.66;
      element.hidden = !canShow;
      if (canShow) {
        element.style.left = `${(point.x + 1) * 50}%`;
        element.style.top = `${(1 - point.y) * 50}%`;
      }
    }
  }

  function showHeading({ title: heading, date, summary: description }) {
    title.textContent = heading;
    eraText.textContent = `Jerusalem · ${date}`;
    summary.textContent = description;
  }

  function showEvent(name, phase = events[name]) {
    document.body.dataset.event = name;
    mapCredit.hidden = !events[name].layers.includes('lateMount');
    showHeading(phase);
  }

  function showViews(name,passage=false,publicTour=false) {
    viewControls.replaceChildren(
      ...[...events[name].views,...(passage?['passage-cutaway','passage-route']:[]),...(publicTour?['passage-tour']:[])].map((name) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.view = name;
        button.textContent = name==='passage-tour'?'Explore public tunnel tour':name==='passage-cutaway'?'3D passage cutaway':name==='passage-route'?'Route overview':views[name].title;
        button.setAttribute('aria-pressed', 'false');
        if(name==='copticCisternRoom')button.title='In-app direct chamber view; the 51-step entrance is a separate walkable route.';
        if(name==='redeemerTower')button.title='In-app fast travel up to the 40 m public viewing arcade; actual access is by stairs.';
        if(name==='redeemerEntrance')button.title='In-app return to the walkable church entrance.';
        return button;
      }),
      ...(name==='modern'?walks.map(walk=>{
        const button=document.createElement('button');button.type='button';
        button.dataset.walk=walk.id;button.textContent=walk.quickTitle??walk.title;
        button.title=walk.summary;return button;
      }):[]),
      wallPicker,
    );
  }

  function selectView(name) {
    document.body.dataset.view = name;
    wallPicker.hidden = name !== 'cityWalls';
    walkTicks.forEach(tick=>tick.toggleAttribute('data-current',tick.dataset.walk===name));
    for (const button of viewControls.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String((button.dataset.view??button.dataset.walk) === name));
    }
  }

  function setPlaying(playing, canReplay = false, walkId = null) {
    skip.hidden = !playing;
    replay.hidden = playing || !canReplay;
    walkTicks.forEach(tick=>tick.toggleAttribute('data-current',Boolean(walkId)&&tick.dataset.walk===walkId));
    if(playing&&walkId)for(const button of viewControls.querySelectorAll('button[data-view],button[data-walk]')){
      button.setAttribute('aria-pressed',String(button.dataset.walk===walkId));
    }
    centerTick(walkId?walkTicks.find(tick=>tick.dataset.walk===walkId):ticks.find((tick) => tick.tabIndex === 0));
  }

  recenter.disabled = false;
  recenter.onclick = onRecenter;
  skip.onclick = onSkip;
  replay.onclick = onReplay;
  labelToggle.onclick = () => {
    labelToggle.setAttribute('aria-pressed', String(labelToggle.getAttribute('aria-pressed') !== 'true'));
    onLabels();
  };
  bindYearSlider(
    slider,
    (year) => {
      if (year === committed) showYear(year);
      else preview(year);
    },
    onYear,
  );
  slider.onpointercancel = () => showYear(committed);
  viewControls.onclick = (event) => {
    const button = event.target.closest('button[data-view],button[data-walk]');
    if(button?.dataset.walk){const walk=walks.find(w=>w.id===button.dataset.walk);if(walk)onWalk(walk);}
    else if(button)onView(button.dataset.view);
  };

  function showStatus(message = '') {
    status.textContent = message;
    status.hidden = !message;
  }

  return {
    showYear,
    drawLabels,
    showHeading,
    showEvent,
    showViews,
    selectView,
    setPlaying,
    showStatus,
    focusTimeline: () => slider.focus(),
  };
}
