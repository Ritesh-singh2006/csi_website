// Loads JSON from data/ relative to this file (works at any base path).
// Validation is minimal here: a missing or malformed file shows a visible
// error on the page instead of a blank section.
const base = new URL('../', import.meta.url);

async function loadJSON(name) {
  const res = await fetch(new URL('data/' + name, base));
  if (!res.ok) throw new Error(name + ' ' + res.status);
  return res.json();
}

function showDataError(name, err) {
  const box = document.querySelector('[data-error]') || document.querySelector('main');
  if (!box) return;
  const p = document.createElement('p');
  p.className = 'data-error';
  p.setAttribute('role', 'alert');
  p.textContent = 'Could not load ' + name + '. Please refresh, or contact csidbit@gmail.com.';
  box.prepend(p);
  console.error('[data]', name, err);
}

async function loadSite() {
  try {
    return await loadJSON('site.json');
  } catch (err) {
    showDataError('site.json', err);
    return null;
  }
}

export { loadJSON, loadSite, showDataError };