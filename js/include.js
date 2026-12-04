// Loads the shared header and footer from partials/, relative to this file,
// so it works at any base path (GitHub Pages subpath or domain root).
const base = new URL('../', import.meta.url);

async function loadPartial(name) {
  const res = await fetch(new URL('partials/' + name, base));
  if (!res.ok) throw new Error(name + ' ' + res.status);
  return res.text();
}

function markCurrentPage(root) {
  const file = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  root.querySelectorAll('[data-page]').forEach((a) => {
    if (a.dataset.page === file) a.setAttribute('aria-current', 'page');
  });
}

function fillSocials(root, socials) {
  const list = root.querySelector('[data-socials]');
  if (!list || !socials) return;
  Object.entries(socials).forEach(([name, url]) => {
    if (!url) return;
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = url; a.rel = 'noopener'; a.textContent = name;
    li.appendChild(a); list.appendChild(li);
  });
}

async function include(site) {
  const headerEl = document.getElementById('site-header');
  const footerEl = document.getElementById('site-footer');
  try {
    if (headerEl) {
      headerEl.innerHTML = await loadPartial('header.html');
      markCurrentPage(headerEl);
    }
    if (footerEl) {
      footerEl.innerHTML = await loadPartial('footer.html');
      const addr = footerEl.querySelector('[data-site-address]');
      if (addr && site) addr.textContent = site.address;
      if (site) fillSocials(footerEl, site.socials);
    }
  } catch (err) {
    // Fallback: a plain link list, so navigation still works if partials fail.
    const fallback = '<nav aria-label="Pages"><a href="index.html">Home</a> <a href="events.html">Events</a> <a href="team.html">Team</a> <a href="gallery.html">Gallery</a> <a href="reports.html">Reports</a> <a href="csi-membership.html">Join</a> <a href="contact.html">Contact</a></nav>';
    if (headerEl && !headerEl.innerHTML) headerEl.innerHTML = fallback;
    console.error('[include]', err);
  }
  document.dispatchEvent(new CustomEvent('partials:ready'));
}

export { include };