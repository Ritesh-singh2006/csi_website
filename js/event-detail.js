import { include } from './include.js';
import { loadJSON, loadSite, showDataError } from './data.js';

const $ = (sel) => document.querySelector(sel);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function setMeta(name, value) {
  let m = document.querySelector(`meta[name="${name}"]`);
  if (!m) { m = document.createElement('meta'); m.name = name; document.head.append(m); }
  m.content = value;
}

function fact(dl, label, value) {
  if (value == null || value === '' || (Array.isArray(value) && !value.length)) return;
  const dd = el('dd');
  if (Array.isArray(value)) {
    const ul = el('ul');
    value.forEach((v) => ul.append(el('li', null, v)));
    dd.append(ul);
  } else {
    dd.textContent = value;
  }
  const row = el('div');
  row.append(el('dt', null, label), dd);
  dl.append(row);
}

function show(ev, events) {
  document.title = ev.title + ' · CSI DBIT';
  setMeta('description', ev.summary || ev.title + ', a CSI DBIT event.');
  $('#ev-year').textContent = ev.year ? String(ev.year) : '';
  $('#ev-title').textContent = ev.title;

  const dl = $('#ev-facts');
  fact(dl, 'Date', ev.dateText);
  fact(dl, 'Time', ev.time);
  fact(dl, 'Venue', ev.venue);
  fact(dl, 'Speakers', ev.speakers && ev.speakers.length ? ev.speakers : null);
  fact(dl, 'Category', (ev.categories || []).join(', ') || null);
  fact(dl, 'Fee', ev.fee);

  if (ev.poster) {
    const box = $('#ev-poster');
    const img = el('img');
    img.src = ev.poster;
    img.alt = 'Poster for ' + ev.title;
    img.loading = 'lazy';
    box.append(img);
    box.hidden = false;
  }

  $('#ev-desc').textContent = ev.description || 'No description is on file for this event.';

  if (ev.report) {
    const btn = $('#ev-report');
    btn.href = ev.report;
    btn.hidden = false;
  } else {
    $('#ev-noreport').hidden = false;
  }

  if (ev.album) {
    const p = $('#ev-photos');
    p.href = 'album.html?id=' + encodeURIComponent(ev.album);
    p.hidden = false;
  }

  // Events are ordered newest first, the same order as the listing.
  const sorted = [...events].sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  const i = sorted.findIndex((e) => e.id === ev.id);
  const newer = sorted[i - 1], older = sorted[i + 1];
  if (newer) {
    const a = $('#ev-newer');
    a.href = 'event.html?id=' + encodeURIComponent(newer.id);
    a.textContent = '← ' + newer.title;
    a.hidden = false;
  }
  if (older) {
    const a = $('#ev-older');
    a.href = 'event.html?id=' + encodeURIComponent(older.id);
    a.textContent = older.title + ' →';
    a.hidden = false;
  }

  $('#ev-root').hidden = false;
}

function notFound() {
  document.title = 'Event not found · CSI DBIT';
  $('#ev-missing').hidden = false;
}

async function init() {
  const site = await loadSite();
  await include(site);

  let events;
  try {
    events = await loadJSON('events.json');
  } catch (err) {
    showDataError('events.json', err);
    return;
  }

  const id = new URLSearchParams(location.search).get('id');
  const ev = id && events.find((e) => e.id === id);
  if (ev) show(ev, events); else notFound();
}

init();