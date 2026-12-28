import { include } from './include.js';
import { loadJSON, loadSite, showDataError } from './data.js';

const $ = (sel) => document.querySelector(sel);
let photos = [];
let index = 0;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function show(i) {
  if (!photos.length) return;
  index = (i + photos.length) % photos.length;
  const p = photos[index];
  const img = $('#lb-img');
  img.src = p.file;
  img.alt = p.alt || '';
  $('#lb-cap').textContent = p.caption || '';
  $('#lb-pos').textContent = `${index + 1} / ${photos.length}`;
}

function openAt(i) {
  show(i);
  $('#lb').showModal();
}

function wireLightbox() {
  const lb = $('#lb');
  $('#lb-prev').addEventListener('click', () => show(index - 1));
  $('#lb-next').addEventListener('click', () => show(index + 1));
  $('#lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
  });
}

function renderAlbum(a) {
  document.title = a.title + ' · CSI DBIT';
  $('#al-year').textContent = String(a.year || '');
  $('#al-title').textContent = a.title;
  $('#al-count').textContent = `${photos.length} photo${photos.length === 1 ? '' : 's'}`;

  // Negatives are cut into strips of four frames.
  const grid = $('#al-grid');
  for (let start = 0; start < photos.length; start += 4) {
    const frames = photos.slice(start, start + 4);
    const strip = el('li', 'al-strip');
    strip.style.setProperty('--n', frames.length);
    frames.forEach((p, k) => {
      const i = start + k;
      const btn = el('button', 'al-frame');
      btn.type = 'button';
      btn.dataset.n = `▸ ${i + 1}A`;
      btn.setAttribute('aria-label', `Open photo ${i + 1}`);
      const img = el('img');
      img.src = p.thumb || p.file;
      img.alt = p.alt || '';
      img.loading = 'lazy';
      btn.append(img);
      btn.addEventListener('click', () => openAt(i));
      strip.append(btn);
    });
    grid.append(strip);
  }
  $('#al-root').hidden = false;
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

  const id = new URLSearchParams(location.search).get('id');
  const album = id && albums.find((a) => a.id === id);
  if (!album) {
    $('#al-missing').hidden = false;
    return;
  }

  photos = album.images || [];
  renderAlbum(album);
  wireLightbox();
}

init();