import { include } from './include.js';
import { loadJSON, loadSite, showDataError } from './data.js';

const $ = (sel) => document.querySelector(sel);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

// The prints in the envelope. Only the cover is downloaded with the page; the two
// behind it are fetched the first time a mouse or the keyboard reaches the album.
function prints(album) {
  const fan = el('div', 'gl-fan');
  fan.setAttribute('aria-hidden', 'true');
  const backs = [el('div', 'gl-print'), el('div', 'gl-print')];
  const cover = el('img', 'gl-print gl-cover');
  cover.alt = '';
  cover.loading = 'lazy';
  if (album.cover) cover.src = album.coverThumb || album.cover;
  fan.append(...backs, cover);

  const behind = album.images.filter((p) => p.file !== album.cover).slice(0, backs.length);
  let done = false;
  const fill = () => {
    if (done) return;
    done = true;
    behind.forEach((p, i) => {
      const img = el('img');
      img.alt = '';
      img.onload = () => img.classList.add('is-in');
      img.src = p.thumb || p.file;
      backs[i].append(img);
    });
  };
  return { fan, fill };
}

// The paper wallet in front of the prints.
function wallet(album, year) {
  const pocket = el('div', 'gl-pocket');
  const front = el('div', 'gl-wallet');
  const meta = el('p', 'gl-meta');
  const n = album.images.length;
  meta.append(el('span', null, `${n} photo${n === 1 ? '' : 's'}`), el('span', null, String(year)));
  front.append(el('p', 'gl-title', album.title), meta);
  pocket.append(front);
  return pocket;
}

function render(albums, year) {
  const groups = $('#gl-groups');
  const shown = albums.filter((a) => year === 'all' || String(a.year) === year);
  const byYear = new Map();
  shown.forEach((a) => {
    if (!byYear.has(a.year)) byYear.set(a.year, []);
    byYear.get(a.year).push(a);
  });

  const sections = [...byYear.keys()].sort((a, b) => b - a).map((y) => {
    const wrap = el('section');
    wrap.append(el('h2', 'gl-year', String(y)));
    const ul = el('ul', 'gl-albums');
    byYear.get(y).sort((a, b) => a.title.localeCompare(b.title)).forEach((a) => {
      const li = el('li', 'gl-album');
      const link = el('a');
      link.href = 'album.html?id=' + encodeURIComponent(a.id);
      const { fan, fill } = prints(a);
      link.append(fan, wallet(a, y));
      link.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') fill(); });
      link.addEventListener('focus', () => { if (link.matches(':focus-visible')) fill(); });
      li.append(link);
      ul.append(li);
    });
    wrap.append(ul);
    return wrap;
  });

  groups.replaceChildren(...sections);
  const total = shown.reduce((n, a) => n + a.images.length, 0);
  $('#gl-count').textContent = `${shown.length} albums · ${total} photos`;
}

async function init() {
  const site = await loadSite();
  await include(site);

  let albums;
  try {
    albums = await loadJSON('albums.json');
  } catch (err) {
    showDataError('albums.json', err);
    return;
  }

  const sel = $('#gl-year');
  [...new Set(albums.map((a) => a.year))].sort((a, b) => b - a)
    .forEach((y) => sel.append(new Option(String(y), String(y))));
  sel.addEventListener('change', () => render(albums, sel.value));

  render(albums, 'all');
}

init();