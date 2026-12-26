/* ================= PressGL part C: scene, camera, lamp, render ================= */
(function () {
  'use strict';
  const PG = (window.PressGL = window.PressGL || {});
  const T = THREE, G = PG.GLSL;
  const SH = 11, PITCH = 0.5, FOV = 28, D2R = Math.PI/180;
  const clamp = PG.clamp, lerp = PG.lerp, sm = PG.smoother;

  const S = (PG.S = {
    p: 0, q: 0, scrollY: 0, coverY: 0, outY: 99999,
    edge: [0, 0, 0, 0], wet: [0, 0, 0, 0],
    reg: [[0, 0], [0, 0], [0, 0], [0, 0]],
    roll: 0, rollLift: 1,
    lampX: 0, lampY: 0, lampI: 1, shake: 0, fade: 0, ptrX: 0, ptrY: 0, time: 0, mode: 'cover'
  });

  let renderer = null, rt = null, scene = null, camera = null, postScene = null, postCam = null, postMat = null;
  let paper = null, bed = null, press = null, carriage = null, lifter = null, dust = null, B = null;
  let coverTex = null, backTex = null, fibre = null, LC = null, LB = null;
  const U = {};
  const v3 = (x, y, z) => new T.Vector3(x, y, z);

  function shared() {
    U.uLampPos = { value: v3(0, 8, 0) }; U.uLampCol = { value: v3(1.7, 1.34, 0.92) }; U.uAmb = { value: v3(0.10, 0.11, 0.14) };
    U.uRimCol = { value: v3(0.10, 0.15, 0.26) }; U.uFall = { value: 0.008 }; U.uLampI = { value: 1 }; U.uCam = { value: v3(0, 20, 0) };
    U.uFogD = { value: 0.00012 }; U.uFogCol = { value: v3(0.02, 0.016, 0.014) }; U.uRoll = { value: v3(0.66, 0, 0.62) }; U.uRollOn = { value: 0 };
    U.uFibre = { value: null }; U.uSH = { value: SH }; U.uSW = { value: 15 }; U.uPitch = { value: PITCH }; U.uStripW = { value: 0.5 }; U.uHoleR = { value: 0.09 };
  }

  PG.init = function (canvas) {
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    } catch (e) { return { ok: false, err: e }; }
    if (!renderer.getContext()) return { ok: false };
    renderer.setClearColor(0x050403, 1);
    renderer.autoClear = true;
    shared();
    fibre = PG.makeFibre(512); U.uFibre.value = fibre;

    scene = new T.Scene();
    camera = new T.PerspectiveCamera(FOV, 1, 0.5, 400);

    const paperU = Object.assign({}, U, {
      uPlates: { value: null }, uFoldA: { value: 0.15 }, uPageMin: { value: -3 }, uPageMax: { value: 3 }, uGreekAbove: { value: 0 }, uGreekBelow: { value: 1 },
      uArtMode: { value: 0 }, uBump: { value: 0.0045 }, uDeb: { value: 0.04 },
      uEdge: { value: new T.Vector4() }, uWet: { value: new T.Vector4() },
      uRegC: { value: new T.Vector2() }, uRegM: { value: new T.Vector2() }, uRegY: { value: new T.Vector2() }, uRegK: { value: new T.Vector2() },
      uTexel: { value: new T.Vector2(1 / 1400, 1 / 1000) }, uSph: { value: v3(0.7, 0.5, 0.2) }, uDisc: { value: v3(0.7, 0.5, 0.3) }, uRing: { value: 1.2 }
    });
    paper = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({
      uniforms: paperU, vertexShader: G.PAPER_V, fragmentShader: G.PAPER_F, transparent: true, side: T.DoubleSide, extensions: { derivatives: true }
    }));
    paper.frustumCulled = false; paper.renderOrder = 2; scene.add(paper);

    const bedU = Object.assign({}, U, { uShMin: { value: -3 }, uShMax: { value: 3 }, uWebZ: { value: 0 } });
    const bg = new T.PlaneGeometry(260, 260); bg.rotateX(-Math.PI/2);
    bed = new T.Mesh(bg, new T.ShaderMaterial({ uniforms: bedU, vertexShader: G.BED_V, fragmentShader: G.BED_F }));
    bed.position.y = -1.1; bed.frustumCulled = false; bed.renderOrder = 0; scene.add(bed);

    const metal = (base, brush) => new T.ShaderMaterial({ uniforms: Object.assign({}, U, { uBase: { value: base }, uBrush: { value: brush } }), vertexShader: G.METAL_V, fragmentShader: G.METAL_F });
    const mRoll = metal(v3(0.80, 0.82, 0.86), 0.7), mBody = metal(v3(0.30, 0.31, 0.34), 0.5);
    press = new T.Group(); scene.add(press);
    carriage = new T.Group(); press.add(carriage);
    lifter = new T.Group(); carriage.add(lifter);
    press.userData = { mRoll, mBody };

    const seeds = new Float32Array(420 * 4), pos = new Float32Array(420 * 3), r = PG.rng(31);
    for (let i = 0; i < 420; i++) {
      pos[i * 3] = (r() - 0.5) * 52; pos[i * 3 + 1] = r() * 15; pos[i * 3 + 2] = (r() - 0.5) * 52;
      seeds[i * 4] = r(); seeds[i * 4 + 1] = r(); seeds[i * 4 + 2] = 0.5 + r() * r() * 3.2; seeds[i * 4 + 3] = 0.35 + r() * 0.65;
    }
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(pos, 3)); dg.setAttribute('aSeed', new T.BufferAttribute(seeds, 4));
    dust = new T.Points(dg, new T.ShaderMaterial({
      uniforms: Object.assign({}, U, { uTime: { value: 0 }, uScale: { value: 300 }, uDust: { value: 1 } }), vertexShader: G.DUST_V, fragmentShader: G.DUST_F,
      transparent: true, depthWrite: false, blending: T.AdditiveBlending
    }));
    dust.frustumCulled = false; dust.renderOrder = 3; scene.add(dust);

    postScene = new T.Scene(); postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    postMat = new T.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, uRes: { value: new T.Vector2(1, 1) }, uTime: { value: 0 }, uBlur: { value: 1 }, uFocus: { value: 0.46 }, uBloom: { value: 0.5 },
        uFade: { value: 0 }, uShake: { value: 0 }, uVig: { value: 0.8 }, uGrade: { value: 1 } },
      vertexShader: G.POST_V, fragmentShader: G.POST_F, depthTest: false, depthWrite: false
    });
    const pq = new T.Mesh(new T.PlaneGeometry(2, 2), postMat); pq.frustumCulled = false; postScene.add(pq);
    return { ok: true, webgl2: renderer.capabilities.isWebGL2 };
  };

  function webGeo(SW) {
    const nx = 4, rows = 7 * 16, pos = new Float32Array((nx + 1) * (rows + 1) * 3); let k = 0;
    for (let j = 0; j <= rows; j++) { const z = (-3.5 + j/16)*SH; for (let i = 0; i <= nx; i++) { pos[k++] = (i/nx - 0.5)*SW; pos[k++] = 0; pos[k++] = z; } }
    const idx = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < nx; i++) { const a = j*(nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  }

  function buildPress(SW) {
    const { mRoll, mBody } = press.userData;
    [lifter, carriage, press].forEach((g) => { for (let i = g.children.length - 1; i >= 0; i--) { const c = g.children[i]; if (c.isMesh) { g.remove(c); c.geometry.dispose(); } } });
    const RR = 0.62, len = SW + 1.0;
    const rg = new T.CylinderGeometry(RR, RR, len, 56, 1); rg.rotateZ(Math.PI/2);
    const roller = new T.Mesh(rg, mRoll); roller.position.y = RR + 0.04; lifter.add(roller);
    [-1, 1].forEach((s) => {
      const ag = new T.CylinderGeometry(0.15, 0.15, 0.8, 20); ag.rotateZ(Math.PI/2);
      const ax = new T.Mesh(ag, mBody); ax.position.set(s*(SW/2 + 0.62), RR + 0.04, 0); lifter.add(ax);
      const cap = new T.CylinderGeometry(0.34, 0.34, 0.12, 28); cap.rotateZ(Math.PI/2);
      const cp = new T.Mesh(cap, mBody); cp.position.set(s*(SW/2 + 0.5), RR + 0.04, 0); lifter.add(cp);
      const blk = new T.Mesh(new T.BoxGeometry(0.5, 2.0, 1.2), mBody); blk.position.set(s*(SW/2 + 1.15), 0.34, 0); carriage.add(blk);
      const rail = new T.Mesh(new T.BoxGeometry(0.42, 0.3, SH*2.6), mBody); rail.position.set(s*(SW/2 + 1.15), -0.78, 0); press.add(rail);
    });
  }

  PG.build = function (Lay) {
    const k = SH/Lay.P, SW = SH*Lay.W/Lay.P, A = SW/SH;
    B = Object.assign({}, Lay, { k, SW, A, hD: Lay.vh*k/(2*Math.tan(FOV*D2R/2)) });
    U.uSW.value = SW; U.uStripW.value = Lay.strip*k; U.uHoleR.value = Math.max(0.07, Lay.hole*k/2);
    U.uPitch.value = Lay.pitch*k;
    paper.geometry.dispose(); paper.geometry = webGeo(SW);
    buildPress(SW);
    const ph = clamp(Math.round(Lay.P*Math.min(Lay.dpr, 1.5)), 640, PG.level >= 2 ? 1000 : 1400), pw = Math.round(ph*A);
    LC = Object.assign(PG.layout('cover', A), { stripFrac: Lay.strip/Lay.W });
    LB = Object.assign(PG.layout('back', A), { stripFrac: Lay.strip/Lay.W });
    if (coverTex) coverTex.dispose(); if (backTex) backTex.dispose();
    coverTex = PG.makePlates('cover', pw, ph, LC); backTex = PG.makePlates('back', pw, ph, LB);
    if (!renderer.capabilities.isWebGL2) [coverTex, backTex].forEach((t) => { t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.needsUpdate = true; });
    paper.material.uniforms.uTexel.value.set(1/pw, 1/ph);
    PG.resize(Lay.vw, Lay.vh, Lay.dpr);
    PG.built = true;
  };

  /* quality levels: the scene never changes, only how many pixels / taps it costs */
  const LV = [
    { dpr: 1.0, samples: 2, blur: 1.0, bloom: 1.0, dust: 420 },
    { dpr: 0.85, samples: 2, blur: 1.0, bloom: 1.0, dust: 300 },
    { dpr: 0.7, samples: 2, blur: 1.0, bloom: 0.8, dust: 200 },
    { dpr: 0.55, samples: 0, blur: 0.6, bloom: 0, dust: 120 }
  ];
  PG.level = 0; PG.maxLevel = LV.length - 1;
  PG.setLevel = function (n) { n = clamp(n, 0, LV.length - 1); if (n === PG.level) return; PG.level = n; if (B) PG.resize(B.vw, B.vh, B.dpr); };
  PG.resize = function (vw, vh, dpr) {
    if (!renderer) return;
    const lv = LV[PG.level], eff = Math.max(0.5, dpr*lv.dpr);
    renderer.setPixelRatio(eff); renderer.setSize(vw, vh, false);
    camera.aspect = vw/vh; camera.updateProjectionMatrix();
    const w = Math.round(vw*eff), h = Math.round(vh*eff);
    if (rt) rt.dispose();
    if (renderer.capabilities.isWebGL2 && lv.samples > 0) { rt = new T.WebGLMultisampleRenderTarget(w, h, { format: T.RGBAFormat }); rt.samples = lv.samples; }
    else rt = new T.WebGLRenderTarget(w, h, { format: T.RGBAFormat });
    rt.texture.minFilter = T.LinearFilter; rt.texture.magFilter = T.LinearFilter; rt.texture.generateMipmaps = false;
    postMat.uniforms.tDiffuse.value = rt.texture; postMat.uniforms.uRes.value.set(w, h);
    dust.material.uniforms.uScale.value = 300*(vh*eff/900);
    dust.geometry.setDrawRange(0, lv.dust);
  };

  const sph = (T_, phi, psi, d) => v3(T_.x + d*Math.cos(phi)*Math.sin(psi), T_.y + d*Math.sin(phi), T_.z + d*Math.cos(phi)*Math.cos(psi));
  const _ray = v3(0, 0, 0);

  PG.frame = function (time) {
    if (!B || !renderer) return;
    S.time = time;
    const { vw, vh, P, k, SW } = B, mobile = vw < 900;
    let mode = 'mid';
    if (S.coverY > -P*0.999) mode = 'cover';
    if (S.outY < vh) mode = 'outro';
    S.mode = mode;
    const slotY = mode === 'outro' ? S.outY : S.coverY;
    const meshZ = (S.scrollY + slotY + P/2)*k;
    const dockZ = (S.scrollY + vh/2)*k;
    const T_d = v3(0, 0, dockZ);

    let e = 1;
    let pB;
    if (mode === 'cover') { e = sm(S.p); pB = { phi: (mobile ? 38 : 31)*D2R, psi: -9*D2R, d: mobile ? 25 : 34, T: mobile ? v3(0, 0, meshZ + 3.0) : v3(-4.7, 0, meshZ + 0.8) }; }
    else if (mode === 'outro') { e = 1 - sm(S.q); pB = { phi: 36*D2R, psi: 11*D2R, d: mobile ? 31 : 36, T: mobile ? v3(0, 0, meshZ - 6.5) : v3(1.6, 0, meshZ - 6.2) }; }
    else pB = { phi: 90*D2R, psi: 0, d: B.hD, T: T_d };
    const w = 1 - e;
    const Tt = v3(lerp(pB.T.x, T_d.x, e), 0, lerp(pB.T.z, T_d.z, e));
    const phi = lerp(pB.phi, 90*D2R, e) + (-S.ptrY*0.022 + Math.sin(time*0.13)*0.006)*w;
    const psi = lerp(pB.psi, 0, e) + (S.ptrX*0.04 + Math.sin(time*0.17)*0.012)*w;
    const d = lerp(pB.d + Math.sin(time*0.11)*0.4*w, B.hD, e);
    camera.position.copy(sph(Tt, phi, psi, d));
    camera.up.set(0, 1 - e, -e).normalize();
    camera.lookAt(Tt); camera.updateMatrixWorld();
    U.uCam.value.copy(camera.position);

    _ray.set((S.lampX/vw)*2 - 1, -((S.lampY/vh)*2 - 1), 0.5).unproject(camera).sub(camera.position).normalize();
    let hx = Tt.x, hz = Tt.z;
    if (_ray.y < -0.02) { const tt = -camera.position.y/_ray.y; hx = camera.position.x + _ray.x*tt; hz = camera.position.z + _ray.z*tt; }
    const lampH = lerp(13, 7.0, w);
    U.uLampPos.value.set(hx + Math.sin(time*0.7)*0.18*w, lampH, hz + Math.cos(time*0.55)*0.14*w);
    U.uFall.value = lerp(0.0016, 0.008, w);
    U.uLampCol.value.set(lerp(1.34, 1.62, w), lerp(1.28, 1.36, w), lerp(1.16, 1.02, w));
    U.uLampI.value = S.lampI;
    U.uFogD.value = 0.00012*w;

    const pu = paper.material.uniforms, bu = bed.material.uniforms;
    paper.visible = mode !== 'mid';
    const outro = mode === 'outro';
    pu.uPageMin.value = -3; pu.uPageMax.value = outro ? 0 : 3;
    pu.uGreekAbove.value = outro ? 1 : 0; pu.uGreekBelow.value = outro ? 0 : 1;
    pu.uArtMode.value = outro ? 1 : 0;
    const L = outro ? LB : LC;
    pu.uSph.value.set(L.sph.x, L.sph.y, L.sph.r); pu.uDisc.value.set(L.disc.x, L.disc.y, L.disc.r); pu.uRing.value = L.ring;
    pu.uPlates.value = outro ? backTex : coverTex;
    paper.position.z = meshZ;
    const ed = outro ? [1.2, 1.2, 1.2, 1.2] : S.edge;
    pu.uEdge.value.set(ed[0], ed[1], ed[2], ed[3]);
    const wt = outro ? [0, 0, 0, 0] : S.wet;
    pu.uWet.value.set(wt[0], wt[1], wt[2], wt[3]);
    const rg = outro ? [[0, 0], [0, 0], [0, 0], [0, 0]] : S.reg;
    pu.uRegC.value.set(rg[0][0], rg[0][1]); pu.uRegM.value.set(rg[1][0], rg[1][1]); pu.uRegY.value.set(rg[2][0], rg[2][1]); pu.uRegK.value.set(rg[3][0], rg[3][1]);

    bu.uShMin.value = mode === 'mid' ? -100 : -3; bu.uShMax.value = mode === 'mid' ? 100 : (outro ? 0 : 3);
    bu.uWebZ.value = outro ? meshZ : (S.scrollY + S.coverY + P/2)*k;
    bed.position.z = Tt.z; bed.position.x = 0;

    const showPress = mode === 'cover' && S.p < 0.995;
    press.visible = showPress; press.position.z = meshZ;
    const lift = S.rollLift*1.7 + e*e*9;
    carriage.position.z = (S.roll - 0.5)*SH; lifter.position.y = lift;
    U.uRollOn.value = showPress ? 1 : 0;
    U.uRoll.value.set(0.66 + lift, meshZ + carriage.position.z, 0.62);

    dust.position.set(0, 0, mode === 'mid' ? dockZ : meshZ);
    dust.material.uniforms.uTime.value = time; dust.material.uniforms.uDust.value = 0.3 + 0.7*w;

    const pm = postMat.uniforms;
    pm.uTime.value = time; pm.uBlur.value = w*(outro ? 0.7 : 1)*LV[PG.level].blur; pm.uFocus.value = 0.46; pm.uBloom.value = 0.5*S.lampI*LV[PG.level].bloom;
    pm.uFade.value = S.fade; pm.uShake.value = S.shake; pm.uVig.value = lerp(0.22, 0.85, w); pm.uGrade.value = lerp(0.45, 1, w);

    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  };

  PG.diag = function () {
    const out = [];
    if (!renderer) return out;
    [['paper', paper && paper.material], ['bed', bed && bed.material], ['dust', dust && dust.material], ['post', postMat], ['roller', press && press.userData.mRoll]].forEach(([n, m]) => {
      if (!m) return; const pr = renderer.properties.get(m).currentProgram; const dg = pr && pr.diagnostics;
      out.push(n + ':' + (pr ? (dg && dg.runnable === false ? 'FAIL ' + (dg.programLog || '') + (dg.fragmentShader && dg.fragmentShader.log || '') + (dg.vertexShader && dg.vertexShader.log || '') : 'ok') : 'none'));
    });
    return out;
  };
})();
