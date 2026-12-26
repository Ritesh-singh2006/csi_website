import { loadSite, loadJSON, showDataError } from './data.js';
import { include } from './include.js';

const NOW = new Date();
const LAST = NOW.getFullYear() - (NOW.getMonth() < 6 ? 1 : 0);
const YEARS = Array.from({ length: LAST - 2017 }, (_, i) => `${2018 + i}-${String(2019 + i).slice(2)}`);

// Academic year runs July to June: 2026-08-14 is "2026-27", 2025-10-15 is "2025-26".
function academicYear(iso) {
  const y = +iso.slice(0, 4), m = +iso.slice(5, 7);
  return m >= 7 ? `${y}-${String(y + 1).slice(2)}` : `${y - 1}-${String(y).slice(2)}`;
}

const site = await loadSite();
await include(site);

try {
  const events = await loadJSON('events.json');
  const byYear = Object.fromEntries(YEARS.map((y) => [y, []]));
  events.filter((e) => e.start).forEach((e) => {
    const y = academicYear(e.start);
    if (byYear[y]) byYear[y].push(e);
  });

  const root = document.getElementById('hist-years');
  YEARS.forEach((y) => {
    const sec = document.createElement('section');
    sec.className = 'hy';
    sec.id = 'y-' + y;
    const h = document.createElement('h2');
    h.textContent = y;
    sec.appendChild(h);

    const list = byYear[y].sort((a, b) => a.start.localeCompare(b.start));
    if (list.length === 0) {
      const p = document.createElement('p');
      p.className = 'hy-empty';
      p.textContent = y === '2020-21' ? 'No team or events on record for this year.' : 'No events on record.';
      sec.appendChild(p);
    } else {
      const ul = document.createElement('ul');
      list.forEach((e) => {
        const li = document.createElement('li');
        const t = document.createElement('time');
        t.dateTime = e.start;
        t.textContent = e.dateText || e.start;
        const name = document.createElement('span');
        name.textContent = e.title;
        const link = document.createElement('a');
        link.href = 'event.html?id=' + encodeURIComponent(e.id);
        link.append(t, name);
        li.append(link);
        ul.appendChild(li);
      });
      sec.appendChild(ul);
    }

    const team = document.createElement('a');
    team.href = `team.html#${y}`;
    team.textContent = `Team for ${y}`;
    sec.appendChild(team);
    root.appendChild(sec);
  });
  buildShelf(root, byYear);
} catch (err) {
  showDataError('events.json', err);
}

// One book per academic year: the more events, the thicker the book.
function buildShelf(root, byYear) {
  const shelf = document.createElement('div');
  shelf.className = 'shelf';
  shelf.setAttribute('role', 'group');
  shelf.setAttribute('aria-label', 'Jump to a year');

  const label = document.createElement('p');
  label.className = 'shelf-label';
  label.setAttribute('aria-live', 'polite');
  label.textContent = 'Pick a year.';

  const counts = YEARS.map((y) => byYear[y].length);
  const most = Math.max(...counts);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  YEARS.forEach((y, i) => {
    const n = counts[i];
    const words = n === 1 ? '1 event' : n ? `${n} events` : 'no events on record';
    const book = document.createElement('button');
    book.type = 'button';
    book.className = 'vol' + (n === 0 ? ' vol--none' : n === most ? ' vol--top' : '');
    book.style.setProperty('--n', n);
    book.style.setProperty('--hh', `${82 + ((i * 5) % 14)}%`);
    book.setAttribute('aria-label', `${y}: ${words}`);
    const spine = document.createElement('span');
    spine.textContent = y;
    book.appendChild(spine);

    const show = () => { label.textContent = `${y}: ${words}`; };
    book.addEventListener('mouseenter', show);
    book.addEventListener('focus', show);
    book.addEventListener('click', () => {
      show();
      document.getElementById('y-' + y).scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    });
    shelf.appendChild(book);
  });
  root.before(shelf, label);
}
