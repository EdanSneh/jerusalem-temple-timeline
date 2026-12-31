export function setupHistoricalNotes() {
  const dialog = document.querySelector('#notes');
  const opener = document.querySelector('#show-notes');
  const navigation = document.querySelector('#notes-periods');
  const content = document.querySelector('#notes-content');
  const panels = Array.from(content.querySelectorAll('[data-period]'));

  const tabs = panels.map((panel, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = `notes-tab-${index}`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    panel.tabIndex = 0;

    const period = document.createElement('span');
    period.className = 'notes-period';
    period.textContent = panel.dataset.period;
    const topic = document.createElement('span');
    topic.className = 'notes-topic';
    topic.textContent = panel.querySelector('h3').textContent;
    button.append(period, topic);
    button.addEventListener('click', () => select(index));
    return button;
  });
  navigation.replaceChildren(...tabs);

  let selected = 0;
  function select(index) {
    selected = index;
    tabs.forEach((button, i) => {
      const active = i === index;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
    content.scrollTop = 0;
  }

  navigation.addEventListener('keydown', event => {
    let next;
    switch (event.key) {
      case 'ArrowDown': next = (selected + 1) % tabs.length; break;
      case 'ArrowUp': next = (selected - 1 + tabs.length) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    select(next);
    tabs[next].focus();
  });

  dialog.addEventListener('close', () => opener.focus());
  opener.addEventListener('click', () => {
    const event = document.body.dataset.event ?? 'temple';
    const index = panels.findIndex(panel => panel.id === `notes-${event}`);
    select(Math.max(index, 0));
    dialog.showModal();
    tabs[selected].focus();
  });
}
