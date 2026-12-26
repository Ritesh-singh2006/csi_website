/* ================= PressGL part B1: shared GLSL + the paper shader ================= */
(function () {
  'use strict';
  const PG = (window.PressGL = window.PressGL || {});
  const SH_ = {};
  PG.GLSL = SH_;

  SH_.COMMON = `
uniform vec3 uLampPos; uniform vec3 uLampCol; uniform vec3 uAmb; uniform vec3 uRimCol;
uniform float uFall; uniform float uLampI; uniform vec3 uCam; uniform float uFogD; uniform vec3 uFogCol;
uniform vec3 uRoll; uniform float uRollOn;
const vec3 RIMDIR = vec3(-0.55, 0.55, -0.62);
float sstep(float a, float b, float x){ float t = clamp((x-a)/(b-a), 0.0, 1.0); return t*t*(3.0-2.0*t); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float lampAtt(vec3 P, out vec3 L){
  vec3 d = uLampPos - P; float dist = length(d); L = d/max(dist, 1e-3);
  return uLampI/(1.0 + uFall*dist*dist) * sstep(0.30, 0.78, L.y);
}
vec3 softclip(vec3 x){ vec3 hi = 0.78 + 0.22*(1.0-exp(-(x-0.78)/0.22)); return mix(x, hi, step(0.78, x)); }
vec3 fogMix(vec3 c, vec3 P){ float d = length(P-uCam); float f = 1.0-exp(-d*d*uFogD); return mix(c, uFogCol, f); }
float rollShadow(vec3 P, vec3 L){
  vec2 p = vec2(P.y, P.z); vec2 l = vec2(L.y, L.z); vec2 a = vec2(uRoll.x, uRoll.y);
  float t = max(dot(a-p, l)/max(dot(l,l), 1e-4), 0.0);
  float d = length(p + l*t - a);
  float pen = uRoll.z*0.55 + t*0.035;
  float s = sstep(uRoll.z*0.5 - pen*0.5, uRoll.z + pen, d);
  return mix(1.0, s, uRollOn);
}
`;

  SH_.PAPER_V = `
uniform float uSH; uniform float uFoldA;
varying vec3 vW; varying vec2 vL;
void main(){
  float zl = position.z;
  float t = zl/uSH + 0.5;
  float f = abs(mod(t, 2.0) - 1.0)*2.0 - 1.0;
  vec3 p = vec3(position.x, uFoldA*f, zl);
  vL = vec2(position.x, zl);
  vec4 wp = modelMatrix*vec4(p, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix*viewMatrix*wp;
}
`;

  SH_.PAPER_F = SH_.COMMON + `
uniform sampler2D uPlates; uniform sampler2D uFibre;
uniform float uSH, uSW, uPitch, uStripW, uHoleR, uFoldA;
uniform float uPageMin, uPageMax, uGreekAbove, uGreekBelow, uArtMode, uBump, uDeb;
uniform vec4 uEdge, uWet;
uniform vec2 uRegC, uRegM, uRegY, uRegK, uTexel;
uniform vec3 uSph, uDisc; uniform float uRing;
varying vec3 vW; varying vec2 vL;

const vec3 INK_C = vec3(0.07, 0.66, 0.93);
const vec3 INK_M = vec3(0.93, 0.08, 0.54);
const vec3 INK_Y = vec3(1.00, 0.90, 0.05);
const vec3 INK_K = vec3(0.10, 0.095, 0.11);

float htDot(vec2 q, float cov, float ang, float cell, float rnd){
  float ca = cos(ang), sa = sin(ang);
  vec2 p = mat2(ca, -sa, sa, ca)*q/cell;
  vec2 f = abs(fract(p) - 0.5);
  float n = mix(12.0, 2.0, rnd);
  float shape = pow(pow(f.x, n) + pow(f.y, n), 1.0/n);
  float thr = mix(0.5*sqrt(cov), sqrt(cov/3.14159), rnd);
  thr = mix(thr, 0.74, sstep(0.78, 1.0, cov)*rnd);
  float aa = fwidth(shape)*0.9 + 1e-4;
  float dotv = sstep(thr + aa, thr - aa, shape)*step(0.003, cov);
  float cpp = length(fwidth(q))/cell;            // screen-space cell frequency: fade to flat tone when too fine
  return mix(dotv, cov, sstep(0.22, 0.6, cpp));
}

vec4 rampCover(float t){
  vec4 c = vec4(1.0, 0.85, 0.15, 0.62);
  c = mix(c, vec4(0.90, 0.88, 0.00, 0.08), sstep(0.00, 0.26, t));
  c = mix(c, vec4(0.05, 0.95, 0.45, 0.00), sstep(0.26, 0.50, t));
  c = mix(c, vec4(0.00, 0.62, 1.00, 0.00), sstep(0.50, 0.70, t));
  c = mix(c, vec4(0.00, 0.04, 0.92, 0.00), sstep(0.70, 0.88, t));
  c = mix(c, vec4(0.00, 0.00, 0.20, 0.00), sstep(0.88, 1.00, t));
  return c;
}
vec4 rampBack(float t){
  vec4 c = vec4(0.90, 0.75, 0.10, 0.82);
  c = mix(c, vec4(1.00, 0.60, 0.00, 0.10), sstep(0.00, 0.30, t));
  c = mix(c, vec4(0.70, 0.00, 0.15, 0.00), sstep(0.30, 0.62, t));
  c = mix(c, vec4(0.10, 0.00, 0.80, 0.00), sstep(0.62, 0.86, t));
  c = mix(c, vec4(0.00, 0.00, 0.15, 0.00), sstep(0.86, 1.00, t));
  return c;
}

vec4 art(vec2 q, float A){
  float cell = 0.0086;
  vec2 dc = vec2(uDisc.x*A, uDisc.y);
  vec2 dv = (q + uRegY - dc)/uDisc.z;
  float dd = length(dv);
  float aaD = fwidth(dd)*1.2 + 1e-4;
  float inD = 1.0 - sstep(1.0 - aaD, 1.0 + aaD, dd);
  float gdir = dot((q - dc)/uDisc.z, vec2(0.55, 0.83))*0.5 + 0.5;
  float dcc = 0.85*sstep(0.25, 1.0, gdir);
  float dotC = htDot(q + uRegC, dcc, 0.2618, cell*1.25, 1.0);
  vec4 cov = vec4(dotC*inD, 0.0, inD, 0.0);

  vec2 sc = vec2(uSph.x*A, uSph.y);
  vec2 d = (q - sc)/uSph.z;
  float rr = length(d);
  float aaS = fwidth(rr)*1.2 + 1e-4;
  float inS = 1.0 - sstep(1.0 - aaS, 1.0 + aaS, rr);
  float z = sqrt(max(1.0 - rr*rr, 0.0));
  vec3 n = vec3(d.x, -d.y, z);
  float tone = clamp(dot(n, normalize(vec3(-0.52, 0.60, 0.60)))*0.64 + 0.42 + (1.0 - z)*0.08, 0.0, 1.0);
  vec4 cm = uArtMode > 0.5 ? rampBack(tone) : rampCover(tone);
  float rnd = sstep(-0.9, 0.9, d.x);
  vec4 sph = vec4(htDot(q + uRegC, cm.x, 0.2618, cell, rnd), htDot(q + uRegM, cm.y, 1.309, cell, rnd),
                  htDot(q + uRegY, cm.z, 0.0, cell, rnd),    htDot(q + uRegK, cm.w, 0.7854, cell, rnd));
  cov = mix(cov, sph, inS);

  float ang = atan(d.y, d.x);
  float rd = abs(rr - uRing)*uSph.z;
  float aaR = fwidth(rd)*1.1 + 1e-4;
  float ringLine = (1.0 - sstep(0.0012 - aaR, 0.0012 + aaR, rd))*step(0.45, fract(ang*4.4563));
  vec2 sp = sc + uSph.z*uRing*vec2(cos(0.62), -sin(0.62));
  float sat = 1.0 - sstep(0.0085, 0.0105, length(q - sp));
  vec2 sp2 = sc + uSph.z*uRing*vec2(cos(2.35), -sin(2.35));
  float sat2 = 1.0 - sstep(0.0165, 0.0185, length(q - sp2));
  cov.w = max(cov.w, max(ringLine, sat));
  cov.y = max(cov.y, sat2);
  return clamp(cov, 0.0, 1.0);
}

vec4 greek(vec2 q, float A, float pgI){
  float sd = hash12(vec2(pgI*3.17, 9.1));
  float mx = uStripW/uSH + 0.05;
  float inX = step(mx, q.x)*step(q.x, A - mx);
  float x = (q.x - mx)/(A - 2.0*mx);
  float title = step(0.085, q.y)*step(q.y, 0.125)*step(x, 0.28 + 0.4*hash12(vec2(sd, 1.0)));
  float col2 = step(0.54, x);
  float inCol = step(x, 0.48) + col2;
  float xc = col2 > 0.5 ? (x - 0.54)/0.46 : x/0.48;
  float ry = (q.y - 0.20)/0.032; float row = floor(ry); float lt = fract(ry);
  float ln = step(0.34, lt)*step(lt, 0.66)*step(0.0, row)*step(row, 21.0);
  float len = 0.55 + 0.45*hash12(vec2(row + col2*31.0, sd*41.0));
  float gap = step(0.2, hash12(vec2(row*1.7, sd*13.0 + col2)));
  float blk = col2*step(x, 1.0)*step(0.60, q.y)*step(q.y, 0.86);
  float body = ln*gap*inCol*step(xc, len)*step(0.0, xc)*(1.0 - blk);
  float foot = step(0.93, q.y)*step(q.y, 0.936)*step(0.44, x)*step(x, 0.56);
  float pick = floor(sd*3.0);
  float k = (title + body + foot)*inX;
  return vec4(blk*step(pick, 0.5)*inX, blk*step(0.5, pick)*step(pick, 1.5)*inX, blk*step(1.5, pick)*inX, min(k, 1.0));
}

void main(){
  float t = vL.y/uSH + 0.5;
  float pg = floor(t);
  float v = fract(t);
  if (pg < uPageMin - 0.5 || pg > uPageMax + 0.5) discard;
  float A = uSW/uSH;
  vec2 q = vec2((vL.x/uSW + 0.5)*A, v);
  vec3 P = vW;

  float s = mod(t, 2.0);
  float dydz = uFoldA*2.0*sign(s - 1.0)/uSH;
  vec3 N = normalize(vec3(0.0, 1.0, -dydz*2.4));
  float dcr = min(v, 1.0 - v)*uSH;
  float cIdx = v < 0.5 ? pg : pg + 1.0;
  float valley = mod(abs(cIdx), 2.0);

  vec4 fib = texture2D(uFibre, vL*0.14);
  vec4 fib2 = texture2D(uFibre, vL*0.43 + 0.37);
  vec2 qC = q + uRegC, qM = q + uRegM, qY = q + uRegY, qK = q + uRegK;
  vec2 uvC = vec2(qC.x/A, 1.0 - qC.y), uvM = vec2(qM.x/A, 1.0 - qM.y), uvY = vec2(qY.x/A, 1.0 - qY.y), uvK = vec2(qK.x/A, 1.0 - qK.y);
  vec4 pl4 = vec4(texture2D(uPlates, uvC).r, texture2D(uPlates, uvM).g, texture2D(uPlates, uvY).b, texture2D(uPlates, uvK).a);
  vec2 e = uTexel*2.0;
  float kR = texture2D(uPlates, uvK + vec2(e.x, 0.0)).a, kL = texture2D(uPlates, uvK - vec2(e.x, 0.0)).a;
  float kU = texture2D(uPlates, uvK + vec2(0.0, e.y)).a, kD = texture2D(uPlates, uvK - vec2(0.0, e.y)).a;
  float gx = (kR - kL)/(2.0*e.x)/uSW;
  float gz = -(kU - kD)/(2.0*e.y)/uSH;

  vec4 pm = vec4(1.0 - sstep(uEdge.x - 0.001, uEdge.x + 0.002, v), 1.0 - sstep(uEdge.y - 0.001, uEdge.y + 0.002, v),
                 1.0 - sstep(uEdge.z - 0.001, uEdge.z + 0.002, v), 1.0 - sstep(uEdge.w - 0.001, uEdge.w + 0.002, v));
  vec4 dvv = (vec4(v) - uEdge)*150.0;
  vec4 bead = exp(-dvv*dvv)*step(vec4(0.002), uEdge)*step(uEdge, vec4(0.995));

  float onCover = 1.0 - abs(sign(pg));
  float gOn = step(0.5, uGreekAbove)*step(pg, -0.5) + step(0.5, uGreekBelow)*step(0.5, pg);
  vec4 a4 = onCover > 0.5 ? art(q, A) : vec4(0.0);
  vec4 gk = gOn > 0.5 ? greek(q, A, pg) : vec4(0.0);
  vec4 cov = max(pl4, a4)*pm*onCover + gk*gOn;

  vec3 paper = vec3(0.946, 0.941, 0.914);
  paper *= 1.0 + (fib.r - 0.5)*0.055 + (fib.g - 0.5)*0.04 + (fib2.g - 0.5)*0.025;
  paper *= 1.0 - fib.a*0.05;
  vec3 col = paper;
  float inkAny = max(max(cov.x, cov.y), max(cov.z, cov.w));
  col *= mix(vec3(1.0), INK_Y, cov.z*0.98);
  col *= mix(vec3(1.0), INK_C, cov.x*0.98);
  col *= mix(vec3(1.0), INK_M, cov.y*0.98);
  col *= mix(vec3(1.0), INK_K, cov.w*0.98);
  col *= 1.0 + ((fib.b - 0.5)*0.12 + (fib.r - 0.5)*0.08)*inkAny;
  col = mix(col, col*(0.82 + 0.5*fib2.b), inkAny*0.25);

  float xs = abs(vL.x);
  float cx = uSW*0.5 - uStripW*0.5;
  vec2 hv = vec2(xs - cx, mod(vL.y + uSH*0.5, uPitch) - uPitch*0.5);
  float dh = length(hv);
  float aaH = fwidth(dh)*0.9 + 1e-4;
  float holeA = sstep(uHoleR - aaH, uHoleR + aaH, dh);
  float rimz = 1.0 - sstep(uHoleR, uHoleR + 0.05, dh);
  vec2 rdir = dh > 1e-4 ? hv/dh : vec2(0.0);
  rdir.x *= sign(vL.x);
  col *= 0.70 + 0.30*sstep(uHoleR, uHoleR + 0.035, dh);
  float pv = sstep(0.016, 0.004, abs(xs - (uSW*0.5 - uStripW)))*step(0.4, fract((vL.y + uSH*0.5)/0.14));
  float pf = sstep(0.022, 0.006, dcr)*step(0.45, fract(vL.x/0.16 + 0.3));
  col *= 1.0 - 0.42*pv - 0.5*pf;
  col *= 0.86 + 0.14*sstep(0.0, 0.06, uSW*0.5 - xs);

  float hgt = (fib.g - 0.5)*0.55 + (fib.b - 0.5)*0.45 + fib.a*0.4 + (fib2.b - 0.5)*0.3;
  vec3 sx = dFdx(P), sy = dFdy(P);
  vec3 r1 = cross(sy, N), r2 = cross(N, sx);
  float det = dot(sx, r1);
  vec3 grad = sign(det)*(dFdx(hgt)*r1 + dFdy(hgt)*r2);
  N = normalize(abs(det)*N - uBump*grad);
  N = normalize(N + vec3(gx*uDeb, 0.0, gz*uDeb)*pm.w*onCover);
  N = normalize(N - vec3(rdir.x, 0.0, rdir.y)*rimz*0.9);

  vec3 Ld; float la = lampAtt(P, Ld);
  float sh = rollShadow(P, Ld);
  float ndl = dot(N, Ld);
  float diff = max((ndl + 0.15)/1.15, 0.0);
  float ao = 1.0 - (0.34*valley + 0.10*(1.0 - valley))*exp(-dcr/0.5);
  float rim = max(dot(N, RIMDIR), 0.0);
  vec3 lit = uAmb*(0.62 + 0.38*N.y)*ao + uLampCol*(la*diff*sh*(0.92 + 0.08*ao)) + uRimCol*rim*ao;

  float wetAmt = clamp(dot(uWet, cov) + dot(bead, vec4(1.0))*0.5, 0.0, 1.6);
  col *= 1.0 - 0.07*min(wetAmt, 1.0);
  vec3 V = normalize(uCam - P); vec3 H = normalize(Ld + V);
  float ndh = max(dot(N, H), 0.0);
  float spec = pow(ndh, 16.0)*0.03 + inkAny*pow(ndh, 50.0)*0.06 + wetAmt*(pow(ndh, 200.0)*1.4 + pow(ndh, 30.0)*0.22);
  vec3 outc = col*lit + uLampCol*la*sh*spec;
  gl_FragColor = vec4(softclip(fogMix(outc, P)), holeA);
}
`;
})();
