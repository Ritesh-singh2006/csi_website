import { include } from './include.js';
import { loadJSON, loadSite, showDataError } from './data.js';

const $ = (sel) => document.querySelector(sel);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function startYear(key) {
  return parseInt(key, 10) || 0;
}

function photoSrc(photo) {
  if (!photo) return null;
  // Legacy entries may omit the extension; try .webp.
  return /\.\w+$/.test(photo) ? photo : photo + '.webp';
}

function placeholder() {
  return el('div', 'tm-ph', 'Photo to come');
}

function photoBox(member) {
  const src = photoSrc(member.photo);
  if (!src) return placeholder();
  const img = el('img', 'tm-photo');
  img.src = src;
  img.alt = member.name;
  img.loading = 'lazy';
  img.onerror = () => img.replaceWith(placeholder());
  return img;
}

function card(m) {
  const li = el('li', 'tm-card');
  const fig = el('figure', null);
  fig.style.margin = '0';
  fig.append(photoBox(m));
  li.append(fig);
  li.append(el('p', 'tm-name', m.name));
  li.append(el('p', 'tm-role', [m.role, m.class].filter(Boolean).join(' · ')));
  const links = linkRow(m);
  if (links.childNodes.length) li.append(links);
  return li;
}

function linkRow(m) {
  const links = el('p', 'tm-links');
  if (m.linkedin) { const a = el('a', null, 'LinkedIn'); a.href = m.linkedin; a.rel = 'noopener'; links.append(a); }
  if (m.github) { const a = el('a', null, 'GitHub'); a.href = m.github; a.rel = 'noopener'; links.append(a); }
  return links;
}

// Used when a whole group has no photos: a printed list reads better than empty boxes.
function masthead(members) {
  const dl = el('dl', 'tm-mast');
  members.forEach((m) => {
    const row = el('div', 'tm-ent');
    const name = el('dd', null, m.name);
    const links = linkRow(m);
    if (links.childNodes.length) name.append(links);
    row.append(el('dt', null, [m.role, m.class].filter(Boolean).join(' · ')), name);
    dl.append(row);
  });
  return dl;
}

function list(members) {
  if (!members.some((m) => m.photo)) return masthead(members);
  const ul = el('ul', 'tm-grid');
  members.forEach((m) => ul.append(card(m)));
  return ul;
}

// One page of the album: handwritten heading, then the photos (or the typed list).
function albumPage(title, year, members) {
  const page = el('section', 'tm-page');
  const h = el('h2', 'tm-sub', title);
  h.dataset.year = year.replace('-', '\u2013');
  page.append(h, list(members));
  return page;
}

function renderYear(key, data) {
  const panel = $('#tm-panel');
  const y = data[key];
  const kids = [];
  if (y.note && !(y.core || []).length && !(y.junior || []).length) {
    kids.push(el('p', 'tm-note', y.note));
  } else {
    const year = y.label || key;
    if ((y.core || []).length) kids.push(albumPage('Core team', year, y.core));
    if ((y.junior || []).length) kids.push(albumPage('Junior core team', year, y.junior));
    if (!kids.length) kids.push(el('p', 'tm-note', 'No members listed for this year.'));
  }
  panel.replaceChildren(...kids);
}

function select(key, data) {
  document.querySelectorAll('.tm-tab').forEach((t) => {
    const on = t.dataset.year === key;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  renderYear(key, data);
  $('#tm-panel').setAttribute('aria-labelledby', 'tab-' + key);
  if (location.hash.slice(1) !== key) history.replaceState(null, '', '#' + key);
}

function buildTabs(data, keys) {
  const tabs = $('#tm-tabs');
  keys.forEach((k) => {
    const b = el('button', 'tm-tab', data[k].label || k);
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.dataset.year = k;
    b.id = 'tab-' + k;
    b.setAttribute('aria-controls', 'tm-panel');
    b.addEventListener('click', () => select(k, data));
    tabs.append(b);
  });
  tabs.addEventListener('keydown', (e) => {
    const list = [...tabs.querySelectorAll('.tm-tab')];
    const i = list.indexOf(document.activeElement);
    if (i < 0) return;
    let j = null;
    if (e.key === 'ArrowRight') j = (i + 1) % list.length;
    if (e.key === 'ArrowLeft') j = (i - 1 + list.length) % list.length;
    if (j === null) return;
    e.preventDefault();
    list[j].focus();
    select(list[j].dataset.year, data);
  });
}

async function init() {
  const site = await loadSite();
  await include(site);

  let data;
  try {
    data = await loadJSON('teams.json');
  } catch (err) {
    showDataError('teams.json', err);
    return;
  }

  const keys = Object.keys(data).sort((a, b) => startYear(b) - startYear(a));
  buildTabs(data, keys);

  const fromHash = location.hash.slice(1);
  select(keys.includes(fromHash) ? fromHash : keys[0], data);
  window.addEventListener('hashchange', () => {
    const k = location.hash.slice(1);
    if (keys.includes(k)) select(k, data);
  });
}

init();