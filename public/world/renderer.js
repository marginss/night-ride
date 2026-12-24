// Draws generated worlds with WebGL2 into textures that the compositor turns into pixels.
import * as S from './shaders.js';

const V = (n) => [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
const LENS = 0.66;
const SURFACES = { water: 0, mirror: 1, wet: 2, cloud: 3, lava: 4 };

// velocity, box, size, streak length, wobble, blink (1) / upright (2), shape, additive, colours, base count
const WEATHER = {
  rain:       { v: [-2, -34, 0], b: [80, 44, 70], p: [0.022, 1.5, 0, 0], s: 1, add: 1, c: [0x8fa9d8, 0xb9cdf0], n: 3200 },
  drizzle:    { v: [-1, -20, 0], b: [80, 44, 70], p: [0.016, 0.7, 0, 0], s: 1, add: 1, c: [0x7f97c4, 0xa9bede], n: 1500 },
  snow:       { v: [-1.4, -2.4, 0.3], b: [80, 44, 80], p: [0.10, 0, 1.3, 0], s: 0, add: 0, c: [0xdfeaff, 0xffffff], n: 2200 },
  blizzard:   { v: [-17, -6, 1], b: [80, 44, 80], p: [0.085, 0.8, 1, 0], s: 1, add: 0, c: [0xcfe0f8, 0xffffff], n: 3600 },
  petals:     { v: [-2.2, -1.3, 0.2], b: [70, 40, 64], p: [0.15, 0, 1.8, 0], s: 2, add: 0, c: [0xffb3d0, 0xf47fae], n: 520 },
  leaves:     { v: [-2.6, -1.9, 0.2], b: [70, 40, 64], p: [0.19, 0, 2.2, 0], s: 2, add: 0, c: [0xd9772e, 0xb8372b], n: 380 },
  fireflies:  { v: [0.2, 0.05, 0], b: [70, 16, 64], o: [0, -4, 0], p: [0.17, 0, 2.6, 1], s: 0, add: 1, c: [0xffe07a, 0xb7ff7e], n: 260 },
  embers:     { v: [0.8, 2.6, 0], b: [70, 44, 64], p: [0.08, 0, 1.4, 1], s: 0, add: 1, c: [0xff8a2e, 0xff4a1c], n: 620 },
  ash:        { v: [-0.8, -0.9, 0], b: [70, 44, 70], p: [0.09, 0, 1.3, 0], s: 2, add: 0, c: [0x8d8891, 0x5c5763], n: 700 },
  dust:       { v: [-3.4, 0.1, 0], b: [80, 34, 70], p: [0.055, 0, 1.6, 0], s: 0, add: 1, c: [0xd7b48a, 0x9c8063], n: 700 },
  bubbles:    { v: [0.1, 1.7, 0], b: [60, 44, 60], p: [0.14, 0, 0.7, 2], s: 4, add: 1, c: [0x9fe6ff, 0xd6f7ff], n: 420 },
  plankton:   { v: [0.2, 0.12, 0], b: [60, 40, 60], p: [0.06, 0, 1.8, 1], s: 0, add: 1, c: [0x7ff0ff, 0x8f9bff], n: 900 },
  spores:     { v: [0.2, 0.35, 0], b: [64, 36, 60], p: [0.12, 0, 2.2, 1], s: 0, add: 1, c: [0x8effd2, 0xd48bff], n: 520 },
  confetti:   { v: [-0.7, -2.7, 0], b: [70, 44, 60], p: [0.14, 0, 1.6, 0], s: 3, add: 0, c: [0xff4f8b, 0x4fd8ff], n: 640 },
  feathers:   { v: [-0.6, -0.8, 0], b: [60, 40, 56], p: [0.2, 0, 2.6, 0], s: 2, add: 0, c: [0xffffff, 0xd9def0], n: 190 },
  hearts:     { v: [0.1, 1.1, 0], b: [60, 40, 56], p: [0.22, 0, 1.4, 2], s: 5, add: 1, c: [0xff5c8a, 0xff9ab8], n: 90 },
  sparkles:   { v: [0, -0.35, 0], b: [66, 40, 60], p: [0.17, 0, 0.8, 1], s: 6, add: 1, c: [0xfff2c4, 0xc4e4ff], n: 360 },
  notes:      { v: [0.5, 0.9, 0], b: [60, 38, 54], p: [0.3, 0, 1.7, 2], s: 7, add: 1, c: [0xffd68a, 0x9fd0ff], n: 60 },
  stardust:   { v: [-9, 0, 0], b: [90, 50, 80], p: [0.035, 1.4, 0, 0], s: 1, add: 1, c: [0xcfe0ff, 0xffd9f4], n: 600 },
  bills:      { v: [-1.2, -1.7, 0], b: [66, 42, 56], p: [0.24, 0, 2, 0], s: 3, add: 0, c: [0x7fae7c, 0xb7d3a2], n: 170 },
};
export const WEATHER_NAMES = Object.keys(WEATHER);

function perspective(fov, aspect, n, f) {
  const t = 1 / Math.tan(fov / 2);
  return [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0];
}
function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function rotation(ax, a) {
  const l = Math.hypot(ax[0], ax[1], ax[2]) || 1, x = ax[0] / l, y = ax[1] / l, z = ax[2] / l, c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  return [x * x * k + c, y * x * k + z * s, z * x * k - y * s, 0, x * y * k - z * s, y * y * k + c, z * y * k + x * s, 0, x * z * k + y * s, y * z * k - x * s, z * z * k + c, 0, 0, 0, 0, 1];
}
const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];

function animate(steps, t) {
  let m = ident();
  for (const s of steps) {
    const ph = s.phase || 0, sp = s.speed ?? 1;
    if (s.spin) m = mul(m, rotation(s.spin, t * sp + ph));
    else if (s.swing) m = mul(m, rotation(s.swing, (s.amp ?? 0.2) * Math.sin(t * sp + ph)));
    else if (s.bob) { const k = Math.sin(t * sp + ph); m = mul(m, move(s.bob[0] * k, s.bob[1] * k, s.bob[2] * k)); }
    else if (s.orbit) {
      const a = t * sp + ph; m = mul(m, move(s.orbit[0] * Math.cos(a), s.orbit[1] * Math.sin(a * 2), s.orbit[2] * Math.sin(a)));
      if (s.face) m = mul(m, rotation([0, 1, 0], Math.atan2(-s.orbit[2] * Math.cos(a) * Math.sign(sp), -s.orbit[0] * Math.sin(a) * Math.sign(sp))));
    } else if (s.path) {
      const P = s.path, n = s.loop ? P.length : P.length - 1;
      if (!s._len) { s._len = []; s._sum = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); s._len.push(l); s._sum += l; } }
      let d = ((t * sp + (s.offset || 0) * s._sum) % s._sum + s._sum) % s._sum, i = 0;
      while (i < n - 1 && d > s._len[i]) d -= s._len[i++];
      const a = P[i], b = P[(i + 1) % P.length], f = d / (s._len[i] || 1);
      m = mul(m, move(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f));
      if (s.face) m = mul(m, rotation([0, 1, 0], Math.atan2(-(b[2] - a[2]), b[0] - a[0]) + (sp < 0 ? Math.PI : 0)));
    } else if (s.drift) {
      const l = Math.hypot(...s.drift) || 1, span = s.span || 300, d = (((t * l + (s.offset || 0) * span) % span) + span) % span - span / 2;
      m = mul(m, move((s.drift[0] / l) * d, (s.drift[1] / l) * d, (s.drift[2] / l) * d));
    } else if (s.pulse) { const k = 1 + s.pulse * Math.sin(t * sp + ph); m = mul(m, [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]); }
  }
  return m;
}

const fr = (x) => x - Math.floor(x);
const h11 = (p) => { p = fr(p * 0.1031); p *= p + 33.33; p *= p + p; return fr(p); };
function level(m, h, t0, beat, safe) {
  const t = t0 + h * 40;
  switch (m) {
    case 1: return 0.82 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + 0.1 * Math.sin(t * 1.7);
    case 2: return Math.min(1, Math.max(0, (Math.sin(t * 1.6) + 0.1) / 0.3));
    case 3: return 0.35 + 0.95 * beat;
    case 4: { const k = Math.floor(t * 2.1), f = fr(t * 2.1); return h11(k + h * 91) > (safe ? 0.8 : 0.55) ? (safe ? 0.7 : 1.9) * Math.min(1, f / (safe ? 0.4 : 0.04)) * Math.max(0, 1 - f / 0.7) : 0.04; }
    case 5: return 0.15 + Math.pow(0.5 + 0.5 * Math.sin(t0 * 2.6 - h * 6.283), 4);
    case 6: return 0.55 + 0.45 * Math.sin(t * 0.8);
    case 7: return h11(Math.floor(t * 9)) > 0.12 + (h11(Math.floor(t * 0.35)) > 0.8 ? 0.5 : 0) ? 1 : 0.25;
    default: return 1;
  }
}

export class WorldRenderer {
  constructor(gl) {
    this.gl = gl;
    this.float = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.maxSamples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    this.samples = this.maxSamples;
    this.progs = {
      sky: this.program(S.SKY_VERT, S.SKY_FS), mesh: this.program(S.MESH_VERT, S.MESH_FRAG), surface: this.program(S.SURFACE_VERT, S.SURFACE_FRAG),
      glow: this.program(S.GLOW_VERT, S.GLOW_FRAG), ray: this.program(S.RAY_VERT, S.RAY_FRAG), part: this.program(S.PART_VERT, S.PART_FRAG),
      sprite: this.program(S.SPRITE_VERT, S.SPRITE_FRAG), pixel: this.program(S.SKY_VERT, S.PIXEL_FRAG),
    };
    this.empty = gl.createVertexArray();
    this.w = this.h = 0;
    this.targets = [];
    this.safe = false;
    this.art = {};
  }

  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    const parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`World shader: ${parts.map((s) => gl.getShaderInfoLog(s)).join('\n')} ${gl.getProgramInfoLog(p)}`);
    parts.forEach((s) => gl.deleteShader(s));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }

  // Allocates two resolved world textures, one multisampled buffer and a half-size reflection.
  resize(w, h, samples = 4) {
    samples = Math.min(samples, this.maxSamples);
    if (w === this.w && h === this.h && samples === this.samples) return;
    const gl = this.gl; this.w = w; this.h = h; this.samples = samples; this.release();
    const fmt = this.float ? gl.RGBA16F : gl.RGBA8, type = this.float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const tex = (tw, th) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, fmt, tw, th, 0, gl.RGBA, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f, w: tw, h: th };
    };
    this.targets = [tex(w >> 1, h >> 1), tex(w >> 1, h >> 1)];
    this.full = tex(w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    this.depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.depth); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
    const rw = w >> 1, rh = h >> 1;
    this.refl = tex(rw, rh); this.refl.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.refl.d);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, rw, rh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.refl.d);
    this.ms = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.ms.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.ms.c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.ms.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.ms.d);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      if (this.samples > 0) { this.maxSamples = 0; this.w = 0; return this.resize(w, h, 0); }
      if (this.float) { this.float = false; this.w = 0; return this.resize(w, h); }
      throw new Error('World framebuffer incomplete');
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  release() {
    const gl = this.gl;
    if (this.depth) gl.deleteTexture(this.depth); this.depth = null;
    for (const t of [...this.targets, this.full, this.refl]) if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); if (t.d) gl.deleteRenderbuffer(t.d); }
    if (this.ms) { gl.deleteFramebuffer(this.ms.f); gl.deleteRenderbuffer(this.ms.c); gl.deleteRenderbuffer(this.ms.d); }
    this.targets = []; this.refl = this.ms = this.full = null;
  }

  upload(recipe, data) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data.vertices, gl.STATIC_DRAW);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
    [[3, gl.FLOAT, false, 0], [2, gl.FLOAT, false, 12], [4, gl.BYTE, true, 20], [4, gl.UNSIGNED_BYTE, true, 24], [4, gl.UNSIGNED_BYTE, true, 28]].forEach(([n, t, norm, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, norm, 32, o); });
    gl.bindVertexArray(null);
    const inst = (stride, attrs, count) => {
      const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, Math.max(4, count * stride * 4), gl.DYNAMIC_DRAW);
      let o = 0; attrs.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o); gl.vertexAttribDivisor(i, 1); o += n * 4; });
      gl.bindVertexArray(null); return { v, b, a: new Float32Array(count * stride) };
    };
    return {
      recipe, view: data.view, vao, vb, ib, actors: data.actors, lights: data.lights, glowList: data.glows, rayList: data.rays,
      glows: inst(8, [4, 4], data.glows.length), rays: inst(13, [3, 4, 4, 2], data.rays.length), models: data.actors.map(ident), born: 0, vertexCount: data.vertexCount,
    };
  }
  dispose(w) { const gl = this.gl; if (!w || w.dead) return; w.dead = true; gl.deleteVertexArray(w.vao); gl.deleteBuffer(w.vb); gl.deleteBuffer(w.ib); for (const i of [w.glows, w.rays]) { gl.deleteVertexArray(i.v); gl.deleteBuffer(i.b); } }

  // o: { progress 0..1, time, beat 0..1, fx 0..1, lookX, lookY }
  render(world, slot, o) {
    const gl = this.gl, { recipe, view } = world, pal = recipe.palette, sky = recipe.sky, t = o.time;
    const c = this.colors(world);
    const ex = 6 + (view.length - 12) * o.progress;
    const eye = [ex, view.eye[1] + 0.22 * view.sway * Math.sin(t * 0.31) + 0.9 * Math.sin(ex * 0.021 + recipe.seed % 7), view.eye[2] + 1.4 * Math.sin(ex * 0.027 + recipe.seed % 5)];
    const yaw = 0.16 * Math.sin(ex * 0.018 + (recipe.seed % 11)) + (o.lookX || 0) * 0.2, pitch = view.pitch + (view.tilts || []).reduce((a, v) => Math.max(a, v.tilt * Math.exp(-(((ex - v.x) / 46) ** 2))), 0) + 0.012 * Math.sin(ex * 0.03 + 1) + (o.lookY || 0) * 0.09, roll = 0.004 * view.sway * Math.sin(t * 0.27);
    const cp = Math.cos(pitch), f = [Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
    let r = [Math.cos(yaw), 0, Math.sin(yaw)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const cr = Math.cos(roll), sr = Math.sin(roll); [r, u] = [r.map((v, i) => v * cr + u[i] * sr), u.map((v, i) => v * cr - r[i] * sr)];
    // The land uses a long lens from further back, the sky keeps the wide one: flat like a painting, but with depth.
    const aspect = this.w / this.h, wide = (view.fov * Math.PI) / 180, sy = Math.tan(wide / 2), stan = [sy * aspect, sy], sf = f.slice(), su = u.slice();
    const fov = 2 * Math.atan(sy * LENS), ty = sy * LENS, tan = [ty * aspect, ty];
    eye[2] += view.back || 0;
    { const p2 = Math.atan(Math.tan(pitch) * LENS), y2 = yaw * LENS, c2 = Math.cos(p2); f[0] = Math.sin(y2) * c2; f[1] = Math.sin(p2); f[2] = -Math.cos(y2) * c2;
      const r0 = [Math.cos(y2), 0, Math.sin(y2)], u0 = [r0[1] * f[2] - r0[2] * f[1], r0[2] * f[0] - r0[0] * f[2], r0[0] * f[1] - r0[1] * f[0]]; r = r0.map((v, i) => v * cr + u0[i] * sr); u = u0.map((v, i) => v * cr - r0[i] * sr); }
    const P = perspective(fov, aspect, 0.5, 1400), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const W = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -d(r, eye), -d(u, eye), d(f, eye), 1];
    const VP = mul(P, W), L = view.level, RP = mul(VP, [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * L, 0, 1]);
    const fx = { beat: o.beat || 0, time: t };
    this.pose(world, t, fx, eye);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(true);
    const kind = SURFACES[view.surface];
    const pass = (vp, mirror, w, h) => {
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const S1 = this.use('sky', world, c, o, fx), pix = (2 * ty) / (h * (mirror ? 0.8 : 0.5));
      gl.uniform1f(S1.uPix, pix / LENS); gl.uniform3fv(S1.uRight, r); gl.uniform3fv(S1.uUp, su); gl.uniform3fv(S1.uFwd, sf); gl.uniform2fv(S1.uTan, stan); gl.uniform1f(S1.uMirror, mirror ? 1 : 0);
      gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
      this.layers(world, vp, mirror, eye, c, t);
      const M = this.use('mesh', world, c, o, fx);
      gl.uniformMatrix4fv(M.uVP, false, vp); gl.uniform1f(M.uPix, pix); gl.uniform1f(M.uBack, view.back || 0); gl.uniform3fv(M.uEye, mirror ? [eye[0], 2 * L - eye[1], eye[2]] : eye); gl.uniform1f(M.uClip, mirror ? L - 0.05 : -999);
      gl.uniform1f(M.uWind, recipe.wind ?? 0.6); gl.uniform1f(M.uSnow, recipe.snow || 0); gl.uniform1f(M.uMoonPow, view.skyMode === 1 ? 0.35 : 0.62); gl.uniform1f(M.uCaustic, view.skyMode === 1 ? 1 : 0);
      gl.uniform3fv(M.uWindow, V(pal.window)); gl.uniform1i(M.uLn, world.lit.n); if (world.lit.n) { gl.uniform4fv(M.uLp, world.lit.p); gl.uniform4fv(M.uLc, world.lit.c); }
      gl.bindVertexArray(world.vao);
      world.actors.forEach((a, i) => { if (!a.count) return; gl.uniformMatrix4fv(M.uModel, false, world.models[i]); gl.drawElements(gl.TRIANGLES, a.count, gl.UNSIGNED_INT, a.start * 4); });
      if (!mirror && kind !== undefined) {
        const F = this.use('surface', world, c, o, fx); gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, this.refl.t); gl.uniform1i(F.uRefl, 14);
        gl.uniformMatrix4fv(F.uVP, false, vp); gl.uniform3fv(F.uEye, eye); gl.uniform1f(F.uLevel, L); gl.uniform1f(F.uKind, kind); gl.uniform2f(F.uRes, w, h); gl.uniform1f(F.uPix, pix); gl.uniform1f(F.uBack, view.back || 0);
        gl.uniform1f(F.uRain, (recipe.weather || []).some((x) => x.type === 'rain' || x.type === 'drizzle') ? 1 : 0);
        if (kind === 2) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
        gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (!mirror) this.front(world, vp, eye, c, pitch, ty);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      const as = [1 / tan[0], 1 / tan[1]];
      if (world.rayList.length) { const R = this.use('ray', world, c, o, fx); gl.uniformMatrix4fv(R.uVP, false, vp); gl.uniform3fv(R.uEye, eye); gl.bindVertexArray(world.rays.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, world.rayList.length); }
      if (world.glowList.length) { const G = this.use('glow', world, c, o, fx); gl.uniformMatrix4fv(G.uVP, false, vp); gl.uniform2fv(G.uAspect, as); gl.bindVertexArray(world.glows.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, world.glowList.length); }
      if (!mirror) for (const [i, wt] of (recipe.weather || []).entries()) this.weather(wt, i, world, vp, eye, as, c, o, fx);
      gl.depthMask(true); gl.disable(gl.BLEND);
    };
    if (kind !== undefined && kind !== 3 && kind !== 4) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.refl.f); pass(RP, true, this.refl.w, this.refl.h);
      gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, this.refl.t); gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.f); pass(VP, false, this.w, this.h);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.full.f);
    gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    const out = this.targets[slot], X = this.progs.pixel;
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.f); gl.viewport(0, 0, out.w, out.h); gl.disable(gl.DEPTH_TEST); gl.useProgram(X.p);
    gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, this.depth); gl.uniform1i(X.u.uDepth, 13);
    gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, this.full.t); gl.uniform1i(X.u.uColor, 15);
    gl.uniform3fv(X.u.uRim, c.moon.map((v, i) => 0.5 * v + 0.5 * c.low[i])); gl.uniform1f(X.u.uBack, view.back || 0);
    gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, out.t); gl.generateMipmap(gl.TEXTURE_2D);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    return this.targets[slot].t;
  }

  // Painted textures shared with the original panoramas, fetched once.
  paint(name, url, nearest) {
    if (name in this.art) return this.art[name];
    this.art[name] = null;
    const gl = this.gl;
    fetch(url).then((q) => { if (!q.ok) throw new Error(q.status); return q.blob(); }).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((bmp) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bmp); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nearest ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.art[name] = { t, w: bmp.width, h: bmp.height }; bmp.close();
      const cards = Object.keys(this.art).filter((k) => k.startsWith('s')); // keep the last few skylines only
      if (cards.length > 6) { const old = this.art[cards[0]]; if (old) gl.deleteTexture(old.t); delete this.art[cards[0]]; }
    }).catch(() => {});
    return null;
  }

  sprite(art, vp, mode, rect, uv, z, tint, air, fade, clip, t) {
    const gl = this.gl, { p, u } = this.progs.sprite; gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, art.t); gl.uniform1i(u.uTex, 13);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform4fv(u.uRect, rect); gl.uniform4fv(u.uUv, uv); gl.uniform1f(u.uZ, z); gl.uniform1f(u.uMode, mode);
    gl.uniform3fv(u.uTint, tint); gl.uniform3fv(u.uAir, air); gl.uniform1f(u.uFade, fade); gl.uniform1f(u.uClip, clip); gl.uniform1f(u.uTime, t);
    gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // Mountains and a far skyline behind the scene.
  layers(world, vp, mirror, eye, c, t) {
    const { view, recipe } = world, L = view.level, clip = mirror ? L - 0.05 : -999, s = recipe.seed;
    if (view.ridges) {
      const art = this.paint('ridge', 'assets/core/ridge.webp');
      if (art) for (let i = 2; i >= 0; i--) {
        const z = -330 - i * 60, h = view.ridges * [46, 82, 128][i] * (0.75 + 0.5 * ((s >> (i * 3)) % 8) / 8), w = h * 8, off = (s % 97) / 97 + i * 0.31;
        this.sprite(art, vp, i, [-900, L - 5, 1160, L - 5 + h], [off, 0.985, off + 2060 / w, 0], z, c.top.map((v, k) => v * 0.55 + c.mid[k] * 0.42), c.fog, [0.12, 0.38, 0.62][i], clip, t);
      }
    }
    if (recipe.skyline >= 0) {
      const art = this.paint(`s${recipe.skyline}`, `assets/scenes/${String(recipe.skyline).padStart(3, '0')}.webp`, true);
      if (art) { const h = 96, w = h * (1400 / 225); this.sprite(art, vp, 5, [130 - w / 2, L - 3.5, 130 + w / 2, L - 3.5 + h], [0, 0.985, 1, 0], -215, c.top, c.fog, 0.4, clip, t); }
    }
  }

  // Dark plants gliding past right in front of the lens.
  front(world, vp, eye, c, pitch, ty) {
    const { view, recipe } = world; if (!view.plants) return;
    const art = this.paint('trees', 'assets/core/trees.webp'); if (!art) return;
    const D = 15, y = view.eye[1] + D * (Math.tan(pitch) * LENS - ty) - 0.8, h = 3.9, w = h * 16, grass = view.plants === 2 ? 0.5 : 0, off = (recipe.seed % 53) / 53;
    this.sprite(art, vp, 3, [-60, y, 320, y + h], [off, grass + 0.497, off + 380 / w, grass + 0.003], eye[2] - D, c.top.map((v, k) => v * 0.4 + c.mid[k] * 0.16), c.fog, 0, -999, 0);
  }

  colors(world) {
    if (world.col) return world.col;
    const p = world.recipe.palette, top = V(p.top), mid = V(p.mid), low = V(p.low);
    const fog = world.view.skyMode === 1 ? low.map((v, i) => v * 0.45 + mid[i] * 0.3) : world.view.skyMode === 2 ? low.map((v) => v * 0.7) : low.map((v, i) => v * 0.6 + mid[i] * 0.24);
    return (world.col = { top, mid, low, fog, accent: V(p.accent), accent2: V(p.accent2), moon: V(p.moon) });
  }

  use(name, world, c, o, fx) {
    const gl = this.gl, { p, u } = this.progs[name], s = world.recipe.sky, v = world.view; gl.useProgram(p);
    const f1 = (k, x) => u[k] && gl.uniform1f(u[k], x), f3 = (k, x) => u[k] && gl.uniform3fv(u[k], x), f4 = (k, a) => u[k] && gl.uniform4f(u[k], a[0], a[1], a[2], a[3]);
    f1('uTime', fx.time); f1('uBeat', fx.beat); f1('uFx', o.fx ?? 1); f1('uSafe', this.safe ? 1 : 0); f1('uSeed', (world.recipe.seed % 1000) * 0.13); f1('uDrift', o.progress * 0.10); f1('uFog', v.fog * (world.recipe.fog ?? 1));
    f3('uTop', c.top); f3('uMid', c.mid); f3('uLow', c.low); f3('uAccent', c.accent); f3('uAccent2', c.accent2); f3('uMoonCol', c.moon); f3('uFogCol', c.fog);
    f4('uSkyA', [s.stars ?? 0.8, s.galaxy ?? 0.4, s.nebula ?? 0, s.aurora ?? 0]); f4('uSkyB', [s.clouds ?? 0.3, s.meteors ?? 0.1, s.lightning ?? 0, v.skyMode]);
    const b = (m) => (m ? [m.x, m.y, m.size, m.phase ?? 1] : [0, 0, 0, 0]);
    f4('uMoon', b(s.moon)); f4('uMoon2', b(s.moon2)); f4('uSun', s.sun ? [s.sun.x, s.sun.y, s.sun.size, s.sun.style ?? 1] : [0, 0, 0, 0]);
    f4('uPlanet', s.planet ? [s.planet.x, s.planet.y, s.planet.size, s.planet.ring ? 1 : 0] : [0, 0, 0, 0]); if (s.planet) { f3('uPlanetA', V(s.planet.a)); f3('uPlanetB', V(s.planet.b)); }
    const m = s.moon || s.sun || s.planet || { x: -0.4, y: 0.5 }, md = [Math.sin(m.x) * 0.8, Math.max(0.35, m.y) + 0.25, 0.42], l = Math.hypot(...md); f3('uMoonDir', md.map((x) => x / l));
    return u;
  }

  pose(world, t, fx, eye) {
    const base = (b) => (b ? [b[0], b[4], b[8], 0, b[1], b[5], b[9], 0, b[2], b[6], b[10], 0, b[3], b[7], b[11], 1] : ident());
    world.actors.forEach((a, i) => { if (!i) return; a.m0 ||= base(a.base); world.models[i] = mul(mul(world.models[a.parent], a.m0), animate(a.anim, t)); });
    const at = (g) => { if (!g.a) return g.p; const m = world.models[g.a], p = g.p; return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; };
    const lv = (g) => level(g.m, g.h, t, fx.beat, this.safe), gl = this.gl;
    // Strongest lights near the camera win the 24 shader slots.
    const cand = [];
    for (const l of world.lights) { const p = at(l), dx = Math.abs(p[0] - eye[0]) - 40, d = Math.max(0, dx) + 0.25 * Math.abs(p[2] - eye[2]); if (d < 120) cand.push([(l.e * l.r) / (12 + d), p, l]); }
    cand.sort((a, b) => b[0] - a[0]);
    world.lit ||= { p: new Float32Array(96), c: new Float32Array(96), n: 0 }; const n = (world.lit.n = Math.min(24, cand.length));
    for (let i = 0; i < n; i++) { const [, p, l] = cand[i], k = (l.e * lv(l)) / 255; world.lit.p.set([p[0], p[1], p[2], l.r], i * 4); world.lit.c.set([l.c[0] * k, l.c[1] * k, l.c[2] * k, 1], i * 4); }
    world.glowList.forEach((g, i) => { const p = at(g), k = (lv(g) * g.e) / 255; world.glows.a.set([p[0], p[1], p[2], g.s, g.c[0] / 255, g.c[1] / 255, g.c[2] / 255, k * 255], i * 8); });
    if (world.glowList.length) { gl.bindBuffer(gl.ARRAY_BUFFER, world.glows.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, world.glows.a); }
    world.rayList.forEach((g, i) => {
      const p = at(g); let q = g.d;
      if (g.a) { const m = world.models[g.a]; q = [m[0] * q[0] + m[4] * q[1] + m[8] * q[2], m[1] * q[0] + m[5] * q[1] + m[9] * q[2], m[2] * q[0] + m[6] * q[1] + m[10] * q[2]]; }
      if (g.amp) { const a = g.amp * Math.sin(t * g.speed + g.phase), c = Math.cos(a), s = Math.sin(a); q = [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; }
      world.rays.a.set([p[0], p[1], p[2], q[0], q[1], q[2], g.l, g.c[0] / 255, g.c[1] / 255, g.c[2] / 255, g.e * lv(g), g.w0, g.w1], i * 13);
    });
    if (world.rayList.length) { gl.bindBuffer(gl.ARRAY_BUFFER, world.rays.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, world.rays.a); }
  }

  weather(w, i, world, vp, eye, as, c, o, fx) {
    const W = WEATHER[w.type]; if (!W) return; const gl = this.gl, u = this.use('part', world, c, o, fx);
    gl.blendFunc(gl.ONE, W.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    const col = w.colors || W.c, dim = W.add ? 0.75 : 0.62;
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, eye); gl.uniform3fv(u.uVel, W.v); gl.uniform3fv(u.uBox, W.b); const off = W.o || [0, 0, 0]; gl.uniform3f(u.uOff, off[0], off[1], off[2] - W.b[2] * 0.5);
    gl.uniform3fv(u.uC0, V(col[0]).map((v) => v * dim)); gl.uniform3fv(u.uC1, V(col[1]).map((v) => v * dim)); gl.uniform4fv(u.uP, W.p); gl.uniform1f(u.uSalt, i + 1); gl.uniform1f(u.uFloor, world.view.surface === 'cloud' || world.view.surface === 'none' ? -60 : world.view.level); gl.uniform2fv(u.uAspect, as);
    gl.uniform1f(u.uShape, W.s); gl.uniform1f(u.uAdd, W.add ? 1 : 0);
    gl.bindVertexArray(this.empty); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(W.n * Math.min(1.6, w.amount ?? 1) * (o.fx ?? 1)));
  }
}
