// Contents dialog: open, close (button, backdrop, Esc), focus trap and focus return.
// Other scripts (e.g. the home page's smooth scroll) listen for the
// 'toc:open' and 'toc:close' events so they can pause while the dialog is open.
function wireNav() {
  const btn = document.getElementById('tocBtn');
  const toc = document.getElementById('toc');
  const closeBtn = document.getElementById('tocX');
  if (!btn || !toc || !closeBtn) return;

  let lastFocus = null;

  const open = () => {
    lastFocus = document.activeElement;
    toc.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    closeBtn.focus();
    document.dispatchEvent(new CustomEvent('toc:open'));
  };

  const close = () => {
    toc.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    document.dispatchEvent(new CustomEvent('toc:close'));
    (lastFocus && lastFocus.focus ? lastFocus : btn).focus();
  };

  btn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  toc.addEventListener('click', (e) => { if (e.target === toc) close(); });

  document.addEventListener('keydown', (e) => {
    if (toc.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    // Keep Tab inside the dialog.
    const focusable = Array.from(toc.querySelectorAll('a[href], button:not([disabled])'));
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}

document.addEventListener('partials:ready', wireNav);

export { wireNav };