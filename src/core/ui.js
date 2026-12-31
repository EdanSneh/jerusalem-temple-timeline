import { Vector3 } from 'three';

export function createViewerUI({ events, views, labelSpecs, onEvent, onView, onRecenter, onSkip, onReplay, onLabels }) {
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
  const eventNames = Object.keys(events);
  slider.max = String(eventNames.length - 1);
  slider.disabled = false;
  const ticks = eventNames.map(name => {
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    const { tick, title, date } = events[name];
    button.title = `${date} · ${title}`;
    button.setAttribute('aria-label', button.title);
    const year = document.createElement('span');
    year.textContent = tick;
    button.appendChild(year);
    button.onclick = () => {
      slider.focus({ preventScroll: true });
      onEvent(name);
    };
    return button;
  });
  stops.replaceChildren(...ticks);
  const skip = document.querySelector('#skip');
  const title = document.querySelector('#stage-title');
  const eraText = document.querySelector('#era');
  const summary = document.querySelector('#stage-summary');
  const point = new Vector3();

  const labels = labelSpecs.map(([name, p, stageName, modes]) => {
    const element = document.createElement('span');
    element.className = 'label';
    element.textContent = name;
    labelContainer.appendChild(element);
    return { element, point: new Vector3(...p), stageName, modes };
  });

  function drawLabels(camera, tags, activeView, playing) {
    const labelsEnabled = labelToggle.getAttribute('aria-pressed') === 'true';
    for (const { element, point: anchor, stageName, modes } of labels) {
      point.copy(anchor).project(camera);
      const canShow = !playing && labelsEnabled &&
        (stageName === null || tags.has(stageName)) && modes.includes(activeView) &&
        point.z > -1 && point.z < 1 && Math.abs(point.x) < 0.87 && point.y < 0.65 && point.y > -0.66;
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

  function selectTick(index) {
    const { date, title } = events[eventNames[index]];
    slider.value = String(index);
    slider.setAttribute('aria-valuetext', `${date} · ${title}`);
    timeline.style.setProperty('--progress', `${100 * index / (ticks.length - 1)}%`);
    ticks.forEach((button, i) => {
      button.toggleAttribute('data-current', i === index);
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  }

  function showEvent(name, phase = events[name]) {
    document.body.dataset.event = name;
    mapCredit.hidden = !events[name].layers.includes('lateMount');
    showHeading(phase);
    selectTick(eventNames.indexOf(name));
  }

  function showViews(name) {
    viewControls.replaceChildren(...events[name].views.map(name => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.view = name;
      button.textContent = views[name].title;
      button.setAttribute('aria-pressed', 'false');
      return button;
    }));
  }

  function selectView(name) {
    document.body.dataset.view = name;
    for (const button of viewControls.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.view === name));
    }
  }

  function setPlaying(playing, canReplay = false) {
    skip.hidden = !playing;
    replay.hidden = playing || !canReplay;
  }

  recenter.disabled = false;
  recenter.onclick = onRecenter;
  skip.onclick = onSkip;
  replay.onclick = onReplay;
  labelToggle.onclick = () => {
    labelToggle.setAttribute('aria-pressed', String(labelToggle.getAttribute('aria-pressed') !== 'true'));
    onLabels();
  };
  slider.oninput = () => selectTick(slider.valueAsNumber);
  slider.onchange = () => onEvent(eventNames[slider.valueAsNumber]);
  viewControls.onclick = event => {
    const button = event.target.closest('button[data-view]');
    if (button) onView(button.dataset.view);
  };

  function showStatus(message = '') {
    status.textContent = message;
    status.hidden = !message;
  }

  return { drawLabels, showHeading, showEvent, showViews, selectView, setPlaying, showStatus, focusTimeline: () => slider.focus() };
}
