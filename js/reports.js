import { include } from './include.js';
import { loadJSON, loadSite, showDataError } from './data.js';

const $ = (sel) => document.querySelector(sel);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function sizeLabel(bytes) {
  if (!bytes) return '';
  return bytes >= 1024 * 1024
    ? (bytes / (1024 * 1024)).toFixed(1) + ' MB'
    : Math.round(bytes / 1024) + ' KB';
}

function row(r) {
  const li = el('li', 'rp-row');
  const title = el('p', 'rp-title');
  const link = el('a', null, r.title);
  link.href = r.file;
  title.append(link);
  if (r.note) title.append(el('span', null, ' · ' + r.note));
  li.append(title);
  li.append(el('span', 'rp-size', sizeLabel(r.sizeBytes)));
  const dl = el('a', 'rp-dl', 'Open PDF');
  dl.href = r.file;
  li.append(dl);
  return li;
}

function group(label, reports) {
  const section = el('section', 'rp-group');
  const h = el('h2', 'rp-year');
  h.append(label, el('span', null, reports.length + (reports.length === 1 ? ' report' : ' reports')));
  const ul = el('ul', 'rp-list');
  reports.forEach((r) => ul.append(row(r)));
  section.append(h, ul);
  return section;
}

function render(reports) {
  const groups = $('#rp-groups');
  const byYear = new Map();
  const other = [];

  reports.forEach((r) => {
    if (!r.year || r.file.includes('/other/')) other.push(r);
    else {
      if (!byYear.has(r.year)) byYear.set(r.year, []);
      byYear.get(r.year).push(r);
    }
  });

  const years = [...byYear.keys()].sort((a, b) => b - a);
  const sections = years.map((y) => group(String(y), byYear.get(y)
    .sort((a, b) => a.title.localeCompare(b.title))));
  if (other.length) {
    sections.push(group('Other reports', other
      .sort((a, b) => a.title.localeCompare(b.title))));
  }

  groups.replaceChildren(...sections);
  $('#rp-count').textContent = `${reports.length} reports`;
}

async function init() {
  const site = await loadSite();
  await include(site);

  let reports;
  try {
    reports = await loadJSON('reports.json');
  } catch (err) {
    showDataError('reports.json', err);
    return;
  }
  render(reports);
}

init();