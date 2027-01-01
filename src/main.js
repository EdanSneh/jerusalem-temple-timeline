const stage = document.querySelector('#stage');
const status = document.querySelector('#status');

try {
  const { setupHistoricalNotes } = await import('./core/notes.js');
  setupHistoricalNotes();
  const { buildViewer } = await import('./viewer.js?v=3');
  await buildViewer(stage);
  document.querySelector('footer').hidden = false;
  status.hidden = true;
} catch (error) {
  console.error(error);
  status.hidden = false;
  status.textContent = 'The map could not start. ' + error.message;
  const retry = document.createElement('button');
  retry.textContent = 'Retry';
  retry.onclick = () => {
    const url = new URL(location.href);
    url.searchParams.set('retry', Date.now());
    location.replace(url);
  };
  status.append(retry);
}
