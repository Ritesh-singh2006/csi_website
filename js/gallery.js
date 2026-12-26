import { include } from './include.js';
import { loadJSON, loadSite, showDataError } from './data.js';

const $ = (sel) => document.querySelector(sel);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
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
      if (a.cover) {
        const img = el('img', 'gl-cover');
        img.src = a.coverThumb || a.cover;
        img.alt = '';
        img.loading = 'lazy';
        link.append(img);
      }
      link.append(el('p', 'gl-title', a.title));
      link.append(el('p', 'gl-meta', `${a.images.length} photo${a.images.length === 1 ? '' : 's'}`));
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