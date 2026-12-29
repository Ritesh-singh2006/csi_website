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

  // Frames keep each photo's own shape, so nothing is cropped. Strips are filled until
  // the shapes add up to about STRIP, which keeps every strip close to the same height.
  const STRIP = 4.8;
  const shape = (p) => (p.w && p.h ? p.w / p.h : 1.5);
  const strips = [[]];
  let sum = 0;
  photos.forEach((p, i) => {
    const r = shape(p);
    if (sum && Math.abs(sum + r - STRIP) > Math.abs(sum - STRIP)) { strips.push([]); sum = 0; }
    strips[strips.length - 1].push(i);
    sum += r;
  });

  const grid = $('#al-grid');
  strips.forEach((frames) => {
    const strip = el('li', 'al-strip');
    const total = frames.reduce((t, i) => t + shape(photos[i]), 0);
    if (total < STRIP * 0.85) { // a short last strip is cut shorter, not stretched
      strip.classList.add('al-strip--cut');
      strip.style.setProperty('--fill', (total / STRIP).toFixed(3));
      strip.style.setProperty('--n', frames.length);
    }
    frames.forEach((i) => {
      const p = photos[i];
      const btn = el('button', 'al-frame');
      btn.type = 'button';
      btn.style.setProperty('--ar', shape(p).toFixed(3));
      btn.dataset.n = `▸ ${i + 1}A`;
      btn.setAttribute('aria-label', `Open photo ${i + 1}`);
      const img = el('img');
      img.src = p.thumb || p.file;
      img.alt = p.alt || '';
      img.loading = 'lazy';
      if (p.w && p.h) { img.width = p.w; img.height = p.h; }
      btn.append(img);
      btn.addEventListener('click', () => openAt(i));
      strip.append(btn);
    });
    grid.append(strip);
  });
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