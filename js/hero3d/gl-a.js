/* ================= PressGL part A: helpers, paper-fibre texture, printing plates ================= */
(function () {
  'use strict';
  const PG = (window.PressGL = window.PressGL || {});
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  PG.clamp = clamp; PG.lerp = lerp;
  PG.sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  PG.smoother = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  PG.rng = rng;

  /* ---------- paper fibre: R cloud, G mid grain, B fine tooth, A fibre streaks (all tileable) ---------- */
  PG.makeFibre = function (N) {
    const data = new Uint8Array(N * N * 4);
    const lattice = (seed, n) => { const r = rng(seed), a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = r(); return a; };
    const vn = (a, n, x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const x0 = ((xi % n) + n) % n, x1 = (x0 + 1) % n, y0 = ((yi % n) + n) % n, y1 = (y0 + 1) % n;
      return lerp(lerp(a[y0 * n + x0], a[y0 * n + x1], u), lerp(a[y1 * n + x0], a[y1 * n + x1], u), v);
    };
    const fbm = (octs, seed) => {
      const L = octs.map((f, i) => ({ f, a: lattice(seed + i * 17, f), w: 1 / (i + 1) }));
      const tot = L.reduce((s, o) => s + o.w, 0);
      return (x, y) => { let s = 0; for (const o of L) s += vn(o.a, o.f, (x / N) * o.f, (y / N) * o.f) * o.w; return s / tot; };
    };
    const fR = fbm([3, 6, 12], 11), fG = fbm([24, 48, 96], 23), fB = fbm([128, 256], 37);
    const streak = new Float32Array(N * N), r = rng(77);
    for (let i = 0; i < 3600; i++) {
      let x = r() * N, y = r() * N; const ang = r() * Math.PI, len = 6 + r() * 22, dx = Math.cos(ang), dy = Math.sin(ang), amp = 0.25 + r() * 0.5;
      for (let k = 0; k < len; k++) { const ix = ((Math.floor(x) % N) + N) % N, iy = ((Math.floor(y) % N) + N) % N; streak[iy * N + ix] = Math.min(1, streak[iy * N + ix] + amp * 0.5); x += dx; y += dy; }
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      data[i] = clamp(fR(x, y) * 255, 0, 255); data[i + 1] = clamp(fG(x, y) * 255, 0, 255); data[i + 2] = clamp(fB(x, y) * 255, 0, 255); data[i + 3] = clamp(streak[y * N + x] * 255, 0, 255);
    }
    const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
    return tex;
  };

  /* ---------- plate artwork: each of C, M, Y, K is drawn white on black, then packed into one RGBA texture ---------- */
  const F_D = '"Libre Franklin","Helvetica Neue",Arial,sans-serif', F_T = '"Newsreader",Georgia,serif', F_M = '"IBM Plex Mono",ui-monospace,monospace';
  const tracked = (ctx, text, x, y, track, align) => {
    const ws = [...text].map((ch) => ctx.measureText(ch).width + track); const tot = ws.reduce((a, b) => a + b, 0) - track;
    let cx = align === 'right' ? x - tot : align === 'center' ? x - tot / 2 : x; ctx.textAlign = 'left';
    [...text].forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += ws[i]; }); return tot;
  };
  const arcText = (ctx, text, cx, cy, r, mid, track) => {
    const ws = [...text].map((ch) => ctx.measureText(ch).width + track); const tot = ws.reduce((a, b) => a + b, 0) / r; let a = mid - tot / 2;
    [...text].forEach((ch, i) => { const w = ws[i]; ctx.save(); ctx.translate(cx, cy); ctx.rotate(a + w / 2 / r); ctx.translate(0, -r); ctx.textAlign = 'center'; ctx.fillText(ch, 0, 0); ctx.restore(); a += w / r; });
  };
  const marks = (ctx, w, h, m, x0, x1, y0, y1) => {
    const lw = Math.max(2, h * 0.0016), gap = m * 0.24, len = m * 0.5; ctx.lineWidth = lw; ctx.lineCap = 'butt';
    [[x0, y0, -1, -1], [x1, y0, 1, -1], [x0, y1, -1, 1], [x1, y1, 1, 1]].forEach(([cx, cy, sx, sy]) => {
      ctx.beginPath(); ctx.moveTo(cx + sx * gap, cy); ctx.lineTo(cx + sx * (gap + len), cy); ctx.moveTo(cx, cy + sy * gap); ctx.lineTo(cx, cy + sy * (gap + len)); ctx.stroke();
    });
    [[w / 2, m * 0.58], [w / 2, h - m * 0.58]].forEach(([cx, cy]) => {
      const r = m * 0.24; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - r * 1.5, cy); ctx.lineTo(cx + r * 1.5, cy); ctx.moveTo(cx, cy - r * 1.5); ctx.lineTo(cx, cy + r * 1.5); ctx.stroke();
    });
  };
  const colourBar = (ctx, plate, xs, x1, yc, ph) => {
    const flags = ['c', 'm', 'y', 'k', 'cm', 'cy', 'my', 'cmy']; const pw = (x1 - xs) / flags.length;
    flags.forEach((f, i) => { if (f.includes(plate)) ctx.fillRect(xs + i * pw, yc - ph / 2, pw - 2, ph); });
  };
  const stamp = (ctx, cx, cy, R, rot, label) => {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.translate(-cx, -cy);
    ctx.lineWidth = R * 0.07; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); ctx.lineWidth = R * 0.03; ctx.beginPath(); ctx.arc(cx, cy, R * 0.68, 0, 7); ctx.stroke();
    ctx.font = `800 ${R * 0.17}px ${F_D}`; arcText(ctx, 'ARCHIVED · FILED · SINCE 2006 · CSI DBIT · ', cx, cy, R * 0.8, -Math.PI / 2, R * 0.035);
    ctx.font = `900 ${R * 0.4}px ${F_D}`; ctx.textAlign = 'center'; ctx.fillText(label, cx, cy + R * 0.06);
    ctx.font = `500 ${R * 0.13}px ${F_M}`; ctx.fillText('EDITION 2026–27', cx, cy + R * 0.3);
    ctx.restore();
    const r = rng(5); ctx.fillStyle = '#000'; // ragged rubber
    for (let i = 0; i < 1100; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R * 1.12; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.6 + r() * R * 0.018, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fff';
  };

  /* page layout shared by the 2D plates and the tone-art in the shader (fractions of page height; y measured from the top) */
  PG.layout = function (kind, a) {
    if (kind === 'back') return a >= 1 ? { sph: { x: 1.0, y: 1.0, r: 0.36 }, disc: { x: 0.985, y: 1.04, r: 0.46 }, ring: 1.16 } : { sph: { x: 1.0, y: 1.0, r: 0.2 }, disc: { x: 1.0, y: 1.03, r: 0.26 }, ring: 1.16 };
    return a >= 1 ? { sph: { x: 0.715, y: 0.5, r: 0.215 }, disc: { x: 0.675, y: 0.54, r: 0.29 }, ring: 1.2 } : { sph: { x: 0.54, y: 0.3, r: 0.112 }, disc: { x: 0.5, y: 0.31, r: 0.15 }, ring: 1.2 };
  };

  function paintCover(ctx, plate, w, h, L) {
    const has = (s) => s.includes(plate); const land = w >= h * 0.95;
    const m = Math.min(h * 0.055, w * 0.09), sf = L.stripFrac * w, x0 = sf + m * 0.9, x1 = w - sf - m * 0.9, y0 = m * 1.1, y1 = h - m * 1.1, tw = x1 - x0;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.textBaseline = 'alphabetic';
    marks(ctx, w, h, m, x0, x1, y0, y1);
    colourBar(ctx, plate, land ? w * 0.56 : w * 0.42, x1, h - m * 0.58, m * 0.34);
    const sz = m * 0.2; ctx.font = `500 ${sz}px ${F_M}`;
    if (has('k')) tracked(ctx, land ? 'CSI-DBIT / COVER / EDITION 2026-27 / 4-COLOUR PROCESS' : 'CSI-DBIT / COVER / 2026-27', x0, m * 0.64, sz * 0.14, 'left');
    const words = [['y', 'YELLOW'], ['c', 'CYAN'], ['m', 'MAGENTA'], ['k', 'KEY']]; const wx = land ? w * 0.6 : w * 0.46;
    words.forEach(([p, t], i) => { if (p === plate) tracked(ctx, t, wx + i * (land ? w * 0.095 : w * 0.13), m * 0.64, sz * 0.14, 'left'); });
    // masthead
    const mh = land ? h * 0.028 : Math.min(h * 0.02, w * 0.036);
    if (has('k')) {
      ctx.font = `800 ${mh}px ${F_D}`; tracked(ctx, 'THE COMPUTER SOCIETY OF INDIA', x0, y0 + mh * 1.2, mh * 0.12, 'left');
      ctx.font = `500 ${mh * 0.6}px ${F_M}`;
      if (land) tracked(ctx, 'DBIT STUDENT CHAPTER · KURLA, MUMBAI', x1, y0 + mh * 1.15, mh * 0.08, 'right'); else tracked(ctx, 'DBIT STUDENT CHAPTER · KURLA', x0, y0 + mh * 2.3, mh * 0.06, 'left');
      const ry = y0 + (land ? h * 0.058 : mh * 3.3); ctx.fillRect(x0, ry, tw, h * 0.0065); ctx.fillRect(x0, ry + h * 0.0135, tw, h * 0.0022);
    }
    const ly = y0 + (land ? h * 0.088 : mh * 3.9);
    if (has('m')) ctx.fillRect(x0, ly, land ? h * 0.3 : tw * 0.62, land ? h * 0.034 : mh * 1.5);
    if (has('k')) { ctx.font = `800 ${mh * 0.62}px ${F_D}`; tracked(ctx, 'EDITION 2026–27', x0 + mh * 0.5, ly + (land ? h * 0.0235 : mh * 1.03), mh * 0.1, 'left'); ctx.font = `500 ${mh * 0.6}px ${F_M}`; if (land) tracked(ctx, 'SINCE 2006', x1, ly + h * 0.0235, mh * 0.1, 'right'); }
    // giant wordmark
    ctx.font = `900 100px ${F_D}`; const unit = ctx.measureText('CSI').width / 100; const fs = (tw * (land ? 0.6 : 0.94)) / unit; const base = y1 - (land ? h * 0.2 : h * 0.17);
    ctx.font = `900 ${fs}px ${F_D}`; ctx.textAlign = 'left';
    if (has('k')) ctx.fillText('CSI', x0 - fs * 0.02, base);
    if (has('c')) ctx.fillText('CSI', x0 - fs * 0.02 - h * 0.0045, base + h * 0.0045);
    // sub lines
    const s1 = land ? h * 0.022 : Math.min(h * 0.014, w * 0.03);
    if (has('k')) {
      ctx.font = `700 ${s1}px ${F_D}`; tracked(ctx, land ? 'LARGEST STUDENT CHAPTER IN DBIT' : 'LARGEST STUDENT CHAPTER', x0, base + s1 * 2.5, s1 * 0.16, 'left');
      ctx.font = `italic 400 ${s1 * 1.55}px ${F_T}`; ctx.fillText('Culture. Support. Integration.', x0, base + s1 * 5.2);
      ctx.font = `500 ${s1 * 0.62}px ${F_M}`; tracked(ctx, land ? 'INSIDE  EVENTS · FLAGSHIPS · REPORTS · TEAM · GALLERY · JOIN' : 'INSIDE  EVENTS · TEAM · JOIN', x0, y1 - s1 * 0.2, s1 * 0.1, 'left');
      ctx.save(); ctx.translate(x1 + (land ? m * 0.5 : m * 0.45), y1 - 0.02 * h); ctx.rotate(-Math.PI / 2); ctx.font = `500 ${s1 * 0.62}px ${F_M}`; tracked(ctx, 'PRINTED IN FOUR PASSES · Y C M K · CSI DBIT', 0, 0, s1 * 0.1, 'left'); ctx.restore();
    }
    if (has('m')) stamp(ctx, w * (land ? 0.8 : 0.72), h * (land ? 0.79 : 0.6), h * (land ? 0.1 : 0.062), -0.24, 'FILED');
  }

  function paintBack(ctx, plate, w, h, L) {
    const has = (s) => s.includes(plate); const land = w >= h * 0.95;
    const m = Math.min(h * 0.055, w * 0.09), sf = L.stripFrac * w, x0 = sf + m * 0.9, x1 = w - sf - m * 0.9, y0 = m * 1.1, y1 = h - m * 1.1;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
    marks(ctx, w, h, m, x0, x1, y0, y1); colourBar(ctx, plate, land ? w * 0.56 : w * 0.42, x1, h - m * 0.58, m * 0.34);
    const sz = m * 0.2; ctx.font = `500 ${sz}px ${F_M}`;
    if (has('k')) tracked(ctx, land ? 'CSI-DBIT / BACK COVER / EDITION 2026-27 / 4-COLOUR PROCESS' : 'CSI-DBIT / BACK COVER', x0, m * 0.64, sz * 0.14, 'left');
    [['y', 'YELLOW'], ['c', 'CYAN'], ['m', 'MAGENTA'], ['k', 'KEY']].forEach(([p, t], i) => { if (p === plate) tracked(ctx, t, (land ? w * 0.6 : w * 0.46) + i * (land ? w * 0.095 : w * 0.13), m * 0.64, sz * 0.14, 'left'); });
    if (has('k')) { // barcode-style bars, a printer's imprint
      const bx = x0, by = y1 - h * 0.1, bw = land ? w * 0.17 : w * 0.46, bh = h * 0.07, r = rng(9); let x = bx; ctx.fillStyle = '#fff';
      while (x < bx + bw) { const wd = (1 + Math.floor(r() * 3)) * (bw / 120); if (r() > 0.35) ctx.fillRect(x, by, wd, bh); x += wd + bw / 120; }
      ctx.font = `500 ${h * 0.0105}px ${F_M}`; tracked(ctx, 'CSI-DBIT-2026-27', bx, by + bh + h * 0.017, h * 0.0014, 'left');
      ctx.font = `500 ${h * 0.0105}px ${F_M}`; tracked(ctx, 'END OF RUN', x1, y0 + h * 0.012, h * 0.0014, 'right');
    }
    if (has('c')) { ctx.font = `900 ${h * (land ? 0.2 : 0.11)}px ${F_D}`; ctx.textAlign = 'right'; ctx.lineWidth = h * 0.0022; ctx.strokeText('CSI', x1, y0 + h * (land ? 0.3 : 0.2)); ctx.textAlign = 'left'; }
  }

  PG.makePlates = function (kind, w, h, L) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d', { willReadFrequently: true }); const out = new Uint8Array(w * h * 4);
    ['c', 'm', 'y', 'k'].forEach((pl, ci) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
      (kind === 'back' ? paintBack : paintCover)(ctx, pl, w, h, L);
      const id = ctx.getImageData(0, 0, w, h).data;
      for (let y = 0; y < h; y++) { const sy = h - 1 - y; for (let x = 0; x < w; x++) out[(y * w + x) * 4 + ci] = id[(sy * w + x) * 4]; }
    });
    const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
    return tex;
  };
})();
