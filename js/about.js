import { include } from './include.js';
import { loadSite, showDataError } from './data.js';

async function init() {
  const site = await loadSite();
  await include(site);

  if (!site) {
    showDataError('site.json', new Error('site.json not loaded'));
    return;
  }

  const fc = site.facultyCoordinator;
  if (fc) {
    document.getElementById('fc-name').textContent = fc.name || '';
    document.getElementById('fc-title').textContent = fc.title || '';
  }
  if (site.email) {
    const mail = document.getElementById('ab-mail');
    mail.href = 'mailto:' + site.email;
    mail.textContent = site.email;
  }
}

init();