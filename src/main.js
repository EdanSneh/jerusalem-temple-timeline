import { setupHistoricalNotes } from './core/notes.js';

const stage = document.querySelector('#stage');
const status = document.querySelector('#status');
setupHistoricalNotes();

try {
  const { buildViewer } = await import('./viewer.js');
  await buildViewer(stage);
  status.hidden = true;
} catch (error) {
  console.error(error);
  status.textContent = 'The 3D view could not start. Use an HTTP server and check access to the Three.js CDN and WebGL 2.';
}
