// Home cover: the press scene from the csi-printed-archive prototype.
// js/hero3d/ holds its drawing code; this file runs it on the real site.
// With reduced motion, data saver or no WebGL, the flat cover in index.html stays.

const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js',
  'https://cdn.jsdelivr.net/npm/lenis@1.1.14/dist/lenis.min.js',
  'js/hero3d/gl-a.js',
  'js/hero3d/gl-b.js',
  'js/hero3d/gl-b2.js',
  'js/hero3d/gl-c.js',
];

const root = document.documentElement;
const cover = document.querySelector('.cover');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const load = (src) => new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = src;
  s.onload = ok;
  s.onerror = () => fail(new Error('could not load ' + src));
  document.head.append(s);
});

function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html) n.innerHTML = html;
  return n;
}

// don't change the page under someone who has already started reading
const busy = () => window.scrollY > 40 || location.hash;

if (cover && !calm && !busy()) start().catch((err) => console.warn('3D cover off:', err));

async function start() {
  for (const src of LIBS) await load(src);
  await Promise.race([
    Promise.all(['900 80px "Libre Franklin"', '800 40px "Libre Franklin"', '700 40px "Libre Franklin"',
      'italic 400 40px "Newsreader"', '500 20px "IBM Plex Mono"'].map((f) => document.fonts.load(f))),
    new Promise((r) => setTimeout(r, 2600)),
  ]).catch(() => {});
  if (busy()) return;

  const { PressGL: PG, gsap, Lenis } = window;
  const S = PG.S;

  const canvas = el('canvas');
  canvas.id = 'gl';
  canvas.setAttribute('aria-hidden', 'true');
  const init = PG.init(canvas);
  if (!init.ok) return;

  /* ---------- size everything from the window, as the prototype does ---------- */
  let L;
  function layout() {
    const vw = root.clientWidth, vh = window.innerHeight;
    const pitch = Math.max(14, Math.floor(vh / 22)), P = pitch * 22;
    const W = Math.round(Math.min(vw - 32, 1.38 * P));
    const strip = Math.round(clamp(vw < 700 ? vw * 0.052 : pitch, 18, pitch));
    const hole = Math.round(pitch * 0.34);
    const dive = Math.round(vh * 0.9);
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, vw < 900 ? 1.5 : 2, Math.sqrt(2.4e6 / (vw * vh))));
    for (const [k, v] of Object.entries({ P, W, pitch, strip, holepx: hole, dive })) root.style.setProperty('--' + k, v + 'px');
    const out = Math.round(vh * 0.8);
    root.style.setProperty('--out', out + 'px');
    // the back cover needs room for the footer text; smaller screens keep the plain footer
    const outro = false; // the footer is a normal paper sheet now (css/paper.css)
    root.classList.toggle('outro-on', outro);
    L = { vw, vh, P, W, pitch, strip, hole, dive, out, dpr, outro };
  }

  layout();
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  PG.level = mem <= 2 || cores <= 2 ? 2 : mem <= 4 || cores <= 4 ? 1 : 0;
  PG.build(L);

  /* ---------- swap the flat cover for the stage ---------- */
  const flat = [...cover.childNodes];
  const h1 = cover.querySelector('h1');
  const eyebrow = cover.querySelector('.eyebrow');
  const lede = cover.querySelector('.lede');
  const join = cover.querySelector('.btn');

  const pin = el('div', 'cover-pin');
  const copy = el('div', 'cover-copy');
  const cta = el('div', 'cta');
  const all = el('a', 'link', 'All events');
  all.href = 'events.html';
  cta.append(join, all);
  copy.append(eyebrow, h1, lede, cta);
  const hint = el('div', 'cover-hint',
    '<button class="link" type="button">Reprint ↻</button><span class="scroll" aria-hidden="true">Scroll <i></i></span>');
  pin.append(copy, hint);
  cover.replaceChildren(pin);
  h1.classList.add('reg');

  const veils = [el('div', 'veil-d'), el('div', 'veil-g')];
  document.body.prepend(canvas, ...veils);
  root.classList.add('hero3d');
  veils[1].hidden = PG.level > 0; // the warm glow is skipped on weaker devices

  const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true, prevent: (n) => n.id === 'toc' });

  /* ---------- lamp: follows the pointer, wanders when idle ---------- */
  const lamp = { x: L.vw * 0.62, y: L.vh * 0.45, vx: 0, vy: 0, px: L.vw * 0.62, py: L.vh * 0.45, last: -99, idle: 0, sx: 0, sy: 0, key: '' };
  const point = (e) => { lamp.px = e.clientX; lamp.py = e.clientY; lamp.last = performance.now() / 1000; };
  addEventListener('pointermove', point, { passive: true });
  addEventListener('pointerdown', point, { passive: true });
  addEventListener('touchmove', (e) => { if (e.touches[0]) point(e.touches[0]); }, { passive: true });

  let lastScroll = -1, flip = false;
  function stepLamp(t, dt) {
    const { vw, vh } = L;
    lamp.idle = clamp(lamp.idle + (performance.now() / 1000 - lamp.last > 3.2 ? 1 : -2.5) * dt * 0.8, 0, 1);
    const onCover = S.mode === 'cover' && S.p < 0.9;
    const bx = onCover ? (vw < 900 ? vw * 0.5 : vw * 0.62) : vw * 0.5;
    const by = onCover ? (vw < 900 ? vh * 0.34 : vh * 0.48) : vh * 0.42;
    const ix = bx + Math.sin(t * 0.37) * vw * 0.12 + Math.sin(t * 0.91) * vw * 0.03;
    const iy = by + Math.sin(t * 0.51 + 1) * vh * 0.09;
    lamp.vx += ((lerp(lamp.px, ix, lamp.idle) - lamp.x) * 70 - lamp.vx * 10.5) * dt;
    lamp.vy += ((lerp(lamp.py, iy, lamp.idle) - lamp.y) * 70 - lamp.vy * 10.5) * dt;
    lamp.x += lamp.vx * dt;
    lamp.y += lamp.vy * dt;
    lamp.sx = lerp(lamp.sx, (lamp.x / vw - 0.5) * 2, 0.08);
    lamp.sy = lerp(lamp.sy, (lamp.y / vh - 0.5) * 2, 0.08);
    S.lampX = lamp.x; S.lampY = lamp.y; S.ptrX = lamp.sx; S.ptrY = lamp.sy;
    // move the light layers instead of repainting them
    const x = clamp(lamp.x, 0, vw), y = clamp(lamp.y, 0, vh);
    const key = x.toFixed(0) + '|' + y.toFixed(0);
    if (key === lamp.key) return;
    lamp.key = key;
    const move = `translate3d(${(x - vw / 2).toFixed(0)}px,${(y - vh / 2).toFixed(0)}px,0)`;
    for (const v of veils) v.style.transform = move;
  }

  /* ---------- the press run: four passes, then the plates snap into register ---------- */
  let run = null;
  function buildRun() {
    const tl = gsap.timeline({ paused: true });
    const E = { c: -0.1, m: -0.1, y: -0.1, k: -0.1 }, Wt = { c: 0, m: 0, y: 0, k: 0 };
    const R = { cx: 0.0042, cy: -0.003, mx: -0.0036, my: 0.003, yx: 0.003, yy: 0.004 };
    run = { E, Wt, R, pulse: 1 };
    S.roll = -0.1; S.rollLift = 1; S.shake = 0;
    const T0 = 0.55, GAP = 1.5;
    let end = 0;
    ['y', 'c', 'm', 'k'].forEach((ink, n) => {
      const t0 = T0 + n * GAP;
      tl.set(S, { roll: -0.1 }, t0).set(E, { [ink]: -0.1 }, t0).set(Wt, { [ink]: 1 }, t0);
      tl.to(S, { rollLift: 0, duration: 0.15, ease: 'power2.in' }, t0);
      tl.to(S, { roll: 1.08, duration: 0.9, ease: 'power1.inOut' }, t0 + 0.15);
      tl.to(E, { [ink]: 1.08, duration: 0.9, ease: 'power1.inOut' }, t0 + 0.15);
      tl.to(Wt, { [ink]: 0, duration: 2.6, ease: 'power2.out' }, t0 + 1.05);
      tl.to(S, { rollLift: 1, duration: 0.22, ease: 'power2.out' }, t0 + 1.08);
      if (n < 3) tl.to(S, { roll: -0.1, duration: 0.36, ease: 'power2.inOut' }, t0 + 1.1);
      end = t0 + 1.05;
    });
    tl.to(R, { cx: 0, cy: 0, mx: 0, my: 0, yx: 0, yy: 0, duration: 1, ease: 'elastic.out(1,0.42)' }, end + 0.02);
    tl.fromTo(S, { shake: 1 }, { shake: 0, duration: 0.8, ease: 'power3.out', immediateRender: false }, end);
    tl.fromTo(run, { pulse: 1.22 }, { pulse: 1, duration: 0.9, ease: 'power2.out', immediateRender: false }, end);
    tl.to(S, { roll: 1.5, duration: 0.9, ease: 'power2.in' }, end + 0.1);
    tl.set(h1, { '--mis': 16 }, 0);
    const rise = (node, y, at) => tl.fromTo(node, { opacity: 0, y }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }, at);
    rise(eyebrow, 14, 2.3);
    rise(h1, 22, 2.45);
    tl.to(h1, { '--mis': 0, duration: 1.3, ease: 'elastic.out(1,0.4)' }, end);
    rise(lede, 16, 2.7);
    rise(cta, 16, 2.95);
    tl.fromTo(hint.children, { opacity: 0 }, { opacity: 1, duration: 0.8 }, end + 0.4);
    return tl;
  }

  const gov = { ema: 16.7, n: 0, last: 0 };
  let off = false;
  function tick(t, dtMs) {
    if (off) return;
    lenis.raf(t * 1000);
    const sy = lenis.scroll;
    const moved = sy !== lastScroll;
    if (moved) lastScroll = sy;
    S.scrollY = sy;
    S.p = clamp(sy / L.dive, 0, 1);
    S.coverY = -Math.max(0, sy - L.dive);
    // the footer's slot is where the back cover is printed
    const foot = L.outro && document.getElementById('site-footer');
    const top = foot ? foot.getBoundingClientRect().top : 1e9;
    S.outY = top; // the sheet scrolls in flat, locked to the footer
    S.q = 0;
    if (run) {
      S.edge = [run.E.c, run.E.m, run.E.y, run.E.k];
      S.wet = [run.Wt.c, run.Wt.m, run.Wt.y, run.Wt.k];
      S.reg = [[run.R.cx, run.R.cy], [run.R.mx, run.R.my], [run.R.yx, run.R.yy], [0, 0]];
    }
    S.lampI = run ? run.pulse : 1;
    stepLamp(t, Math.min(0.033, (dtMs || 16) / 1000));

    if (moved) {
      const fade = 1 - sstep(0.04, 0.4, S.p);
      copy.style.opacity = fade.toFixed(3);
      copy.style.visibility = fade < 0.02 ? 'hidden' : 'visible';
      copy.style.transform = `translateY(${(-(1 - fade) * 26).toFixed(1)}px)`;
      hint.style.opacity = (1 - sstep(0, 0.12, S.p)).toFixed(3);
    }

    // past the cover only the dark surface shows, so half rate is enough while still
    flip = !flip;
    if (sy < L.dive + L.P || top < L.vh || moved || flip) PG.frame(t);
    // drop quality a step at a time if the device can't keep up
    if (dtMs && dtMs < 250 && !document.hidden) { gov.ema = gov.ema * 0.93 + dtMs * 0.07; gov.n++; }
    if (gov.n > 36 && gov.ema > 19.5 && PG.level < PG.maxLevel && t - gov.last > 1.5) {
      PG.setLevel(PG.level + 1);
      gov.last = t; gov.n = 0; gov.ema = 16.7;
      veils[1].hidden = true;
    }
  }
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add(tick);

  const tl = buildRun();
  setTimeout(() => tl.timeScale(1.6).play(0), 450);
  addEventListener('scroll', () => { if (tl.progress() < 1 && window.scrollY > 40) tl.timeScale(6); }, { passive: true });
  hint.querySelector('button').addEventListener('click', () => {
    lenis.scrollTo(0, { immediate: true });
    tl.timeScale(1.6).restart();
  });

  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const w = root.clientWidth, h = window.innerHeight;
      if (off || (w === L.vw && Math.abs(h - L.vh) < 110 && w < 900)) return; // phone address bar
      layout();
      PG.build(L);
    }, 200);
  });

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    off = true;
    lenis.destroy();
    canvas.remove();
    veils.forEach((v) => v.remove());
    root.classList.remove('hero3d', 'outro-on');
    const colophon = document.querySelector('.colophon');
    if (colophon) colophon.style.opacity = '';
    eyebrow.style.cssText = h1.style.cssText = lede.style.cssText = '';
    h1.classList.remove('reg');
    cover.replaceChildren(...flat);
    cover.prepend(eyebrow, h1, lede, join);
  });
}
