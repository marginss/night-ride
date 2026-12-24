// WebGL2 fragment shaders for sky, water reflections, and display compositing.

export const VERT_SRC = `#version 300 es
precision highp float;
out vec2 uv;
void main(){
 uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
 gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const SKY_FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D clouds, ridges, trees, leftArt, rightArt;
uniform vec4 top, middle, low, air, extra;
uniform float time, scroll, seed, effects, viewTop;
uniform vec2 centers;
uniform vec4 parallax;
in vec2 uv;
out vec4 color;
const vec2 dims = vec2(3840.0, 2160.0);

vec4 noise4(vec2 p){ return textureLod(clouds, p, 0.0); }
float hash(vec2 p){
 vec3 a = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
 a += dot(a, a.yzx + 33.33);
 return fract((a.x + a.y) * a.z);
}
float pow2(float f){ return f * f; }
float starfield(vec2 p, float size){
 vec2 cell = floor(p / size);
 float n = hash(cell);
 vec2 center = vec2(fract(n * 37.1), fract(n * 175.2)) * 0.78 + 0.11;
 vec2 v = (fract(p / size) - center) * size;
 float r = dot(v, v);
 return (0.24 + 0.76 * n * n) * (0.64 + 0.36 * sin(time * (0.7 + n * 1.4) + n * 400.0)) * (exp(-r * (1.9 - 1.6 * n)) + 0.053 * exp(-r * 0.021));
}

uniform sampler2D flights;
uniform vec2 encounter;
uniform float planet;

vec4 visitor(vec2 p, float center, float type){
 if(type < 0.0) return vec4(0.0);
 float progress = (1920.0 - center) / 4200.0;
 float scale = 0.68 + 0.16 * sin(1.6 * type + seed);
 float shift = type == 2.0 ? -progress * 1090.0 : progress * 2560.0;
 float halfH = 128.0 * scale;
 float minY = viewTop + halfH + 48.0;
 float maxY = max(minY + 110.0, 680.0 - halfH);
 float bob = 34.0 * sin(0.24 * time + type);
 float y = type == 2.0
  ? mix(maxY, minY, clamp(progress + 0.5, 0.0, 1.0))
  : mix(minY + 34.0, maxY - 34.0, 0.5 + 0.5 * sin(type * 1.12 + seed)) + bob;
 vec2 anchor = vec2(1920.0 + shift, clamp(y, minY, maxY + 36.0));
 vec2 f = (p - anchor) / vec2(512.0, 256.0) / scale + 0.5;
 if(any(greaterThan(abs(f - 0.5), vec2(0.495)))) return vec4(0.0);
 float t = mod(time * (type == 3.0 ? 26.0 : type == 4.0 ? 16.0 : type == 1.0 ? 7.0 : 10.0), 16.0);
 vec2 q = vec2(floor(t) + f.x, type + f.y) / vec2(16.0, 8.0);
 vec4 a = textureLod(flights, q, 0.0);
 vec4 b = textureLod(flights, vec2((mod(floor(t) + 1.0, 16.0) + f.x) / 16.0, q.y), 0.0);
 vec4 v = mix(vec4(a.rgb * a.a, a.a), vec4(b.rgb * b.a, b.a), fract(t));
 float opacity = (1.0 - smoothstep(0.27, 0.477, abs(progress))) * 0.95;
 return v * opacity;
}

vec3 sky(vec2 p){
 p = floor(p / 6.0) * 6.0 + 3.0;
 float y = clamp(p.y / 1390.0, 0.0, 1.0);
 vec3 sCol = mix(top.rgb, middle.rgb, smoothstep(-0.1, 0.98, y));
 sCol = mix(sCol, low.rgb, smoothstep(0.35, 1.12, y));
 vec2 st = (p + vec2(0.047 * scroll + seed, 0.0)) / vec2(3840.0, 2160.0);
 vec4 m = noise4(st * 0.74);
 float galaxy = exp(-pow2((st.y - 0.32 - 0.32 * sin(st.x * 3.3 + 1.1) + 0.14 * (m.g - 0.5)) * 6.0));
 float density = galaxy * pow2(m.r + 0.54 * m.g);
 sCol += vec3(0.066, 0.075, 0.137) * density;
 float lights = starfield(st * dims, 53.0) + 0.43 * starfield(st * dims + 619.0, 23.0);
 lights += 0.28 * smoothstep(0.968, 0.998, noise4(st * 1.35).b) * density;
 sCol += vec3(0.79, 0.88, 1.0) * lights * (1.0 - smoothstep(0.2, 0.82, y));

 float moonX = 1920.0 + 1260.0 * sin((scroll * 0.000046) + seed);
 float minY = max(252.0, viewTop + 134.0);
 float moonY = mix(minY, max(528.0, minY + 75.0), 0.5 + 0.5 * sin(0.000078 * scroll + seed * 3.0));
 vec2 q = p - vec2(moonX, moonY);
 float r = length(q);
 float radius = 77.0 + 21.0 * sin(scroll * 0.000119 + seed * 2.0);
 vec3 moon = mix(vec3(0.74, 0.884, 1.0), vec3(1.0, 0.724, 0.4), middle.a);
 sCol += moon * (0.28 * exp(-abs(r - radius) * 0.016) + 0.12 * exp(-r * 0.0021));
 if(r < radius + 2.0){
  vec2 s = q / radius;
  float z = sqrt(max(0.0, 1.0 - dot(s, s)));
  vec4 cr = noise4(0.36 * s + 0.1 * z);
  float lunar = 0.67 + 0.09 * cr.r + 0.12 * cr.g + 0.04 * cr.b - 0.11 * smoothstep(0.61, 0.77, cr.a);
  float phase = smoothstep(-0.075, 0.04, z + s.x * (0.52 + 0.46 * sin(scroll * 0.000095)));
  sCol = mix(sCol, mix(sCol * 0.73, moon * lunar, phase), 1.0 - smoothstep(radius - 1.0, radius + 1.0, r));
 }
 if(planet > 0.001){
  vec2 body = p - vec2(1920.0 - 1120.0 * sin(scroll * 0.000046 + seed), max(530.0, viewTop + 310.0));
  vec2 coord = mat2(0.954, 0.30, -0.30, 0.954) * body;
  vec2 oval = coord * vec2(1.0, 4.0);
  float rings = length(oval);
  float dist = length(body);
  float z = sqrt(max(0.0, 1.0 - pow2(dist / 282.0)));
  if(dist < 282.0){
   float band = noise4(vec2(coord.x / 2800.0, coord.y * 0.002 - 0.07 * z)).r;
   vec3 planetColor = mix(vec3(0.25, 0.18, 0.47), vec3(0.88, 0.52, 0.56), band + 0.32 * sin(coord.y * 0.036 - 1.6 * z));
   float sun = clamp(0.15 + z * 0.48 - dot(body, vec2(0.001, 0.002)), 0.04, 1.0);
   sCol = mix(sCol, planetColor * sun + 0.16 * vec3(0.7, 0.74, 1.0) * pow2(max(0.0, 1.0 - z)), planet);
  }
  if(rings > 362.0 && rings < 643.0 && (coord.y > 0.0 || dist > 282.0)){
   float dust = 0.26 + 0.33 * sin(0.031 * rings) + 0.12 * sin(0.35 * rings) + 0.11 * sin(1.02 * rings);
   sCol += vec3(0.67, 0.54, 0.97) * planet * max(0.0, dust) * smoothstep(362.0, 419.0, rings) * (1.0 - smoothstep(582.0, 643.0, rings));
  }
 }
 if(top.a > 0.002){
  vec2 a = vec2(st.x * 0.68 + time * 0.002, st.y);
  float v = a.y - 0.28 - 0.093 * sin(a.x * 9.0 + time * 0.13) - 0.21 * noise4(vec2(a.x * 0.6, time * 0.001)).a;
  vec4 w = noise4(vec2(a.x * 1.5 + time * 0.004, v * 0.11));
  v += 0.10 * (w.a - 0.45);
  float curtain = (0.4 + w.r * 0.7 + 0.37 * noise4(vec2(a.x * 5.0, v * 0.04)).g) * exp(-abs(v) * (v < 0.0 ? 9.0 : 61.0));
  sCol += mix(vec3(0.011, 0.36, 0.25), vec3(0.14, 0.11, 0.38), smoothstep(0.0, 0.28, -v)) * curtain * top.a;
 }
 float tick = time / 21.0 + seed;
 float ma = fract(tick) * 14.0;
 if(ma < 1.0){
  vec2 v = p - vec2(300.0 + 2750.0 * hash(vec2(floor(tick))) + 680.0 * ma, max(76.0, viewTop + 48.0) + 360.0 * ma);
  float d = v.y - v.x * 0.5294;
  sCol += vec3(0.72, 0.86, 1.0) * smoothstep(-230.0, 0.0, v.x) * step(v.x, 0.0) * exp(-abs(d) * 0.83) * sin(ma * 3.14159);
 }
 vec2 cloudUv = (p + vec2(0.19 * scroll + time * 11.0, seed)) / vec2(4250.0, 1620.0);
 vec4 cl = noise4(cloudUv + 0.057 * m.r);
 float wisps = cl.r + 0.23 * noise4(cloudUv * 2.7 + vec2(0.003 * time, 0.0)).a + 0.13 * cl.g;
 float weight = smoothstep(0.58, 0.98, wisps) * (0.27 + 0.5 * air.a) * (0.52 + 0.48 * y);
 sCol = mix(sCol, sCol * 0.48 + low.rgb * (0.17 + 0.42 * y) * (0.5 + cl.g), weight);
 return sCol;
}

vec3 terrain(vec2 p, vec3 c){
 float smog = low.a;
 float size = air.z;
 float x = p.x;
 for(int k = 0; k < 3; k++){
  float f = float(k);
  float h = (1.0 - f * 0.245) * size;
  float y = 1.0 - (1396.0 - p.y) / (h * 1024.0);
  if(y <= 0.0) continue;
  vec2 u = vec2((x + parallax[k] + f * 3127.0 + seed) / 8192.0, min(y, 0.998));
  float stone = textureLod(ridges, u, 1.15 + f * 0.55)[k];
  if(stone < 0.004) continue;
  vec3 rock = top.rgb * 0.64 + middle.rgb * (0.17 + 0.37 * stone) + vec3(0.067, 0.093, 0.13) * stone;
  rock += vec3(0.37, 0.45, 0.5) * smoothstep(0.51, 0.89, stone) * (1.0 - y) * extra.z;
  rock = mix(rock, low.rgb, 0.24 - 0.10 * f);
  float v = noise4(vec2(u.x * 4.0 + time * 0.0023, p.y / 405.0)).r;
  float fog = (0.033 + smog * 0.17) * smoothstep(0.18, 0.93, y) * (0.4 + v);
  c = mix(c, rock + fog * low.rgb, smoothstep(0.001, 0.043, stone));
 }
 if(p.y > 1150.0){
  vec2 u = vec2((x + parallax.w) / 6060.0, 0.49 - (1392.0 - p.y) / 555.0);
  float sway = 0.0016 * sin(time * 0.71 + u.x * 34.0 + p.y * 0.006) * smoothstep(1150.0, 1750.0, p.y);
  u.x += sway;
  float a = textureLod(trees, u, 0.7).a;
  c = mix(c, top.rgb * 0.87 + 0.19 * middle.rgb + 0.08 * low.rgb, a * extra.x);
 }
 return c;
}

uniform vec4 devices[16];
uniform int controls;

vec3 fixtures(vec2 p, vec3 rgb){
 for(int i = 0; i < 16; i++){
  if(i >= controls) break;
  vec4 obj = devices[i];
  vec2 q = (p - obj.xy) / obj.z;
  int kind = int(obj.w);
  if(kind == 1){
   float t = time * 0.43 + obj.z * 0.01;
   float x = q.x * cos(t);
   float y = abs(q.y + q.x * 0.048 * sin(t));
   float cone = smoothstep(0.01, 0.08, x) * (1.0 - smoothstep(0.059, 0.134, y / (abs(q.x) + 0.16))) * (1.0 - smoothstep(0.1, 1.3, abs(q.x)));
   float near = exp(-length(q) * 17.0);
   rgb += vec3(1.0, 0.79, 0.38) * (0.115 * cone * abs(cos(t)) + near * (0.12 + 0.31 * pow(max(sin(t), 0.0), 6.0)));
   continue;
  }
  if(any(greaterThan(abs(q), vec2(1.13)))) continue;
  float r = length(q);
  if(r > 1.12) continue;
  float n = kind == 2 ? 4.0 : kind == 5 ? 3.0 : kind == 4 ? 36.0 : 24.0;
  float spin = kind == 2 ? 0.19 : kind == 5 ? 0.34 : kind == 4 ? 0.067 : 0.042;
  float interval = 6.2831853 / n;
  float phi = atan(q.y, q.x) - time * spin - obj.z * 0.041;
  float angle = mod(phi + 0.5 * interval, interval) - 0.5 * interval;
  float u = r * cos(angle), v = r * sin(angle);
  float aa = 1.07 / obj.z;
  if(kind == 2){
   if(u > 0.3 && u < 0.96 && v > 0.0 && v < 0.197){
    vec3 fabric = mix(vec3(0.30, 0.19, 0.16), vec3(0.69, 0.51, 0.37), smoothstep(0.02, 0.18, v));
    if(fract(u * 16.0) < 0.113 || v > 0.179) fabric = vec3(0.083, 0.059, 0.095);
    rgb = mix(rgb, fabric, 0.92);
   }
   if(u > 0.087 && u < 1.0) rgb = mix(rgb, abs(v) < 0.006 ? vec3(0.78, 0.5, 0.26) : vec3(0.16, 0.095, 0.075), 1.0 - smoothstep(0.022 - aa, 0.022 + aa, abs(v)));
  } else if(kind == 5){
   float w = 0.007 + 0.051 * max(0.0, min(u * 3.4, (1.0 - u) * 1.6));
   vec3 tint = v < 0.0 ? vec3(0.31, 0.38, 0.45) : vec3(0.54, 0.65, 0.71);
   if(u > 0.827 && u < 0.891) tint = vec3(0.82, 0.28, 0.18);
   if(u > 0.097 && u < 1.0) rgb = mix(rgb, tint, 1.0 - smoothstep(w - aa, w + aa, abs(v)));
  } else {
   if(r < 1.0 && r > 0.155) rgb = mix(rgb, vec3(0.62, 0.44, 0.28), 1.0 - smoothstep(0.004 - aa, 0.004 + aa, abs(v)));
   if(kind == 3){
    float arm = atan(q.y, q.x) - angle;
    vec2 hub = vec2(cos(arm), sin(arm));
    vec2 delta = q - hub - vec2(0.0, 0.044);
    if(abs(delta.x) < 0.058 && abs(delta.y) < 0.055) rgb = abs(delta.x) < 0.046 && abs(delta.y) < 0.029 ? vec3(1.0, 0.68, 0.22) : vec3(0.27, 0.12, 0.17);
    if(length(vec2(u - 0.41, v)) < 0.021 || length(q - hub) < 0.018) rgb = vec3(1.0, 0.84, 0.49);
   } else {
    if(u > 0.81 && u < 0.996 && abs(v) < 0.041) rgb = mix(vec3(0.19, 0.13, 0.14), vec3(0.56, 0.38, 0.21), 0.55 + v * 9.0);
    if(length(vec2(u - 0.77, v)) < 0.027) rgb = vec3(1.0, 0.64, 0.18);
   }
  }
 }
 return rgb;
}

uniform float texelSpan;
vec4 lightArt(vec4 art, vec2 cell){
 float l = max(art.r, max(art.g, art.b));
 if(l > 0.34 && effects > 0.0){
  vec2 wcell = floor(cell / vec2(4.0, 3.0));
  float n = hash(wcell);
  float n2 = hash(wcell + vec2(17.3, 9.1));
  float mask = smoothstep(0.34, 0.72, l) * effects;
  float warm = smoothstep(0.04, 0.30, art.r - art.b);
  float gain = 1.10 + 0.15 * sin(time * (0.55 + n * 1.05) + n * 290.0);
  if(n < 0.24){
   float sw = smoothstep(-0.22, 0.22, sin(time * (0.28 + n2 * 0.42) + n * 190.0) + 0.12);
   gain = mix(0.24, 1.26, sw);
  } else if(n < 0.40){
   if(warm > 0.3){
    float fl = 0.5 + 0.5 * sin(time * (2.2 + n2 * 2.2) + n * 90.0) * cos(time * 1.3 + n2 * 40.0);
    gain = 0.86 + 0.36 * fl;
   } else {
    float pulse = pow(0.5 + 0.5 * sin(time * (1.6 + n2 * 1.9) + n * 140.0), 3.0);
    gain = 0.42 + 0.94 * pulse;
   }
  }
  vec3 tint = mix(vec3(1.0), mix(vec3(0.96, 1.02, 1.06), vec3(1.08, 1.01, 0.90), warm), mask * 0.55);
  art.rgb *= mix(vec3(1.0), tint * gain, mask);
 }
 return art;
}
vec4 sampleArt(sampler2D atlas, vec2 q){
 vec2 size = vec2(textureSize(atlas, 0));
 vec2 cell = q * size;
 float base = floor(cell.x + 0.5);
 float blend = clamp(0.5 + (cell.x - base) * 6.0 / texelSpan, 0.0, 1.0);
 float cy = clamp(floor(cell.y), 0.0, size.y - 1.0);
 float x0 = clamp(base - 1.0, 0.0, size.x - 1.0), x1 = clamp(base, 0.0, size.x - 1.0);
 vec4 a0 = lightArt(textureLod(atlas, vec2(x0 + 0.5, cy + 0.5) / size, 0.0), vec2(x0, cy));
 vec4 a1 = lightArt(textureLod(atlas, vec2(x1 + 0.5, cy + 0.5) / size, 0.0), vec2(x1, cy));
 return mix(a0, a1, blend);
}

void main(){
 vec2 p = uv * dims;
 if(p.y > 1530.0){ color = vec4(0.0); return; }
 vec3 base = sky(p);
 vec4 actor = visitor(p, centers.x, encounter.x) + visitor(p, centers.y, encounter.y);
 vec3 back = terrain(p, base * (1.0 - actor.a) + actor.rgb);
 float mist = (0.5 + 0.5 * effects) * low.a * exp(-pow2((p.y - 1336.0) * 0.007));
 back += mist * (0.11 + 0.18 * noise4(vec2((p.x + 0.54 * scroll + time * 10.0) / 3790.0, p.y * 0.003)).r) * low.rgb;
 float horizonFog = exp(-pow2((p.y - 1080.0) / 235.0)) * (0.08 + 0.13 * low.a);
 vec3 fogTint = low.rgb * 0.58 + middle.rgb * 0.42;
 back = mix(back, fogTint, horizonFog * 0.36);
 float cutX = (centers.x + centers.y) * 0.5;
 vec2 qL = (p - vec2(centers.x - 4200.0, 180.0)) / vec2(8400.0, 1350.0);
 vec2 qR = (p - vec2(centers.y - 4200.0, 180.0)) / vec2(8400.0, 1350.0);
 vec4 left = vec4(0.0), right = vec4(0.0);
 if(qL.x > 0.0 && qL.x < 1.0 && qL.y > 0.0 && qL.y < 1.0) left = sampleArt(leftArt, qL);
 if(qR.x > 0.0 && qR.x < 1.0 && qR.y > 0.0 && qR.y < 1.0) right = sampleArt(rightArt, qR);
 float cut = step(cutX, p.x);
 vec4 art = left + right;
 vec2 aq = mix(qL, qR, cut);
 aq = (floor(aq * vec2(1400.0, 225.0)) + 0.5) / vec2(1400.0, 225.0);
 art.rgb *= 0.912 + 0.082 * noise4(aq * vec2(3.7, 1.1)).b + 0.10 * noise4(aq * vec2(12.0, 3.8)).g;
 vec4 material = noise4(aq * vec2(29.0, 19.0));
 float grain = (material.r - 0.5) * 0.032 + (material.g - 0.5) * 0.018;
 float glint = smoothstep(0.72, 0.96, material.b) * smoothstep(0.20, 0.92, aq.y) * 0.012;
 art.rgb += art.a * (grain + glint) * vec3(0.72, 0.86, 1.05);
 float farArt = 1.0 - smoothstep(0.10, 0.62, aq.y);
 art.rgb = mix(art.rgb, fogTint, art.a * farArt * (0.07 + 0.10 * low.a));
 art.a *= 1.0 - farArt * 0.035;
 float seam = exp(-abs(p.x - cutX) / 380.0) * smoothstep(480.0, 930.0, p.y) * (0.10 + 0.12 * low.a);
 back = mix(back, mix(back, low.rgb * 0.58 + middle.rgb * 0.42, 0.34), seam);
 float veil = exp(-pow2((p.y - 1390.0) / 58.0));
 back = mix(back, fogTint, veil * (0.065 + 0.085 * low.a) * effects);
 art.rgb += mist * art.a * 0.028 * low.rgb;
 color = vec4(fixtures(p, back * (1.0 - art.a) + art.rgb), art.a);
}
`;

export const WATER_FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D clouds, trees, skyTex, edgeL, edgeR;
uniform vec4 top, middle, low, air, extra;
uniform vec2 centers;
uniform vec4 local, flakes;
uniform float time, scroll, seed, effects;
in vec2 uv;
out vec4 color;
const vec2 dims = vec2(3840.0, 2160.0);

vec4 noise4(vec2 p){ return textureLod(clouds, p, 0.0); }
float hash(vec2 p){
 vec3 a = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
 a += dot(a, a.yzx + 33.33);
 return fract((a.x + a.y) * a.z);
}
float sq(float f){ return f * f; }

// Decode 16-bit shoreline depth packed into RG8 with linear interpolation.
float edgeSample(sampler2D tex, float u){
 float x = clamp(u * 1400.0 - 0.5, 0.0, 1399.0);
 int i0 = int(floor(x));
 int i1 = min(i0 + 1, 1399);
 float f = fract(x);
 vec2 e0 = texelFetch(tex, ivec2(i0, 0), 0).rg;
 vec2 e1 = texelFetch(tex, ivec2(i1, 0), 0).rg;
 float v0 = e0.r * 255.0 + e0.g * 65280.0;
 float v1 = e1.r * 255.0 + e1.g * 65280.0;
 return mix(v0, v1, f);
}

float edge(float x){
 vec2 a = (x - centers) / 8400.0 + 0.5;
 float bottom = 1210.0;
 if(a.x > 0.0 && a.x < 1.0) bottom = edgeSample(edgeL, a.x);
 if(a.y > 0.0 && a.y < 1.0) bottom = edgeSample(edgeR, a.y);
 return clamp(bottom + 180.0, 1390.0, 1529.0);
}

vec3 sea(vec2 p, float shore){
 float h = max(0.0, p.y - shore);
 float depth = (p.y - 1390.0) / 770.0;
 float x = p.x + scroll;
 float v = log(1.0 + depth * 2.7);
 vec2 q = vec2(x * 0.000038, v * 0.326);
 vec4 a = noise4(q * vec2(0.56, 1.0) + vec2(time * 0.0041, -time * 0.0071));
 vec4 b = noise4(q * vec2(0.28, 0.65) - vec2(time * 0.0033, time * 0.0059));
 vec4 c = noise4(q * vec2(1.46, 1.87) + vec2(-time * 0.0032, 0.0052 * time));
 float ripple = (a.b - 0.5) * 0.36 + (b.b - 0.5) * 0.29 + (c.b - 0.5) * 0.21;
 float crest = sin(128.0 * v + 1.3 * sin(74.0 * v + 0.006 * x + time * 0.72) + 0.009 * x + time * 1.1);
 float wave = ripple * 0.44 + 0.12 * crest + 0.08 * (a.g - 0.5);
 float d = 1.0 - exp(-h / 125.0);
 float dx = (wave + 0.28 * (c.g - 0.5)) * (3.0 + d * 39.0 + depth * 85.0);
 float dy = wave * (2.0 + 0.38 * h) + 0.17 * crest * h;
 float sy = mix(shore, 1390.0, d * 0.69) - h * 1.04 - dy;
 float border = smoothstep(0.0, 96.0, min(p.x, dims.x - p.x));
 vec2 r = vec2(p.x + dx * border, clamp(sy, 0.0, shore - 1.0));
 float lod = mix(1.0, 4.0, clamp(depth, 0.0, 1.0));
 vec3 refl = textureLod(skyTex, r / dims, lod).rgb;
 refl *= vec3(0.88, 0.94, 1.0);
 float spec = smoothstep(0.40, 0.92, wave);
 float lumi = max(max(refl.r, refl.g), refl.b);
 vec3 water = mix(vec3(0.015, 0.046, 0.09) + middle.rgb * 0.25 + low.rgb * 0.038, top.rgb * 0.61 + vec3(0.014, 0.028, 0.064), depth);
 vec3 result = water * (0.84 + 0.13 * wave + 0.16 * spec) + refl * (0.23 - 0.12 * depth + 0.07 * spec);
 result += vec3(0.15, 0.23, 0.31) * spec * (0.08 + depth * 0.20) * (0.53 + c.r);
 result += refl * smoothstep(0.38, 0.86, lumi) * (0.16 + 0.24 * spec) * (1.0 - 0.62 * depth);
 result = mix(result, mix(middle.rgb * 0.30 + low.rgb * 0.10, result, 0.72), smoothstep(0.20, 0.95, depth) * 0.12);
 float offshore = 1.0 - smoothstep(0.0, 24.0, shore - 1390.0);
 if(h < 168.0 && offshore > 0.0){
  float blur = smoothstep(0.0, 70.0, h);
  vec2 line = vec2(r.x + wave * h * 0.38, 1389.0 - min(45.0, h * (0.47 + wave))) / dims;
  vec3 horizon = textureLod(skyTex, line, 1.3 + 3.0 * blur).rgb;
  float falloff = 43.0 + 21.0 * low.a + 13.0 * (b.r - 0.5) + 9.0 * wave;
  float veil = exp(-h / falloff) * (1.0 - smoothstep(115.0, 168.0, h));
  result = mix(result, horizon, offshore * veil * (0.97 - 0.07 * abs(crest)));
 }
 float nearRock = smoothstep(0.0, 9.0, shore - 1390.0);
 result *= 1.0 - 0.49 * nearRock * exp(-h * 0.065);
 if(h < 30.0){
  float run = sin(x * 0.037 - time * 1.52 + 1.6 * b.g) + 0.48 * sin(x * 0.097 + time * 2.0);
  float foam = exp(-sq((h - 4.0 - 2.1 * run) * 0.52)) * smoothstep(0.31, 0.9, a.b + 0.34 * run + 0.28 * wave);
  result += vec3(0.29, 0.4, 0.51) * nearRock * foam;
 }
 return result;
}

vec3 weather(vec2 p, vec3 col){
 if(air.y > 0.002){
  vec2 q = p + local.yz;
  vec2 pos = vec2(q.x / 52.0, q.y / 82.0);
  float z = hash(mod(floor(pos), 128.0));
  vec2 f = fract(pos) - 0.5;
  float drop = exp(-abs(f.x + 0.25 * f.y) * 59.0) * (1.0 - smoothstep(0.0, 0.26, abs(f.y))) * z * z;
  col += vec3(0.095, 0.137, 0.2) * drop * air.y;
 }
 float snow = air.x;
 for(int k = 0; k < 2; k++){
  float i = float(k);
  vec2 q = p + (k == 0 ? flakes.xy : flakes.zw);
  vec2 st = q / (134.0 + i * 129.0);
  vec2 cell = floor(st);
  float h = hash(mod(cell, 128.0));
  vec2 f = (fract(st) - vec2(0.50 + 0.37 * sin(time * 0.8 + h * 123.0), 0.15 + 0.68 * h)) * (134.0 + i * 129.0);
  float r = dot(f, f);
  float glow = exp(-r / (3.0 + i * 9.0)) + 0.16 * exp(-r / (35.0 + i * 79.0));
  col += vec3(0.66, 0.8, 1.0) * glow * snow * (0.19 + 0.57 * h);
 }
 if(extra.x + extra.w > 0.005 && p.y > 1050.0){
  vec2 q = (p + vec2(local.w, 0.0)) / vec2(132.0, 128.0);
  float r = hash(mod(floor(q), 128.0));
  vec2 f = fract(q) - 0.5 - 0.36 * vec2(sin(time * 0.59 + r * 44.0), cos(time * 0.77 + r * 83.0));
  float d = dot(f, f);
  float intensity = smoothstep(0.2, 0.88, sin(time * 1.31 + r * 120.0)) * smoothstep(1050.0, 1530.0, p.y);
  col += mix(vec3(1.0, 0.84, 0.39), vec3(1.0, 0.25, 0.04), extra.w) * (0.91 * exp(-d * 5555.0) + 0.18 * exp(-d * 220.0)) * intensity * max(extra.x * 0.69, extra.w);
 }
 return col;
}

void main(){
 vec2 p = uv * dims;
 vec4 land = textureLod(skyTex, uv, 0.0);
 vec3 c = land.rgb;
 if(p.y > 1390.0 && land.a < 0.999){
  float shore = edge(p.x);
  c = mix(sea(p, shore), land.rgb, land.a);
 }
 if(p.y > 1600.0){
  vec2 q = vec2((p.x + local.x + seed) / 8192.0, clamp(0.499 - (2160.0 - p.y) / 986.0, 0.022, 0.499));
  vec4 tree = textureLod(trees, q, 0.0);
  vec4 rock = textureLod(trees, vec2(q.x + 0.34, q.y + 0.5), 0.0);
  float a = tree.a * extra.x * (0.52 + 0.48 * sin(0.00058 * scroll + seed));
  c = mix(c, tree.rgb * 0.34 + top.rgb * 0.24, a);
  c = mix(c, rock.rgb * 0.31 + top.rgb * 0.23, rock.a * (0.53 + 0.47 * sin(0.00073 * scroll + 1.0)));
 }
 if(effects > 0.0) c = mix(c, weather(p, c), effects);
 float hi = max(c.r, max(c.g, c.b));
 float sat = hi - min(c.r, min(c.g, c.b));
 color = vec4(c, smoothstep(0.34, 0.84, hi + sat * 0.22));
}
`;

// kinds.x / kinds.y say what sits on each side of a dissolve: 0 a generated world, 1 a panorama.
export const showFrag = (worldColor) => `#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
out vec4 color;
uniform sampler2D image, skyTex;
uniform vec2 crop;
uniform float flip, fade;
uniform sampler2D letters;
uniform sampler2D menuTex;
uniform sampler2D ui; // live text: scene title, info panel title, Spotify row
uniform vec2 kinds;
uniform vec2 spotify; // brightness of the row, unused
uniform vec4 menuState;
uniform vec2 panel;
uniform vec3 toast;
uniform float uiScale, effects, started, intro;
uniform vec2 viewport;
const vec2 sceneSize = vec2(3840.0, 2160.0);
const float pixelStep = 6.0;

vec3 sceneToast(vec3 c, vec2 q){
 if(toast.x < 0.0 || panel.x >= 0.0 || menuState.x >= 0.5) return c;
 float fadeIn = smoothstep(0.0, 1.0, toast.y);
 float fadeOut = 1.0 - smoothstep(6.0, 7.4, toast.y);
 float a = fadeIn * fadeOut;
 if(a <= 0.001) return c;
 float s = uiScale * 0.60;
 float lift = (1.0 - fadeIn) * 10.0;
 vec2 p = floor(vec2(q.x, (q.y - 1.0)) * viewport / s + vec2(-56.0, 82.0 - lift)) + 0.5;
 if(p.x < 0.0 || p.x >= 840.0 || p.y < 0.0 || p.y >= 48.0) return c;
 if(p.y < 40.0){
  vec4 title = textureLod(ui, (p + vec2(8.0, 0.0)) / vec2(1024.0, 256.0), 0.0);
  c = mix(c, title.rgb, title.a * a * 0.68);
 } else if(p.y >= 42.0 && p.y < 44.0 && p.x < toast.z){
  c = mix(c, vec3(0.92, 0.76, 0.50), a * 0.34);
 }
 return c;
}

vec3 overlay(vec3 c, vec2 q){
 if(panel.x < 0.0) return c;
 vec2 p = floor((q - vec2(0.5, 1.0)) * viewport / uiScale + vec2(512.0, 294.0)) + 0.5;
 vec2 r = abs(p - vec2(512.0, 118.0)) - vec2(539.0, 138.0);
 float dist = max(max(r.x, r.y), r.x + r.y + 12.0);
 if(dist > 0.0) return c;
 if(dist > -3.0) return vec3(0.79, 0.58, 0.34);
 c = mix(c, vec3(0.022, 0.042, 0.087), 0.92);
 if(p.x < 0.0 || p.x >= 1024.0 || p.y < 0.0 || p.y >= 239.0) return c;
 vec2 t;
 if(p.y < 40.0){
  vec4 name = textureLod(ui, (p + vec2(0.0, 64.0)) / vec2(1024.0, 256.0), 0.0);
  return mix(c, panel.y > 0.0 ? vec3(0.6, 1.0, 0.87) : name.rgb, name.a);
 }
 else if(p.y < 47.0) return p.y < 44.0 && p.y > 40.0 ? mix(c, vec3(0.26, 0.46, 0.54), 0.44) : c;
 else {
  float cy = p.y - 47.0;
  t = cy < 96.0 ? vec2(p.x, 4000.0 + cy) : vec2(1024.0 + p.x, 4000.0 + cy - 96.0);
 }
 vec4 label = textureLod(letters, t / 4096.0, 0.0);
 return mix(c, label.rgb, label.a);
}

uniform vec2 menuSize;
uniform vec4 menuValues;
uniform float uiTime;

vec4 ink(vec2 p){
 return textureLod(menuTex, p / vec2(2048.0, 1024.0), 0.0);
}

vec3 menuOverlay(vec3 c, vec2 uvScreen){
 if(menuState.x < 0.5) return c;
 bool settings = menuState.x > 1.5;
 vec2 p = uvScreen * menuSize - vec2(menuSize.x * 0.082, (menuSize.y - 1024.0) * 0.5);
 float width = settings ? 760.0 : 590.0;
 p = floor(p);
 float shade = 1.0 - smoothstep(width * 0.68, width + 390.0, p.x);
 c = mix(c, vec3(0.014, 0.029, 0.077), shade * 0.86 + 0.065);
 float leftEdge = -36.0;
 bool pauseFooter = !settings && started > 0.5 && p.y >= 914.0 && p.y < 974.0;
 if(p.x < leftEdge || (p.x >= 768.0 && !pauseFooter) || p.x >= 1080.0 || p.y < 0.0 || p.y >= 1024.0) return c;
 float pitch = settings ? 78.0 : 80.0;
 float first = settings ? 294.0 : 546.0;
 float row = floor((p.y - first) / pitch + 0.5);
 float y = p.y - first - row * pitch;
 bool selected = row == menuState.y;
 float pulse = 0.5 + 0.5 * sin(uiTime * 2.35);
 vec3 gold = vec3(1.0, 0.809, 0.504);
 if(row >= 0.0 && row < (settings ? 6.0 : 2.0) && p.x >= leftEdge && p.x < width && abs(y) < 34.0){
  vec2 cell = floor(vec2(p.x, y) / 3.0) * 3.0 + 1.5;
  float grad = 1.0 - smoothstep(width * 0.72, width, cell.x);
  float inset = min(cell.x - leftEdge, width - cell.x) + 32.0 - abs(cell.y);
  if(selected && inset >= 9.0){
   c = mix(c, vec3(0.87, 0.64, 0.34), grad * (0.14 + 0.035 * pulse));
   c += gold * grad * (0.48 + 0.12 * pulse) * step(29.0, abs(cell.y));
   float r = abs(cell.x + 10.5) + abs(cell.y);
   c += gold * (0.27 * exp(-r * 0.088) + 1.0 - smoothstep(7.0, 9.0, r) + 0.52 * (1.0 - smoothstep(0.3, 1.8, abs(r - 13.0))));
  }
 }
 vec4 glyph = (p.x >= 0.0 && p.x < 768.0) ? ink(p + 0.5 + vec2(settings ? 768.0 : 0.0, 0.0)) : vec4(0.0);
 if(settings && p.y >= 567.0){
  glyph = vec4(0.0);
  if(p.x >= 0.0 && p.x < 768.0 && p.y < 645.0) glyph = textureLod(ui, (p + 0.5 + vec2(0.0, 128.0 - 567.0)) / vec2(1024.0, 256.0), 0.0);
  else if(p.x >= 0.0 && p.x < 768.0 && p.y < 723.0) glyph = ink(p + 0.5 + vec2(768.0, -78.0));
 }
 if(!pauseFooter && p.y >= 900.0) glyph = vec4(0.0);
 if(pauseFooter && p.x >= 315.0 && p.x < 630.0) glyph = ink(vec2(768.0 + p.x - 315.0, 730.0 + p.y - 944.0) + 0.5);
 else if(pauseFooter && p.x >= 677.0 && p.x < 1070.0) glyph = ink(vec2(768.0 + p.x - 677.0, 810.0 + p.y - 944.0) + 0.5);
 if(!settings && p.y > 666.0 && p.y < 760.0) glyph = vec4(0.0);
 if(settings && row >= 0.0 && row < 4.0 && abs(y) < 24.0 && abs(p.x - 638.0) < 78.0){
  float entry = row == 0.0 ? menuState.z : row == 1.0 ? 12.0 + menuValues.x : row == 2.0 ? 17.0 + menuValues.y : 17.0 + menuValues.z;
  glyph = ink(vec2(1664.0 + 256.0 * floor(entry / 19.0) + p.x - 638.0, 25.0 + mod(entry, 19.0) * 50.0 + y));
 }
 if(!settings && started > 0.5 && row == 0.0 && abs(y) < 19.0 && p.x >= 0.0 && p.x < 360.0)
  glyph = p.x >= 16.0 ? ink(vec2(1536.0 + p.x - 16.0, 990.0 + clamp(y, -16.0, 15.0))) : vec4(0.0);
 if(row >= 0.0 && row < (settings ? 6.0 : 2.0) && abs(y) < 34.0){
  if(settings && row == 4.0) glyph.rgb *= spotify.x;
  if(!selected) glyph.rgb *= vec3(0.75, 0.80, 0.88);
  else if(p.x < 530.0 && glyph.r > 0.5) glyph.rgb = mix(glyph.rgb, gold, 0.48);
 }
 return mix(c, glyph.rgb, glyph.a);
}

${worldColor}
vec4 resolveBlock(vec2 center){
 vec2 texel = 1.0 / vec2(textureSize(image, 0));
 int width = textureSize(image, 0).x / 640;
 vec4 total = vec4(0.0);
 if(width == 6){
  for(int j = -1; j <= 1; j++) for(int i = -1; i <= 1; i++)
   total += textureLod(image, center + vec2(float(i), float(j)) * 2.0 * texel, 0.0);
  return total / 9.0;
 }
 vec2 d = texel * (width == 4 ? 1.0 : 2.0 / 3.0);
 for(int j = -1; j <= 1; j += 2) for(int i = -1; i <= 1; i += 2)
  total += textureLod(image, center + vec2(float(i), float(j)) * d, 0.0);
 return total * 0.25;
}

vec4 movingColumn(vec2 p){
 float dy = 1.0 / float(textureSize(image, 0).y);
 int width = textureSize(image, 0).x / 640;
 if(width == 6){
  vec2 stepY = vec2(0.0, 2.0 * dy);
  return (textureLod(image, p - stepY, 0.0) + textureLod(image, p, 0.0) + textureLod(image, p + stepY, 0.0)) / 3.0;
 }
 vec2 stepY = vec2(0.0, dy * (width == 4 ? 1.0 : 2.0 / 3.0));
 return (textureLod(image, p - stepY, 0.0) + textureLod(image, p + stepY, 0.0)) * 0.5;
}

vec3 panorama(out vec3 blurred){
 vec2 p = (uv - 0.5) * crop + 0.5;
 if(flip > 0.0) p.y = 1.0 - p.y;
 float viewX = p.x;
 vec2 block = floor(p * sceneSize / pixelStep);
 p = (block + 0.5) * pixelStep / sceneSize;
 float lod = log2(float(textureSize(image, 0).x) / sceneSize.x);
 float coverage = textureLod(skyTex, p, 2.6 + lod).a;
 float moving = smoothstep(0.02, 0.42, coverage);
 vec4 a;
 if(moving < 1.0) a = resolveBlock(p);
 if(moving > 0.0){
  vec2 local = vec2(viewX, p.y);
  vec4 column = movingColumn(local);
  a = moving == 1.0 ? column : mix(a, column, moving);
  p = mix(p, local, moving);
 }
 vec4 g0 = textureLod(image, p, max(1.8, 2.3 + lod));
 vec4 b = textureLod(image, p, 3.2 + lod), d = textureLod(image, p, 5.0 + lod);
 vec3 c = a.rgb;
 float depth = smoothstep(0.27, 0.96, p.y);
 float distanceHaze = 0.14 * (1.0 - smoothstep(0.10, 0.60, p.y));
 float haze = (0.035 + 0.11 * depth + 0.07 * exp(-pow(abs(p.y - 0.62) * 5.2, 2.0))) * effects;
 c = mix(c, b.rgb, 0.035 + distanceHaze * 0.32 + haze * 0.29);
 c += effects * (0.18 * a.rgb * a.a + 0.22 * g0.rgb * g0.a + 0.28 * b.rgb * b.a + 0.24 * d.rgb * d.a);
 c += 0.022 * max(vec3(0.0), b.rgb - 0.22);
 c *= 1.047 - 0.11 * dot(p - 0.5, p - 0.5);
 c = 1.07 * c / (0.99 + 0.13 * c);
 c = mix(c, c * vec3(0.96, 1.0, 1.035) + vec3(0.012, 0.018, 0.032), 0.055 * depth);
 float noise = fract(52.982 * fract(sin(dot(block, vec2(12.9898, 78.233))) * 43758.5453));
 c += vec3(noise - 0.5) * 0.007;
 blurred = b.rgb;
 return c;
}

void main(){
 vec2 screenUv = vec2(uv.x, flip > 0.0 ? 1.0 - uv.y : uv.y);
 vec3 c, soft;
 bool turning = dissolve > 0.0;
 if(kinds.x > 0.5 && (!turning || kinds.y > 0.5)) c = panorama(soft);
 else if(kinds.x + (turning ? kinds.y : 0.0) < 0.5){
  c = worldColor(uv);
  soft = intro > 0.001 ? mix(textureLod(worldA, uv, 4.0).rgb, textureLod(worldB, uv, 4.0).rgb, turning ? smoothstep(0.3, 0.7, dissolve) : 0.0) : c;
 } else {
  vec2 cells = worldRes * 0.5, cell = floor(uv * cells);
  vec2 w = worldWipe(cell, (cell + 0.5) / cells);
  vec3 p = panorama(soft);
  vec3 g = worldGrade(kinds.x > 0.5 ? worldPixel(worldB, (cell + 0.5) / cells) : worldPixel(worldA, (cell + 0.5) / cells), uv, cell);
  c = mix(kinds.x > 0.5 ? mix(p, g, w.x) : mix(g, p, w.x), mistCol, w.y * 0.62);
 }
 if(intro > 0.001 && menuState.x < 0.5){
  float vig = smoothstep(0.15, 0.95, length((screenUv - 0.5) * vec2(1.15, 1.35)));
  vec3 blurred = mix(c, soft * 0.85, 0.62);
  vec3 veil = mix(blurred, vec3(0.014, 0.029, 0.077), 0.58 + 0.26 * vig);
  c = mix(c, veil, intro);
  float s = min(viewport.y / 1024.0, viewport.x / 1180.0);
  vec2 ip = floor((screenUv - 0.5) * viewport / s + vec2(512.0, 96.0)) + 0.5;
  if(ip.x >= 0.0 && ip.x < 1024.0 && ip.y >= 0.0 && ip.y < 192.0){
   vec2 it = ip.y < 96.0 ? vec2(2048.0 + ip.x, 4000.0 + ip.y) : vec2(3072.0 + ip.x, 4000.0 + ip.y - 96.0);
   vec4 g = textureLod(letters, it / 4096.0, 0.0);
   c = mix(c, g.rgb, g.a * intro);
  }
 }
 c = menuOverlay(c, screenUv);
 c = sceneToast(c, screenUv);
 c = overlay(c, screenUv);
 color = vec4(c * fade, 1.0);
}
`;
