// Shaders for the generated worlds.

const COMMON = `
precision highp float;
precision highp int;
float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 a = fract(vec3(p.xyx) * 0.1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
vec2 h22(vec2 p){ vec3 a = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); a += dot(a, a.yzx + 33.33); return fract((a.xx + a.yz) * a.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
 return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i = 0; i < 4; i++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s / 0.9375; }
uniform float uTime, uBeat, uFx, uSafe;
// 4x4 ordered dither on the pixel grid (two texels per pixel).
float bayer(vec2 f){ ivec2 q = ivec2(f * 0.5) & 3; int v = ((q.x ^ q.y) & 1) * 8 + (q.y & 1) * 4 + (((q.x ^ q.y) >> 1) & 1) * 2 + ((q.y >> 1) & 1); return (float(v) + 0.5) / 16.0; }
float steps(float v, float n, float b){ return floor(v * n + b) / n; }
// Same light behaviours as MODE in kit.js. Strobes stay under three flashes a second.
float mode(float m, float h){
 float t = uTime + h * 40.0;
 if(m < 0.5) return 1.0;
 if(m < 1.5) return 0.82 + 0.12 * sin(t * 7.3) * sin(t * 3.1) + 0.1 * sin(t * 1.7);
 if(m < 2.5) return smoothstep(-0.1, 0.2, sin(t * 1.6));
 if(m < 3.5) return 0.35 + 0.95 * uBeat;
 if(m < 4.5){ float k = floor(t * 2.1), f = fract(t * 2.1); return h11(k + h * 91.0) > mix(0.55, 0.8, uSafe) ? mix(1.9, 0.7, uSafe) * smoothstep(0.0, mix(0.04, 0.4, uSafe), f) * (1.0 - smoothstep(0.1, 0.7, f)) : 0.04; }
 if(m < 5.5) return 0.15 + pow(0.5 + 0.5 * sin(uTime * 2.6 - h * 6.283), 4.0);
 if(m < 6.5) return 0.55 + 0.45 * sin(t * 0.8);
 return h11(floor(t * 9.0)) > 0.12 + 0.5 * step(0.8, vn(vec2(t * 0.35, h))) ? 1.0 : 0.25;
}
`;

const SKY = `
uniform vec3 uTop, uMid, uLow, uAccent, uAccent2, uMoonCol;
uniform vec4 uSkyA; // stars, galaxy, nebula, aurora
uniform vec4 uSkyB; // clouds, meteors, lightning, sky mode
uniform vec4 uMoon; // az, el, radius, phase
uniform vec4 uMoon2;
uniform vec4 uPlanet; // az, el, radius, ring
uniform vec3 uPlanetA, uPlanetB;
uniform vec4 uSun; // az, el, radius, stripes
uniform float uSeed, uDrift, uPix;
float stars(vec2 p, float cells){
 vec2 g = p * cells, c = floor(g); vec2 q = h22(c + uSeed);
 float n = h21(c * 1.7 + 3.1), d = length((fract(g) - 0.15 - 0.7 * q) / cells);
 float k = smoothstep(0.85, 1.0, n), r = uPix * (0.40 + 0.62 * k * k * k);
 return step(0.85, n) * (0.10 + 0.90 * k * k) * (1.0 - smoothstep(r * 0.6, r * 1.25, d)) * (0.65 + 0.35 * sin(uTime * (0.7 + 2.2 * q.x) + n * 90.0));
}
float disc(float d, float r){ return 1.0 - smoothstep(r - uPix, r + uPix * 0.5, d); }
vec3 moonDisc(vec3 c, vec2 p, vec4 m, vec3 tint){
 if(m.z <= 0.0) return c;
 vec2 q = (p - m.xy) / m.z; float r = length(q);
 c += tint * mix(1.0, 0.6, smoothstep(0.05, 0.14, m.z)) * (0.24 * exp(-max(0.0, r - 1.0) * 1.5) + 0.09 * exp(-r * 0.36));
 if(r < 1.1){
  float z = sqrt(max(0.0, 1.0 - r * r));
  float crater = 0.72 + 0.34 * fbm(q * 2.6 + z + uSeed) - 0.2 * smoothstep(0.55, 0.7, fbm(q * 1.5 + 9.0 + uSeed));
  float lit = smoothstep(-0.1, 0.06, z * m.w + q.x * sqrt(max(0.0, 1.0 - m.w * m.w)));
  c = mix(c, mix(c * 0.72 + tint * 0.025, tint * crater * mix(1.08, 0.86, smoothstep(0.05, 0.14, m.z)), lit), disc(r * m.z, m.z));
 }
 return c;
}
vec3 skyBody(vec2 p, vec3 c){
 if(uSun.z > 0.0){
  vec2 q = (p - uSun.xy) / uSun.z; float r = length(q);
  c += mix(uAccent, uAccent2, 0.4) * 0.4 * exp(-max(0.0, r - 1.0) * 2.1);
  if(uSun.w > 1.5){ // eclipse
   float ray = 0.6 + 0.8 * fbm(vec2(atan(q.y, q.x) * 3.0, uTime * 0.06));
   c += uAccent2 * ray * 1.3 * exp(-max(0.0, r - 1.0) * 5.5) * step(1.0, r);
   c = mix(c, uTop * 0.18, disc(r, 1.0));
  } else {
   float cut = uSun.w > 0.5 ? step(0.0, sin((q.y - 0.1 + uTime * 0.012) * 26.0) + clamp(q.y * 2.6 + 0.35, -1.2, 1.2)) : 1.0;
   vec3 s = mix(uAccent * 1.15, vec3(1.0, 0.86, 0.5), smoothstep(-0.8, 0.9, q.y));
   c = mix(c, s * 1.12, disc(r, 1.0) * cut);
  }
 }
 if(uPlanet.z > 0.0){
  vec2 q = (p - uPlanet.xy) / uPlanet.z; q = mat2(0.94, 0.34, -0.34, 0.94) * q; float r = length(q);
  c += uPlanetA * 0.10 * exp(-max(0.0, r - 1.0) * 2.4);
  if(r < 1.02){
   float z = sqrt(max(0.0, 1.0 - r * r));
   float b = fbm(vec2(q.x * 0.7 + uTime * 0.004, q.y * 5.0 + 0.7 * fbm(q * 2.4 + uSeed)) + uSeed);
   vec3 pc = mix(uPlanetA, uPlanetB, smoothstep(0.25, 0.75, b));
   float sun = clamp(0.06 + 1.0 * dot(vec3(q, z), normalize(vec3(-0.65, 0.45, 0.45))), 0.03, 1.0);
   c = mix(c, pc * sun + uPlanetA * 0.3 * pow(1.0 - z, 3.0), disc(r, 1.0));
  }
  if(uPlanet.w > 0.5){
   vec2 o = q * vec2(1.0, 4.6); float d = length(o);
   if(d > 1.3 && d < 2.35 && (q.y < 0.0 || r > 1.0)){
    float band = 0.3 + 0.45 * vn(vec2(d * 24.0, 2.0)) + 0.3 * vn(vec2(d * 7.0, 7.0));
    c = mix(c, mix(uPlanetB, uPlanetA, band) * (0.5 + 0.5 * band), 0.72 * band * smoothstep(1.3, 1.4, d) * (1.0 - smoothstep(2.15, 2.35, d)));
   }
  }
 }
 return c;
}
vec3 water3(vec2 p, vec3 d){ // looking up from under the sea
 float y = clamp(d.y * 1.3 + 0.35, 0.0, 1.0);
 vec3 c = mix(uLow * 0.5, uMid, smoothstep(0.0, 0.5, y)); c = mix(c, uTop * 1.4 + uAccent * 0.12, smoothstep(0.45, 1.0, y));
 float s = 0.0;
 for(int i = 0; i < 3; i++){ float f = float(i); s += pow(vn(vec2((p.x + p.y * (0.35 + 0.1 * f)) * (7.0 + 5.0 * f) + uSeed, uTime * 0.16 + f * 7.0)), 3.0); }
 return c + (uLow * 0.35 + uAccent * 0.2) * s * smoothstep(-0.12, 0.6, p.y) * 0.7;
}
vec3 skyColor(vec3 d){
 vec2 p = vec2(atan(d.x, -d.z), d.y);
 if(uSkyB.w > 0.5 && uSkyB.w < 1.5) return water3(p, d);
 p.x += uDrift;
 float y = max(0.0, p.y);
 vec3 c = mix(uLow * 0.86, uMid * 0.92, smoothstep(-0.03, 0.19, y)); c = mix(c, uTop, smoothstep(0.09, 0.5, y));
 if(uSkyB.w > 1.5) c = mix(c, uTop * 0.4, 0.85 * smoothstep(0.0, 0.12, y));
 vec2 w = p * mat2(0.9, 0.42, -0.42, 0.9);
 float n = fbm(w * 3.1 + uSeed), n2 = fbm(w * 7.0 + n * 2.0 + uSeed * 1.7);
 float way = exp(-pow((w.y - 0.42 - 0.12 * sin(w.x * 2.3 + uSeed)) * 5.2, 2.0));
 c += (uMid * 0.5 + vec3(0.10, 0.11, 0.2)) * uSkyA.y * way * n * n2 * 2.1;
 c += (mix(uAccent, uAccent2, smoothstep(0.3, 0.7, n2)) * pow(n, 2.0) * smoothstep(0.42, 0.78, n2 * 0.55 + n * 0.55)) * uSkyA.z * 1.15 * smoothstep(0.02, 0.35, y);
 float s = stars(p, 46.0) * 1.0 + stars(p + 5.0, 88.0) * 0.6 * (0.45 + way);
 c += mix(vec3(0.75, 0.87, 1.0), vec3(1.0, 0.86, 0.7), h21(floor(p * 46.0))) * s * uSkyA.x * 1.5 * smoothstep(0.02, 0.3, y);
 c = moonDisc(c, p, uMoon, uMoonCol); c = moonDisc(c, p, uMoon2, mix(uMoonCol, uAccent, 0.45));
 c = skyBody(p, c);
 if(uSkyA.w > 0.01){
  for(int i = 0; i < 2; i++){
   float f = float(i), base = 0.2 + 0.1 * f + 0.07 * sin(p.x * 2.7 + uTime * 0.05 + f * 2.0 + uSeed) + 0.06 * fbm(vec2(p.x * 3.0 + uTime * 0.03, f * 5.0));
   float v = p.y - base, fold = fbm(vec2(p.x * 16.0 + 2.0 * sin(p.x * 5.0 + uTime * 0.12), uTime * 0.09 + f * 9.0));
   float a = (0.3 + 0.9 * fold) * smoothstep(-0.012, 0.012, v) * exp(-max(0.0, v) * (6.0 + 3.0 * f));
   c += mix(vec3(0.1, 0.85, 0.52), mix(vec3(0.42, 0.24, 0.9), uAccent, 0.4), smoothstep(0.02, 0.34, v + 0.1 * fold)) * a * uSkyA.w * 0.5;
  }
 }
 if(uSkyB.y > 0.01){
  for(int i = 0; i < 3; i++){
   float f = float(i), tk = uTime * (0.09 + 0.12 * uSkyB.y) + f * 0.37 + uSeed, k = floor(tk), g = fract(tk) * 6.0;
   if(g < 1.0 && h11(k * 3.7 + f) < 0.25 + uSkyB.y){
    vec2 q = p - vec2(h11(k + f * 11.0) * 1.7 - 0.6 + uDrift - 0.4 * g, 0.62 - 0.25 * h11(k * 1.9 + f) - 0.16 * g);
    float along = q.x * 0.928 + q.y * 0.371, off = abs(q.y * 0.928 - q.x * 0.371);
    c += vec3(0.85, 0.93, 1.0) * smoothstep(0.17, 0.0, along) * step(0.0, along) * (1.0 - smoothstep(uPix * 0.3, uPix * 1.1, off)) * sin(g * 3.14);
   }
  }
 }
 float flash = 0.0;
 if(uSkyB.z > 0.01){
  float tk = uTime * 0.23 + uSeed, k = floor(tk), g = fract(tk);
  if(h11(k) < uSkyB.z){
   flash = (exp(-g * 26.0) + 0.5 * smoothstep(0.1, 0.12, g) * exp(-(g - 0.1) * 30.0)) * mix(1.0, 0.25, uSafe);
   float x = (h11(k * 7.1) - 0.5) * 1.3 + uDrift, j = 0.05 * (fbm(vec2(p.y * 18.0, k)) - 0.5) * 2.0 + 0.012 * sin(p.y * 150.0 + k);
   c += vec3(0.8, 0.86, 1.0) * flash * 2.2 * (1.0 - smoothstep(uPix * 0.4, uPix * 1.3, abs(p.x - x - j))) * step(p.y, 0.4);
  }
 }
 if(uSkyB.x > 0.01){
  vec2 q = vec2(p.x * 1.6 + uTime * 0.006, 1.0 / (y + 0.16) * 0.55) + uSeed;
  float f = fbm(q * vec2(2.2, 1.6) + 0.5 * fbm(q * 3.0 + uTime * 0.01));
  float a = smoothstep(0.82 - 0.52 * uSkyB.x, 1.02 - 0.42 * uSkyB.x, f) * smoothstep(0.75, 0.3, y);
  float edge = smoothstep(0.0, 0.5, a) * (1.0 - a);
  vec3 cl = mix(uMid * 0.55, uLow * 0.92, exp(-y * 3.4) * 0.8 + 0.2 * f) + uMoonCol * 0.13 * edge + vec3(0.7, 0.76, 1.0) * flash * 0.55;
  c = mix(c, cl, a * 0.85);
  float g2 = fbm(vec2(p.x * 2.6 + uTime * 0.004, p.y * 9.0) + uSeed * 2.0), bank = smoothstep(0.62 - 0.2 * uSkyB.x, 0.8, g2) * smoothstep(0.3, 0.12, y) * smoothstep(0.0, 0.05, y);
  c = mix(c, mix(uLow, uMid, 0.35 + 0.4 * y) * (0.75 + 0.5 * smoothstep(0.6, 0.9, g2)), bank * 0.5 * uSkyB.x);
 }
 c = mix(c, uLow * 0.8, 0.4 * exp(-y * 16.0));
 return c;
}
`;

export const SKY_VERT = `#version 300 es
precision highp float;
out vec2 vP;
void main(){ vP = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0; gl_Position = vec4(vP, 0.99999, 1.0); }
`;
export const SKY_FS = `#version 300 es
${COMMON}${SKY}
in vec2 vP; out vec4 o;
uniform vec3 uRight, uUp, uFwd; uniform vec2 uTan; uniform float uMirror;
void main(){
 vec3 d = normalize(uFwd + uRight * vP.x * uTan.x + uUp * vP.y * uTan.y);
 if(uMirror > 0.5) d.y = -d.y;
 if(d.y < 0.0 && uSkyB.w != 1.0) d.y = -d.y * 0.25;
 vec3 c = skyColor(d);
 float hi = max(c.r, max(c.g, c.b));
 o = clamp(vec4(c, 0.55 * smoothstep(0.86, 1.3, hi)), 0.0, 4.0);
}`;

export const MESH_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec4 aNrm;
layout(location=3) in vec4 aA; layout(location=4) in vec4 aB;
uniform mat4 uVP, uModel; uniform float uTime, uWind;
out vec3 vW, vN; out vec2 vUv; flat out int vM; out vec3 vA, vB; flat out float vE; flat out vec2 vCell;
void main(){
 vec4 w = uModel * vec4(aPos, 1.0);
 float s = max(0.0, aNrm.w);
 if(s > 0.0){
  float g = sin(uTime * 0.9 + w.x * 0.11 + w.z * 0.07) + 0.5 * sin(uTime * 2.3 + w.x * 0.6 + w.y * 0.4);
  w.x += s * uWind * 0.55 * g; w.z += s * uWind * 0.25 * sin(uTime * 1.3 + w.x * 0.4); w.y += s * 0.06 * g;
 }
 vW = w.xyz; vN = mat3(uModel) * aNrm.xyz; vUv = aUv; vM = int(aA.a * 255.0 + 0.5);
 vA = aA.rgb; vB = aB.rgb; vE = aB.a; vCell = floor(aPos.xz * 0.21);
 gl_Position = uVP * w;
}`;

export const MESH_FRAG = `#version 300 es
${COMMON}${SKY}
in vec3 vW, vN; in vec2 vUv; flat in int vM; in vec3 vA, vB; flat in float vE; flat in vec2 vCell;
out vec4 o;
uniform vec3 uEye, uMoonDir, uFogCol, uWindow; uniform float uBack, uFog, uSnow, uWet, uClip, uMoonPow, uCaustic;
uniform vec4 uLp[24]; uniform vec4 uLc[24]; uniform int uLn;
float gFw;
float edgeAa(float v){ return step(gFw, 0.34); }
// Window grid: returns lit colour, writes frame mask
vec3 windows(vec2 uv, vec2 cell, vec2 gap, float share, inout vec3 base, bool cool){
 vec2 g = uv / cell, c = floor(g), f = fract(g), fw = vec2(gFw) / cell;
 float h = h21(c + vCell * 7.0), h2 = h21(c * 1.7 + vCell + 31.0), h3 = h21(c * 2.3 + vCell * 3.0 + 5.0);
 vec2 e = step(gap, f) * step(f, 1.0 - gap);
 float pane = e.x * e.y, detail = clamp(1.6 - 1.5 * max(fw.x, fw.y), 0.0, 1.0);
 pane = mix((1.0 - 2.0 * gap.x) * (1.0 - 2.0 * gap.y), pane, detail);
 float on = h < share ? 1.0 : 0.0;
 if(h2 < 0.2) on *= smoothstep(-0.2, 0.2, sin(uTime * (0.1 + h * 0.4) + h2 * 300.0));
 else if(h2 < 0.26) on *= 0.72 + 0.28 * sin(uTime * 5.0 * h + 40.0 * h2) * sin(uTime * 2.1);
 on = mix(share * 0.8, on, detail);
 vec3 tone = mix(vB, uWindow, 0.35 + 0.3 * h2);
 if(cool && h2 > 0.82) tone = mix(tone, uAccent, 0.8);
 // Floors, sills and piers give the wall some relief.
 base *= 1.0 + 0.28 * detail * step(f.y, 0.07) - 0.24 * detail * step(0.93, f.y) - 0.12 * detail * step(f.x, 0.05);
 base = mix(base, base * 1.35, detail * step(gap.y - 0.075, f.y) * step(f.y, gap.y) * step(gap.x - 0.05, f.x) * step(f.x, 1.05 - gap.x) * 0.7);
 // Behind the glass: curtains, blinds, someone at the window, a television.
 vec2 q = (f - gap) / (1.0 - 2.0 * gap); float inside = 1.0;
 if(detail > 0.35){
  if(h3 < 0.24) inside = q.x < 0.24 || q.x > 0.76 ? 0.42 : 1.0;
  else if(h3 < 0.36) inside = q.y > 0.35 + 0.5 * h ? 0.5 : 1.0;
  else if(h3 < 0.44){ float body = step(abs(q.x - 0.5 - 0.12 * sin(uTime * 0.13 + h * 40.0)), 0.13) * step(q.y, 0.52), head = step(length((q - vec2(0.5 + -0.0 + 0.12 * sin(uTime * 0.13 + h * 40.0), 0.62)) * vec2(1.0, 1.3)), 0.12); inside = 1.0 - 0.8 * max(body, head); }
  else if(h3 < 0.51){ tone = mix(tone, vec3(0.45, 0.62, 1.0), 0.85); on *= 0.5 + 0.5 * vn(vec2(uTime * 2.6, h * 90.0)); }
  else if(h3 < 0.57) inside = q.y < 0.2 && fract(q.x * 3.0) < 0.6 ? 0.35 : 1.0;
  inside = mix(1.0, inside, detail);
 }
 base = mix(base, base * 0.34 + uMid * 0.06 + uLow * 0.05 * q.y, pane);
 float mull = 1.0 - 0.45 * detail * step(abs(f.x - 0.5), 0.045);
 return tone * pane * on * inside * (0.72 + 0.5 * h2) * (0.8 + 0.35 * f.y) * (cool ? 1.0 : mull);
}
void main(){
 if(uClip > -900.0 && vW.y < uClip) discard;
 vec3 N = dot(vN, vN) > 1e-6 ? normalize(vN) : vec3(0.0, 1.0, 0.0), V = normalize(uEye - vW);
 if(dot(N, V) < 0.0) N = -N;
 gFw = max(max(fwidth(vUv.x), fwidth(vUv.y)), 0.0001);
 vec3 a = vA * vA * 0.35 + vA * 0.65, em = vec3(0.0); float spec = 0.0, rimK = 1.0, wrap = 0.0;
 float dist = max(0.0, length(uEye - vW) - uBack), by = 0.5 + 0.34 * (bayer(gl_FragCoord.xy) - 0.5);
 float tx = 0.15 * exp2(floor(log2(max(1.0, (dist + uBack) * uPix / 0.15)) + 0.35));
 vec3 vP = (floor((vW + N * 0.04) / tx) + 0.5) * tx; vec2 u = (floor(vUv / tx) + 0.5) * tx;
 if(vM == 1){ vec2 g = u * vec2(0.62, 1.15); g.x += 0.5 * mod(floor(g.y), 2.0); vec2 f = fract(g); float h = h21(floor(g)), w = edgeAa(g.y);
  a *= 0.84 + 0.3 * mix(0.5, h, w); a *= 1.0 - 0.32 * w * max(1.0 - smoothstep(0.0, 0.09, f.x), 1.0 - smoothstep(0.0, 0.13, f.y)); }
 else if(vM == 2){ vec2 g = u * vec2(1.5, 3.6); g.x += 0.5 * mod(floor(g.y), 2.0); vec2 f = fract(g); float w = edgeAa(g.y);
  a *= 0.82 + 0.34 * mix(0.5, h21(floor(g)), w); a = mix(a, vB * 0.6, 0.4 * w * max(1.0 - smoothstep(0.0, 0.1, f.x), 1.0 - smoothstep(0.0, 0.18, f.y))); }
 else if(vM == 3){ float g = u.x * 2.6, w = edgeAa(g); a *= 0.8 + 0.34 * mix(0.5, h11(floor(g) + 3.0), w) + 0.08 * vn(u * vec2(9.0, 1.2)); a *= 1.0 - 0.36 * w * (1.0 - smoothstep(0.0, 0.12, fract(g))); }
 else if(vM == 4){ em = windows(u, vec2(1.55, 2.3), vec2(0.13, 0.24), vE, a, true) * 1.05; spec = 0.35; }
 else if(vM == 5){ em = windows(u, vec2(2.7, 3.1), vec2(0.29, 0.25), vE, a, false) * 1.25; }
 else if(vM == 6){ // leaves: ragged rims, clumps in four tones
  float n = vn(vP.xz * 1.1 + vP.y * 1.7), k = h21(vP.xy * 7.1 + vP.z * 3.3);
  if(abs(dot(N, V)) < 0.42 && k > 0.52) discard;
  N = normalize(N + 1.5 * (vec3(vn(vP.xy * 1.6 + 3.0), vn(vP.zy * 1.6 + vP.x), vn(vP.xz * 1.6 + 9.0)) - 0.5));
  float tone = floor((n * 0.75 + k * 0.45) * 4.0) / 3.0; a = mix(a * 0.5, mix(a, vB, 0.65) * 1.3, tone); wrap = 0.25; }
 else if(vM == 7){ em = vA * (0.5 + 1.5 * vE); a *= 0.2; }
 else if(vM == 8){ spec = 0.9; a *= 0.86 + 0.2 * vn(u * vec2(1.0, 7.0)); }
 else if(vM == 9){ float h = h21(vCell + 0.5), f = mode(vE < 0.34 ? 0.0 : vE < 0.67 ? 3.0 : 7.0, h); em = vA * 1.55 * f + 0.12; a *= 0.2; }
 else if(vM == 10){ float n = fbm(vec2(u.x * 2.2, u.y * 0.35 + uTime * 1.5)), k = vn(vec2(u.x * 7.0, u.y * 0.9 + uTime * 3.4)); a = mix(vB, vA, smoothstep(0.3, 0.75, n * 0.7 + k * 0.35)); em = a * (0.14 + vE * 0.8) * (0.6 + n); wrap = 0.6; }
 else if(vM == 11){ float n = fbm(u * 0.4 + vec2(uTime * 0.03, uTime * 0.05)), k = fbm(u * 1.3 - uTime * 0.04); float v = smoothstep(0.12, 0.0, abs(n - 0.5) * (0.6 + k)); em = mix(vA, vB, v) * (0.15 + 1.5 * v + 0.5 * smoothstep(0.55, 0.8, k)); a *= 0.25; }
 else if(vM == 12){ float fr = pow(1.0 - abs(dot(N, V)), 2.0), s = pow(vn(vP.xy * 1.3 + vP.z + V.xy * 5.0), 3.0); a *= 0.6; em = vA * (0.10 + vE * (0.5 + 0.25 * sin(uTime * 0.7 + vCell.x))) + vB * fr * 0.7 + s * 0.5 * vB; spec = 1.2; }
 else if(vM == 13){ a = mix(vA, vB, step(0.5, fract(u.x * 0.8))); a *= 0.9; em = a * vE * 0.55; wrap = 0.5; }
 else if(vM == 14){ vec2 g = u * vec2(2.2, 2.6); g.x += 0.5 * mod(floor(g.y), 2.0); float w = edgeAa(g.y); a *= 0.8 + 0.36 * mix(0.5, h21(floor(g)), w); a *= 1.0 - 0.4 * w * (1.0 - smoothstep(0.0, 0.26, fract(g.y))); }
 else if(vM == 15){ // rock: chipped faces, cracks
  vec3 q = vP * 0.42; float n = fbm(q.xz + q.y * 1.3), k = vn(vP.xz * 1.5 + vP.y * 2.1);
  N = normalize(N + 1.5 * (vec3(vn(q.xy * 1.7 + q.z), vn(q.zy * 1.9 + 4.0), vn(q.xz * 1.8 + q.y)) - 0.5));
  a *= 0.62 + 0.24 * floor(n * 4.0) * 0.5 + 0.22 * step(0.62, k); a *= 1.0 - 0.45 * step(abs(n - 0.5), 0.022); }
 else if(vM == 16){ a *= 0.82 + 0.07 * floor((vn(vP.xz * vec2(0.5, 0.9)) + 0.25 * by) * 4.0); spec = 0.15; wrap = 0.35; }
 else if(vM == 17){ if(mod(floor(gl_FragCoord.x * 0.5) + floor(gl_FragCoord.y * 0.5), 2.0) < 0.5) discard; float sc = 0.6 + 0.4 * sin(vP.y * 7.0 - uTime * 5.0); em = mix(vA, vB, 0.5 + 0.5 * sin(vP.y * 0.7 + uTime)) * sc * (0.7 + vE); a *= 0.1; }
 else if(vM == 18){ vec2 g = u * vec2(1.6, 1.6), c = floor(g); float t = floor(uTime * 0.17 + h21(vCell) * 5.0), k = fract(t * 0.37 + h21(vCell) * 3.0);
   float v = k < 0.34 ? step(0.5, fract((c.x + c.y) * 0.13 - uTime * 0.35)) : k < 0.67 ? step(c.y * 0.25, 1.0 + 3.0 * vn(vec2(c.x * 0.7, uTime * 1.6))) : smoothstep(0.35, 0.65, fbm(c * 0.13 + uTime * 0.2));
   float d = 1.0 - 0.6 * edgeAa(g.x) * step(0.36, length(fract(g) - 0.5)); em = mix(vA, vB, v) * d * (0.35 + 1.1 * vE); a *= 0.1; }
 else if(vM == 19){ float fr = pow(1.0 - abs(dot(N, V)), 1.6); vec2 g = u * 0.45, f = fract(g); float bar = max(1.0 - smoothstep(0.0, 0.05, f.x), 1.0 - smoothstep(0.0, 0.05, f.y)); em = vB * vE * (0.35 + 0.35 * vn(u * 0.4)) + skyColor(normalize(reflect(-V, N) + vec3(0, 0.02, 0))) * fr * 0.6; a = mix(a * 0.35, a, bar); em *= 1.0 - 0.7 * bar; spec = 0.8; }
 else if(vM == 20){ float n = vn(vP.xz * vec2(1.1, 0.5)), k = fbm(vP.xz * 0.13), z = h21(vP.xz * 3.7); a *= 0.62 + 0.2 * floor((n * 0.6 + k * 0.6 + 0.22 * by) * 4.0) + 0.16 * step(0.9, z); wrap = 0.2; vec2 fg = vP.xz * 3.2, fc = floor(fg); float fh = h21(fc); if(fh > 0.985) em += mix(uAccent, vec3(0.9), 0.3) * 0.16 * (1.0 - smoothstep(0.2, 0.34, length(fract(fg) - 0.5))) * smoothstep(75.0, 25.0, dist); }
 else if(vM == 21){ a *= 0.85 + 0.2 * vn(vP.xz * 3.0); spec = 0.3; }
 else if(vM == 22){ float r = sin((vP.z + vP.x * 0.3 + 1.6 * vn(vP.xz * 0.24)) * 2.4); a *= 0.84 + 0.13 * step(0.55, r) * step(dist, 110.0) + 0.09 * floor((vn(vP.xz * 0.35) + 0.3 * by) * 4.0); wrap = 0.25; }
 else if(vM == 23){ float n = vn(u * 1.4), s = smoothstep(0.7, 0.82, vn(u * 2.7 + 9.0)); a = mix(a, vB, 0.22 * n); em = vB * s * vE * 1.1 * (0.7 + 0.3 * sin(uTime + u.x)); wrap = 0.5; spec = 0.3; }
 else if(vM == 24){ spec = 1.6; a *= 0.9; em = vA * 0.05; }
 else if(vM == 25){ float n = fbm(vP.xy * 0.7 + vP.z); a *= 0.94 + 0.12 * smoothstep(0.45, 0.55, abs(fract(n * 4.0) - 0.5) * 2.0); spec = 0.25; wrap = 0.2; }
 else if(vM == 26){ float n = vn(vP.xz * vec2(0.8, 1.7) + uTime * 0.3) - 0.5; vec3 R = reflect(-V, normalize(vec3(n * 0.07, 1.0, n * 0.05))); em = skyColor(normalize(vec3(R.x, max(R.y, 0.02), R.z))) * 0.72; float row = smoothstep(0.75, 0.95, sin(vP.x * 4.4) * 0.5 + 0.5) * step(0.45, vn(vP.xz * 0.6)); em *= 1.0 - 0.45 * row * smoothstep(95.0, 30.0, dist); a *= 0.25; }
 else { a *= 0.94 + 0.1 * vn(vP.xz * 2.0 + vP.y * 2.0); }
 if(vM == 27){ o = vec4(mix(vB, vA, smoothstep(0.0, 0.75, vUv.y)), 0.0); return; }
 if(uSnow > 0.0 && vM != 26 && vM != 7 && vM != 9 && vM != 11 && vM != 10 && vM != 17 && vM != 18){ float s = smoothstep(0.42, 0.72, N.y + 0.25 * (vn(vP.xz * 0.9) - 0.5)) * uSnow; a = mix(a, vec3(0.74, 0.83, 0.95), s); em *= 1.0 - s; }
 float up = 0.5 + 0.5 * N.y;
 vec3 amb = mix(uLow * 0.24 + uMid * 0.12, uMid * 0.42 + uTop * 0.35 + 0.025, up) + uLow * 0.16 * max(0.0, -N.z);
 float nl = dot(N, uMoonDir), dif = steps(max(0.0, (nl + wrap) / (1.0 + wrap)), 4.0, by * 0.8);
 vec3 lit = amb * 1.25 + uMoonCol * uMoonPow * dif;
 for(int i = 0; i < 24; i++){
  if(i >= uLn) break;
  vec3 L = uLp[i].xyz - vP; float d2 = dot(L, L), r = uLp[i].w;
  if(d2 > r * r) continue;
  float d = sqrt(d2), f = 1.0 - d / r; lit += uLc[i].rgb * steps(f * f * (0.35 + 0.65 * max(0.0, dot(N, L / max(d, 0.01)))), 6.0, by);
 }
 vec3 c = a * lit;
 float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);
 c += a * uMoonCol * fres * 0.5 * rimK * smoothstep(-0.2, 0.6, N.y + nl);
 if(spec > 0.0){ vec3 H = normalize(uMoonDir + V); c += (uMoonCol * uMoonPow * pow(max(0.0, dot(N, H)), 26.0) * 0.8 + mix(uLow, uMid, up) * fres * 0.45) * spec * mix(vec3(1.0), a * 2.0, 0.5); }
 if(uCaustic > 0.0){ float k = vn(vW.xz * 0.35 + uTime * 0.25), q = vn(vW.xz * 0.35 - uTime * 0.21 + 7.0); c += a * (uLow + uAccent * 0.4) * uCaustic * pow(1.0 - abs(k - q), 9.0) * max(0.0, N.y) * 1.1; }
 float pulse = 1.0 + 0.10 * uFx * (uBeat - 0.4);
 c += em * pulse;
 float fog = 1.0 - exp(-pow(dist * 0.0042 * uFog, 1.35)); fog = max(fog, uFog * 0.32 * exp(-max(0.0, vW.y + 1.0) * 0.16) * smoothstep(20.0, 150.0, dist));
 fog = steps(min(fog, 0.965), 12.0, by);
 c = mix(c, uFogCol, fog);
 float g = vM == 26 ? 0.0 : max(em.r, max(em.g, em.b));
 o = clamp(vec4(c, clamp(g * 1.15, 0.0, 1.0) * (1.0 - fog * 0.6)), 0.0, 6.0);
}`;

export const SURFACE_VERT = `#version 300 es
precision highp float;
uniform mat4 uVP; uniform vec3 uEye; uniform float uLevel; out vec3 vW;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 p = vec2(mix(-900.0, 900.0, c.x) + uEye.x, mix(90.0, -900.0, c.y)); vW = vec3(p.x, uLevel, p.y); gl_Position = uVP * vec4(vW, 1.0); }`;

export const SURFACE_FRAG = `#version 300 es
${COMMON}${SKY}
in vec3 vW; out vec4 o;
uniform sampler2D uRefl; uniform vec2 uRes; uniform vec3 uEye, uMoonDir, uFogCol; uniform float uBack, uFog, uKind, uRain, uLanes;
void main(){
 vec2 s = (floor(gl_FragCoord.xy * 0.5) + 0.5) * 2.0 / uRes; float far = length(uEye - vW), dist = max(0.0, far - uBack), tx = max(0.12, far * uPix); vec2 x = (floor(vW.xz / vec2(tx * 2.0, tx * 0.5)) + 0.5) * vec2(tx * 2.0, tx * 0.5); float near = exp(-dist * 0.012);
 vec3 V = (uEye - vW) / far, c; float a = 1.0, glow = 0.0;
 if(uKind < 1.5){ // 0 water, 1 mirror
  float calm = uKind > 0.5 ? 0.16 : 1.0;
  vec2 q = x * vec2(0.16, 0.42);
  float n1 = vn(q + vec2(uTime * 0.22, uTime * 0.34)) - 0.5, n2 = vn(q * 2.7 - vec2(uTime * 0.31, uTime * 0.45)) - 0.5, n3 = vn(q * 0.31 + uTime * 0.06) - 0.5;
  float w = (n1 * 0.6 + n2 * 0.35 + n3 * 0.5) * calm;
  float fr = pow(1.0 - max(0.0, V.y), 4.0);
  vec2 off = vec2(w * 0.022, (n1 + n2) * calm * 0.05) * (0.35 + near);
  vec3 r = vec3(0.0); float tw = 0.0;
  for(int i = 0; i < 5; i++){ float f = float(i) / 4.0; float wt = 1.0 - f * 0.6; r += textureLod(uRefl, clamp(s + off + vec2(0.0, (f - 0.2) * 0.022 * calm), 0.001, 0.999), 0.6 + f * 1.4 * calm).rgb * wt; tw += wt; }
  r /= tw;
  vec3 deep = mix(uTop * 0.5 + vec3(0.008, 0.02, 0.045), uMid * 0.42 + uLow * 0.07, smoothstep(10.0, 220.0, dist));
  c = mix(deep, r * vec3(0.9, 0.95, 1.0), uKind > 0.5 ? 0.86 : 0.40 + 0.5 * fr);
  float hi = max(r.r, max(r.g, r.b)); c += r * smoothstep(0.45, 1.0, hi) * (0.35 + 0.5 * w);
  float line = step(0.27, w) * calm; c += (uLow * 0.32 + uMoonCol * 0.1) * line * (0.25 + near);
  vec3 H = normalize(uMoonDir + V + vec3(n2 * 0.5, 0.0, n1 * 0.7) * calm); c += uMoonCol * pow(max(0.0, H.y), 220.0) * 0.55 * smoothstep(0.05, 0.2, w + 0.12);
  if(uRain > 0.0 && dist < 90.0){ vec2 g = x * 0.9, i = floor(g); float h = h21(i), t = fract(uTime * 0.9 + h), d = length(fract(g) - 0.5); c += uLow * 0.4 * uRain * step(0.55, h) * (1.0 - t) * smoothstep(0.09, 0.0, abs(d - t * 0.42)); }
 } else if(uKind < 2.5){ // 2 wet ground
  float p = smoothstep(0.42, 0.62, fbm(x * vec2(0.11, 0.2))), n = vn(x * 2.4) - 0.5;
  vec3 r = textureLod(uRefl, clamp(s + vec2(n * 0.004, n * 0.012), 0.001, 0.999), 1.0 + 2.2 * (1.0 - p)).rgb;
  c = r; a = (0.28 + 0.46 * p) * (vW.z > -23.0 ? 1.0 : 0.35); glow = 0.1;
  float lane = step(abs(vW.z + 14.5), 0.11) * step(0.5, fract(vW.x / 7.0)) + step(abs(vW.z + 22.2), 0.09) + step(abs(vW.z + 6.6), 0.09);
  lane *= uLanes;
  c = mix(c, vec3(0.62, 0.6, 0.55) * (0.35 + uLow), min(1.0, lane) * 0.55); a = max(a, min(1.0, lane) * 0.5);
 } else if(uKind < 3.5){ // 3 cloud sea
  vec2 q = x * 0.016 + vec2(uTime * 0.012, 0.0); float f = fbm(q + 0.6 * fbm(q * 2.1 - uTime * 0.01)), g = fbm(q + vec2(0.05, 0.07) + 0.6 * fbm(q * 2.1 - uTime * 0.01));
  float l = clamp((f - g) * 5.0 + 0.5, 0.0, 1.0); c = mix(uTop * 0.7 + uMid * 0.32, uLow * 0.72 + uMid * 0.35 + uMoonCol * 0.08, smoothstep(0.25, 0.75, f)) + uMoonCol * 0.2 * l * smoothstep(0.35, 0.75, f);
 } else { // 4 lava
  vec2 q = x * vec2(0.05, 0.09) + vec2(uTime * 0.03, 0.0); float f = fbm(q + fbm(q * 1.7 + uTime * 0.02)), k = fbm(q * 3.4 - uTime * 0.03);
  float v = smoothstep(0.17, 0.0, abs(f - 0.5)); c = mix(vec3(0.07, 0.02, 0.03), mix(vec3(0.95, 0.2, 0.05), vec3(1.0, 0.72, 0.25), v), smoothstep(0.1, 0.85, v + 0.35 * k)) * (0.7 + 0.5 * v); glow = v * 0.8;
 }
 float fog = min(0.97, 1.0 - exp(-pow(dist * 0.0036 * uFog, 1.4)));
 c = mix(c, uFogCol, fog * (uKind > 1.5 && uKind < 2.5 ? 0.5 : 1.0));
 c = clamp(c, 0.0, 6.0); o = a >= 1.0 ? vec4(c, glow * (1.0 - fog)) : vec4(c * a, a * 0.0 + a);
}`;

// Halo sprites: one quad per instance, additive.
export const GLOW_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 iPos; layout(location=1) in vec4 iCol;
uniform mat4 uVP; uniform vec2 uAspect; out vec2 vQ; out vec3 vC;
void main(){ vQ = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; vec4 c = uVP * vec4(iPos.xyz, 1.0); c.xy += vQ * iPos.w * uAspect; c.z -= 0.0006 * c.w; vC = iCol.rgb * iCol.a; gl_Position = c; }`;
export const GLOW_FRAG = `#version 300 es
precision highp float;
in vec2 vQ; in vec3 vC; out vec4 o;
void main(){ float r = dot(vQ, vQ); if(r > 1.0) discard; float f = 1.0 - sqrt(r); ivec2 q = ivec2(gl_FragCoord.xy * 0.5) & 3; float b = float(((q.x ^ q.y) & 1) * 8 + (q.y & 1) * 4 + (((q.x ^ q.y) >> 1) & 1) * 2 + ((q.y >> 1) & 1)) / 16.0; float k = 0.62 * floor(f * f * f * 6.0 + b) / 6.0 + 0.55 * step(0.86, f); o = vec4(vC * k, k * 0.3 * max(vC.r, max(vC.g, vC.b))); }`;

export const RAY_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 iPos; layout(location=1) in vec4 iDir; layout(location=2) in vec4 iCol; layout(location=3) in vec2 iW;
uniform mat4 uVP; uniform vec3 uEye; out vec3 vQ; out vec3 vC;
void main(){
 vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec3 p = iPos + iDir.xyz * iDir.w * q.y; vec3 side = normalize(cross(iDir.xyz, uEye - iPos)); float w = mix(iW.x, iW.y, q.y);
 p += side * (q.x * 2.0 - 1.0) * w; vQ = vec3((q.x * 2.0 - 1.0) * w, q.y, w); vC = iCol.rgb * iCol.a; gl_Position = uVP * vec4(p, 1.0); }`;
export const RAY_FRAG = `#version 300 es
precision highp float;
in vec3 vQ; in vec3 vC; out vec4 o;
void main(){ float x = min(1.0, abs(vQ.x / max(vQ.z, 0.001))), y = clamp(vQ.y, 0.0, 1.0); float k = pow(1.0 - x, 1.6) * pow(1.0 - y, 1.3) * smoothstep(0.0, 0.02, y); o = vec4(vC * k, k * 0.08); }`;

// Weather and drifting things, generated on the GPU around the camera.
export const PART_VERT = `#version 300 es
precision highp float;
uniform mat4 uVP; uniform vec3 uEye, uVel, uBox, uOff, uC0, uC1; uniform vec4 uP; // size, stretch, wobble, blink
uniform float uTime, uSalt, uFloor; uniform vec2 uAspect;
out vec2 vQ; out vec4 vC; flat out float vH;
float h(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
void main(){
 float i = float(gl_InstanceID) + uSalt * 1000.0; vec3 r = vec3(h(i * 1.13 + 1.0), h(i * 2.31 + 5.0), h(i * 3.77 + 9.0)); float k = h(i * 5.1 + 2.0);
 vec3 p = r * uBox + uVel * (0.7 + 0.6 * k) * uTime;
 p += uP.z * vec3(sin(uTime * (0.5 + k) + k * 60.0), 0.6 * sin(uTime * (0.4 + r.x) + r.y * 50.0), cos(uTime * (0.45 + r.z) + k * 30.0));
 p = mod(p - uEye - uOff, uBox) - 0.5 * uBox + uEye + uOff;
 vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; vQ = q; vH = k;
 vec4 c = uVP * vec4(p, 1.0);
 float s = uP.x * (0.6 + 0.8 * r.x);
 if(uP.y > 0.01){ vec4 e = uVP * vec4(p + normalize(uVel) * uP.y, 1.0); vec2 d = e.xy / max(e.w, 0.01) - c.xy / max(c.w, 0.01); d = length(d) > 0.0001 ? normalize(d) : vec2(0, 1); vec2 n = vec2(-d.y, d.x); c = q.y > 0.0 ? e : c; c.xy += n * q.x * s * uAspect; }
 else { float a = uTime * (k - 0.5) * 3.0 + k * 6.0; vec2 t = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; if(uP.w > 1.5) t = q; c.xy += t * s * uAspect; }
 float edge = smoothstep(0.0, 6.0, c.w) * (1.0 - smoothstep(uBox.z * 0.7, uBox.z, c.w));
 float bl = uP.w > 0.5 && uP.w < 1.5 ? smoothstep(-0.1, 0.8, sin(uTime * (0.8 + k) + k * 90.0)) : 1.0;
 vC = vec4(mix(uC0, uC1, r.z), edge * bl * step(uFloor, p.y)); gl_Position = c;
}`;
export const PART_FRAG = `#version 300 es
precision highp float;
in vec2 vQ; in vec4 vC; flat in float vH; out vec4 o; uniform float uShape, uAdd, uTime;
void main(){
 vec2 q = vQ; float r = length(q), a;
 if(uShape < 0.5) a = pow(max(0.0, 1.0 - r), 2.0) + 0.9 * (1.0 - smoothstep(0.16, 0.26, r));
 else if(uShape < 1.5) a = (1.0 - abs(q.x)) * smoothstep(-1.0, 0.6, q.y);
 else if(uShape < 2.5) a = step(length(vec2(q.x * 1.9 + 0.5 * q.y * q.y, q.y)), 0.9);
 else if(uShape < 3.5) a = step(abs(q.x), 0.7) * step(abs(q.y), 0.35 + 0.35 * abs(sin(uTime * 3.0 + vH * 40.0)));
 else if(uShape < 4.5) a = smoothstep(0.62, 0.74, r) * (1.0 - smoothstep(0.86, 0.98, r)) + 0.9 * step(length(q - vec2(-0.3, 0.35)), 0.15);
 else if(uShape < 5.5){ q.y = q.y * 1.1 + 0.15; q.x = abs(q.x); a = step(length(vec2(q.x, q.y - 0.62 * sqrt(q.x))), 0.68); }
 else if(uShape < 6.5) a = step(abs(q.x) * abs(q.y), 0.045) * step(r, 0.95);
 else a = step(length((q - vec2(-0.25, -0.55)) * vec2(0.8, 1.0)), 0.3) + step(abs(q.x - 0.0), 0.08) * step(-0.55, q.y) * step(q.y, 0.85) + step(abs(q.y - 0.72 + 0.5 * (q.x)), 0.13) * step(0.0, q.x) * step(q.x, 0.5);
 a = min(a, 1.0) * vC.a; if(a < 0.01) discard;
 o = uAdd > 0.5 ? vec4(vC.rgb * a, a * 0.35) : vec4(vC.rgb * a, a);
}`;

// Flat painted layers standing in the world: mountains and foreground plants.
export const SPRITE_VERT = `#version 300 es
precision highp float;
uniform mat4 uVP; uniform vec4 uRect; uniform vec4 uUv; uniform float uZ; out vec2 vT; out vec3 vW;
void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vW = vec3(mix(uRect.xy, uRect.zw, q), uZ); vT = mix(uUv.xy, uUv.zw, q); gl_Position = uVP * vec4(vW, 1.0); }`;
export const SPRITE_FRAG = `#version 300 es
precision highp float;
in vec2 vT; in vec3 vW; out vec4 o;
uniform sampler2D uTex; uniform float uMode, uClip, uFade; uniform vec3 uTint, uAir, uWindowCol; uniform float uTime;
float h21(vec2 p){ vec3 a = fract(vec3(p.xyx) * 0.1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
void main(){
 if(uClip > -900.0 && vW.y < uClip) discard;
 vec4 t = texture(uTex, vT);
 if(uMode < 2.5){ // painted mountains, one colour channel each
  float s = uMode < 0.5 ? t.r : uMode < 1.5 ? t.g : t.b;
  if(s < 0.035) discard;
  float tone = floor(s * 5.0) / 5.0, air = 1.0 - smoothstep(0.0, 0.8, 1.0 - vT.y);
  o = vec4(mix(mix(uTint, uAir, uFade), uAir, air * 0.75) * (0.72 + 0.55 * tone), 0.0);
 } else { if(t.a < 0.5) discard; o = vec4(uTint, 0.0); }

}`;

// Turns the high resolution picture into pixels: one clean sample per cell, moonlit top edges, dark outlines.
export const PIXEL_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uColor; uniform highp sampler2D uDepth; uniform vec3 uRim; uniform float uBack; out vec4 o;
float lin(float d){ return 1400.0 / (1400.5 - d * 1399.5) * 1.0; }
float cellDepth(ivec2 c, ivec2 top){ c = clamp(c, ivec2(0), top); ivec2 p = c * 2;
 return min(min(texelFetch(uDepth, p, 0).r, texelFetch(uDepth, p + ivec2(1, 0), 0).r), min(texelFetch(uDepth, p + ivec2(0, 1), 0).r, texelFetch(uDepth, p + 1, 0).r)); }
void main(){
 ivec2 c = ivec2(gl_FragCoord.xy), p = c * 2, top = textureSize(uDepth, 0) / 2 - 1;
 vec4 avg = vec4(0.0), pick = vec4(0.0); float best = 2.0;
 for(int i = 0; i < 4; i++){ ivec2 q = p + ivec2(i & 1, i >> 1); vec4 t = texelFetch(uColor, q, 0); float d = texelFetch(uDepth, q, 0).r; avg += t * 0.25; if(d < best){ best = d; pick = t; } }
 vec4 col = mix(avg, pick, 0.72);
 float z = lin(best);
 float u = lin(cellDepth(c + ivec2(0, 1), top)), d = lin(cellDepth(c - ivec2(0, 1), top)), l = lin(cellDepth(c - ivec2(1, 0), top)), r = lin(cellDepth(c + ivec2(1, 0), top));
 float gap = 0.8 + z * 0.02, fade = exp(-max(0.0, z - uBack) * 0.0085) * (1.0 - smoothstep(0.25, 0.7, col.a));
 if(best < 0.99999){
  float up = step(gap, u - z), side = max(step(gap, l - z), step(gap, r - z)), under = step(gap, d - z);
  float crease = step(gap * 0.22, 2.0 * z - u - d) * (1.0 - up) * (1.0 - under);
  col.rgb *= 1.0 - fade * (0.5 * max(side, under) * (1.0 - up) + 0.0 * crease);
  col.rgb += fade * up * (col.rgb * 0.55 + uRim * 0.10);
 }
 o = col;
}`;

// Copies a rendered world to the pixel grid: dissolve between two worlds, bloom and grade.
export const WORLD_COLOR = `
uniform sampler2D worldA, worldB; uniform vec2 worldRes; uniform float dissolve, worldFx, worldSeed; uniform vec3 mistCol;
const float TONES = 22.0;
float wh(vec2 p){ vec3 a = fract(vec3(p.xyx) * 0.1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
vec3 worldPixel(sampler2D t, vec2 c){
 vec4 a = textureLod(t, c, 0.0), b1 = textureLod(t, c, 1.4), b2 = textureLod(t, c, 2.7), b3 = textureLod(t, c, 4.3);
 return a.rgb + worldFx * (0.14 * a.rgb * a.a + 0.20 * b1.rgb * b1.a + 0.30 * b2.rgb * b2.a + 0.30 * b3.rgb * b3.a);
}
// x: how far side B has taken over this cell, y: mist along the moving front.
vec2 worldWipe(vec2 cell, vec2 c){
 float n = 0.55 * wn(cell * vec2(0.018, 0.045) + worldSeed) + 0.3 * wn(cell * vec2(0.06, 0.12) + 7.0) + 0.15 * wh(cell);
 float front = (1.0 - c.x) * 0.62 + n * 0.38, d = dissolve * 1.44 - 0.22;
 return vec2(1.0 - smoothstep(d - 0.10, d + 0.10, front), exp(-pow(abs(front - d) * 7.0, 2.0)) * sin(3.14159 * clamp(dissolve, 0.0, 1.0)));
}
vec3 worldGrade(vec3 col, vec2 uv, vec2 cell){
 vec2 q = uv - 0.5; col *= 1.05 - 0.55 * dot(q, q);
 col = 1.10 * col / (0.96 + 0.17 * col);
 float g = dot(col, vec3(0.3, 0.59, 0.11)); col = mix(vec3(g), col, 1.08);
 // A small set of tones with ordered dither between them.
 ivec2 q4 = ivec2(cell) & 3; float by = (float(((q4.x ^ q4.y) & 1) * 8 + (q4.y & 1) * 4 + (((q4.x ^ q4.y) >> 1) & 1) * 2 + ((q4.y >> 1) & 1)) + 0.5) / 16.0;
 float l = max(0.0001, max(col.r, max(col.g, col.b))), t = pow(l, 0.62) * TONES, f = floor(t), m = fract(t);
 float n = f + step(0.5 + (by - 0.5) * 0.34, m); col *= pow(n / TONES, 1.0 / 0.62) / l;
 vec3 hue = col / max(0.0001, max(col.r, max(col.g, col.b))); hue = floor(hue * 14.0 + 0.5) / 14.0;
 return max(hue * max(col.r, max(col.g, col.b)), 0.0);
}
vec3 worldColor(vec2 uv){
 vec2 cells = worldRes * 0.5, cell = floor(uv * cells), c = (cell + 0.5) / cells;
 vec3 col;
 if(dissolve <= 0.0) col = worldPixel(worldA, c);
 else {
  vec2 w = worldWipe(cell, c);
  vec3 x = w.x < 1.0 ? worldPixel(worldA, c) : vec3(0.0), y = w.x > 0.0 ? worldPixel(worldB, c) : vec3(0.0);
  col = mix(mix(x, y, w.x), mistCol, w.y * 0.62);
 }
 return worldGrade(col, uv, cell);
}`;
