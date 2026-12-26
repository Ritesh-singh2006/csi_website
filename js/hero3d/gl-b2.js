/* ================= PressGL part B2: bed, metal, dust, post ================= */
(function () {
  'use strict';
  const G = (window.PressGL = window.PressGL || {}).GLSL;
  const C = G.COMMON;

  G.BED_V = `
varying vec3 vW;
void main(){ vec4 wp = modelMatrix*vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix*viewMatrix*wp; }
`;

  G.BED_F = C + `
uniform sampler2D uFibre;
uniform float uSH, uSW, uPitch, uStripW, uHoleR, uShMin, uShMax, uWebZ;
varying vec3 vW;
float webCover(vec2 lp, float soft){
  float t = lp.y/uSH + 0.5; float pg = floor(t);
  float vis = step(uShMin - 0.5, pg)*step(pg, uShMax + 0.5);
  float ex = sstep(uSW*0.5 + soft, uSW*0.5 - soft, abs(lp.x));
  float cx = uSW*0.5 - uStripW*0.5;
  vec2 hv = vec2(abs(lp.x) - cx, mod(lp.y + uSH*0.5, uPitch) - uPitch*0.5);
  float hole = sstep(uHoleR - soft*0.35, uHoleR + soft*0.35, length(hv));
  return vis*ex*hole;
}
void main(){
  vec3 P = vW; vec3 N = vec3(0.0, 1.0, 0.0);
  vec4 g1 = texture2D(uFibre, vec2(P.x*0.045, P.z*0.8));
  vec4 g2 = texture2D(uFibre, P.xz*0.03);
  vec4 g3 = texture2D(uFibre, vec2(P.x*0.6, P.z*0.011));
  float brushed = g1.g*0.55 + g1.b*0.45;
  vec3 alb = vec3(0.105, 0.096, 0.088)*(0.72 + 0.7*brushed) + vec3(0.03)*g2.a + vec3(0.012)*(g2.r - 0.5);
  float sz = abs(fract(P.z/4.4 + 0.5) - 0.5)*4.4;
  float slot = sstep(0.36, 0.30, sz); float lip = sstep(0.46, 0.40, sz) - slot;
  alb *= 1.0 - 0.9*slot; alb += vec3(0.05, 0.045, 0.04)*lip;
  float under = webCover(vec2(P.x, P.z - uWebZ), 1.4);
  alb *= 1.0 - 0.55*under;
  vec3 Ld; float la = lampAtt(P, Ld);
  vec3 hit = P + Ld*((0.0 - P.y)/max(Ld.y, 0.05));
  float cover = webCover(vec2(hit.x, hit.z - uWebZ), 0.16);
  float sh = (1.0 - 0.94*cover)*rollShadow(P, Ld);
  float diff = max(Ld.y, 0.0);
  vec3 V = normalize(uCam - P); vec3 R = reflect(-Ld, N);
  float rv = max(dot(R, V), 0.0);
  float spec = pow(rv, 12.0)*0.22*(0.4 + brushed) + pow(rv, 60.0)*0.35*g3.g;
  vec3 lit = uAmb*0.85 + uLampCol*la*diff*sh + uRimCol*0.35*max(dot(N, RIMDIR), 0.0);
  vec3 col = alb*lit + uLampCol*la*sh*spec;
  gl_FragColor = vec4(softclip(fogMix(col, P)), 1.0);
}
`;

  G.METAL_V = `
varying vec3 vW; varying vec3 vN; varying vec3 vO;
void main(){ vO = position; vec4 wp = modelMatrix*vec4(position, 1.0); vW = wp.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*wp; }
`;

  G.METAL_F = C + `
uniform sampler2D uFibre; uniform vec3 uBase; uniform float uBrush;
varying vec3 vW; varying vec3 vN; varying vec3 vO;
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(uCam - vW);
  vec3 Ld; float la = lampAtt(vW, Ld);
  vec3 R = reflect(-V, N);
  vec4 br = texture2D(uFibre, vec2(vO.x*0.06, (vO.y + vO.z)*0.3));
  float streak = (br.g - 0.5)*uBrush;
  float up = R.y*0.5 + 0.5;
  vec3 env = mix(vec3(0.015, 0.014, 0.014), vec3(0.20, 0.18, 0.15), sstep(0.25, 0.95, up));
  env += vec3(0.30, 0.40, 0.58)*pow(max(dot(R, normalize(RIMDIR)), 0.0), 5.0)*0.7;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  float lampLobe = pow(max(dot(R, Ld), 0.0), 60.0)*2.4 + pow(max(dot(R, Ld), 0.0), 9.0)*0.32;
  float diff = max(dot(N, Ld), 0.0);
  vec3 col = uBase*(uAmb*0.9 + uLampCol*la*diff*0.5)*(1.0 + streak);
  col += env*(0.34 + 0.66*fres)*(1.0 + streak*0.8)*uBase*1.9;
  col += uLampCol*la*lampLobe*(1.0 + streak);
  gl_FragColor = vec4(softclip(fogMix(col, vW)), 1.0);
}
`;

  G.DUST_V = C + `
attribute vec4 aSeed;
uniform float uTime, uScale, uDust;
varying float vA; varying float vS;
void main(){
  vec3 p = position;
  float ph = aSeed.x*6.2832, sp = 0.4 + aSeed.y;
  p.x += sin(uTime*0.13*sp + ph)*2.2;
  p.z += cos(uTime*0.11*sp + ph*0.7)*2.0;
  p.y = mod(position.y + uTime*0.06*sp + sin(uTime*0.09*sp + ph)*0.8, 15.0) + 0.3;
  vec4 wp = modelMatrix*vec4(p, 1.0);
  vec4 mv = viewMatrix*wp;
  gl_Position = projectionMatrix*mv;
  float depth = max(-mv.z, 0.5);
  gl_PointSize = clamp(uScale*aSeed.z/depth, 1.5, 46.0);
  vS = gl_PointSize;
  vec3 L; float la = lampAtt(wp.xyz, L);
  vA = aSeed.w*la*3.4*uDust/(1.0 + gl_PointSize*0.05);
}
`;

  G.DUST_F = `
varying float vA; varying float vS;
float sstep(float a, float b, float x){ float t = clamp((x-a)/(b-a), 0.0, 1.0); return t*t*(3.0-2.0*t); }
void main(){
  float d = length(gl_PointCoord - 0.5);
  float disc = sstep(0.5, 0.36, d);
  float bokeh = sstep(0.5, 0.44, d)*0.55 + disc*0.45;
  float a = mix(disc, bokeh, sstep(8.0, 30.0, vS))*vA;
  gl_FragColor = vec4(1.0, 0.86, 0.62, a);
}
`;

  G.POST_V = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

  G.POST_F = `
uniform sampler2D tDiffuse; uniform vec2 uRes;
uniform float uTime, uBlur, uFocus, uBloom, uFade, uShake, uVig, uGrade;
varying vec2 vUv;
float sstep(float a, float b, float x){ float t = clamp((x-a)/(b-a), 0.0, 1.0); return t*t*(3.0-2.0*t); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec3 tx(vec2 uv){ return texture2D(tDiffuse, uv).rgb; }
void main(){
  vec2 uv = vUv;
  uv += (vec2(hash12(vec2(uTime*3.1, 1.0)), hash12(vec2(uTime*2.3, 7.0))) - 0.5)*uShake*0.008;
  float asp = uRes.x/uRes.y;
  vec3 c0 = tx(uv);
  vec3 col = c0;
  if (uBlur > 0.002) {
    float band = sstep(0.16, 0.62, abs(uv.y - uFocus));
    float rad = uBlur*band*0.014;
    vec3 acc = c0*0.3; float ws = 0.3;
    for (int i = 0; i < 12; i++) {
      float fi = float(i); float a = fi*2.39996; float r = sqrt((fi + 0.5)/12.0)*rad;
      acc += tx(uv + vec2(cos(a)/asp, sin(a))*r); ws += 1.0;
    }
    col = acc/ws;
  }
  vec3 b = vec3(0.0);
  if (uBloom > 0.001) for (int i = 0; i < 10; i++) {
    float fi = float(i); float a = fi*2.39996; float r = 0.004 + 0.018*sqrt((fi + 0.5)/10.0);
    b += max(tx(uv + vec2(cos(a)/asp, sin(a))*r) - 0.74, 0.0);
  }
  col += b/10.0*uBloom*vec3(1.0, 0.92, 0.80)*1.5;
  vec2 d = vUv - 0.5; d.x *= asp*0.8;
  col *= 1.0 - uVig*dot(d, d)*1.6;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 graded = mix(col*vec3(0.93, 0.98, 1.07), col*vec3(1.03, 1.0, 0.96), sstep(0.15, 0.75, l));
  graded = mix(graded, graded*graded*(3.0 - 2.0*graded), 0.22);
  col = mix(col, graded, uGrade);
  col += (hash12(gl_FragCoord.xy + fract(uTime)*91.0) - 0.5)/255.0;
  col *= 1.0 - uFade;
  gl_FragColor = vec4(col, 1.0);
}
`;
})();
