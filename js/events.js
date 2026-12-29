import { include } from './include.js';
import { loadJSON, loadSite, showDataError } from './data.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DEFAULTS = { q: '', year: 'all', cat: 'all', sort: 'new' };
const state = { ...DEFAULTS };
let all = [];

const $ = (sel) => document.querySelector(sel);
const els = {
  q: $('#ev-q'), year: $('#ev-year'), cat: $('#ev-cat'), sort: $('#ev-sort'),
  list: $('#ev-list'), count: $('#ev-count'), empty: $('#ev-empty'), reset: $('#ev-reset')
};

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function dateParts(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return y && m && d ? { y, m, d } : null;
}

function dateLabel(ev) {
  const s = dateParts(ev.start);
  if (!s) return { day: '—', month: ev.year ? String(ev.year) : '' };
  const e = dateParts(ev.end);
  if (!e) return { day: String(s.d), month: `${MONTHS[s.m - 1]} ${s.y}` };
  if (e.m === s.m && e.y === s.y) return { day: `${s.d}–${e.d}`, month: `${MONTHS[s.m - 1]} ${s.y}` };
  return { day: String(s.d), month: `${MONTHS[s.m - 1]}–${MONTHS[e.m - 1]} ${e.y}` };
}

function matches(ev) {
  if (state.year !== 'all' && String(ev.year) !== state.year) return false;
  if (state.cat !== 'all' && !(ev.categories || []).includes(state.cat)) return false;
  if (state.q) {
    const hay = [ev.title, ev.summary, ev.venue, ev.speakersText, JSON.stringify(ev.speakers || ""), ...(ev.categories || [])].filter(Boolean).join(' ').toLowerCase();
    if (!hay.includes(state.q.toLowerCase())) return false;
  }
  return true;
}

function compare(a, b) {
  if (state.sort === 'az') return a.title.localeCompare(b.title);
  const ta = a.start ? Date.parse(a.start) : NaN;
  const tb = b.start ? Date.parse(b.start) : NaN;
  if (isNaN(ta) && isNaN(tb)) return a.title.localeCompare(b.title);
  if (isNaN(ta)) return 1;   // undated events go last
  if (isNaN(tb)) return -1;
  return state.sort === 'old' ? ta - tb : tb - ta;
}

// a look at the poster while the mouse rests on a row; the picture is fetched only then
const canPeek = matchMedia('(hover: hover) and (min-width: 900px)');
function addPeek(li, src) {
  let img = null;
  const show = () => {
    if (img || !canPeek.matches) return;
    img = el('img', 'ev-peek');
    img.alt = '';
    img.addEventListener('load', () => img.classList.add('is-in'));
    img.src = src;
    li.append(img);
  };
  li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(); });
  li.addEventListener('focusin', show);
}

function yearOf(ev) {
  return ev.year || (ev.start ? Number(ev.start.slice(0, 4)) : 'Undated');
}

function yearBreak(year, n) {
  const li = el('li', 'ev-break');
  li.setAttribute('aria-hidden', 'true');   // every row already says its own year
  li.append(el('b', null, String(year)), el('span', null, `${n} event${n === 1 ? '' : 's'}`));
  return li;
}

function renderRow(ev) {
  const li = el('li', 'ev-row');

  const dl = dateLabel(ev);
  const time = el('time');
  if (ev.start) time.dateTime = ev.start;
  time.append(el('b', null, dl.day), el('span', null, dl.month));

  const main = el('div', 'ev-main');
  const h2 = el('h2', 'ev-title');
  const link = el('a', null, ev.title);
  link.href = 'event.html?id=' + encodeURIComponent(ev.id);
  h2.append(link);
  main.append(h2, el('p', 'ev-meta', [...(ev.categories || []), ev.venue].filter(Boolean).join(' · ')));

  li.append(time, main, el('p', 'ev-sum', ev.summary || ''));

  if (ev.report) {
    const badge = el('a', 'ev-badge', 'Report');
    badge.href = ev.report;
    li.append(badge);
  }
  if (ev.posterThumb) addPeek(li, ev.posterThumb);
  return li;
}

function render() {
  const list = all.filter(matches).sort(compare);
  // sorted by date, the list is split by year; A to Z stays one run
  const rows = [];
  let last = null;
  list.forEach((ev) => {
    const year = yearOf(ev);
    if (state.sort !== 'az' && year !== last) {
      rows.push(yearBreak(year, list.filter((other) => yearOf(other) === year).length));
      last = year;
    }
    rows.push(renderRow(ev));
  });
  els.list.replaceChildren(...rows);
  els.count.textContent = `${list.length} event${list.length === 1 ? '' : 's'}`;
  els.empty.hidden = list.length > 0;
}

function buildOptions() {
  const years = [...new Set(all.map((e) => e.year).filter(Boolean))].sort((a, b) => b - a);
  years.forEach((y) => els.year.append(new Option(String(y), String(y))));
  const cats = [...new Set(all.flatMap((e) => e.categories || []))].sort();
  cats.forEach((c) => els.cat.append(new Option(c, c)));
}

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  state.q = p.get('q') || DEFAULTS.q;
  state.year = p.get('year') || DEFAULTS.year;
  state.cat = p.get('cat') || DEFAULTS.cat;
  state.sort = p.get('sort') || DEFAULTS.sort;
}

function writeHash() {
  const p = new URLSearchParams();
  if (state.q) p.set('q', state.q);
  if (state.year !== 'all') p.set('year', state.year);
  if (state.cat !== 'all') p.set('cat', state.cat);
  if (state.sort !== 'new') p.set('sort', state.sort);
  const h = p.toString();
  history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : ''));
}

function syncControls() {
  els.q.value = state.q;
  els.year.value = state.year;
  els.cat.value = state.cat;
  els.sort.value = state.sort;
}

function update() {
  writeHash();
  render();
}

function wire() {
  els.q.addEventListener('input', () => { state.q = els.q.value.trim(); update(); });
  els.year.addEventListener('change', () => { state.year = els.year.value; update(); });
  els.cat.addEventListener('change', () => { state.cat = els.cat.value; update(); });
  els.sort.addEventListener('change', () => { state.sort = els.sort.value; update(); });
  els.reset.addEventListener('click', () => {
    Object.assign(state, DEFAULTS);
    syncControls();
    update();
  });
  window.addEventListener('hashchange', () => { readHash(); syncControls(); render(); });
}

async function init() {
  const site = await loadSite();
  await include(site);
  try {
    all = await loadJSON('events.json');
  } catch (err) {
    showDataError('events.json', err);
    return;
  }
  buildOptions();
  readHash();
  syncControls();
  wire();
  render();
}

init();