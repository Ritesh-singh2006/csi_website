import { loadSite, loadJSON, showDataError } from './data.js';
import { include } from './include.js';

const YEARS = ['2018-19','2019-20','2020-21','2021-22','2022-23','2023-24','2024-25','2025-26','2026-27'];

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
} catch (err) {
  showDataError('events.json', err);
}