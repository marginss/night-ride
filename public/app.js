import { VERT_SRC, SKY_FRAG, WATER_FRAG, SHOW_FRAG } from './shaders.js';
import { NightAudio } from './audio.js';

const TW = 8400;
const TRAVEL = 60.0;
const SW = 3840;
const SH = 2160;
const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 4, 8];
const WIDTHS = [1920, 2560, SW];
const HEIGHTS = [1080, 1440, SH];
const STORAGE_KEY = 'night-ride-web-settings-v2';

// 12 biome palettes: [topHex, midHex, lowHex, [aurora, warmth, mist, snow, rain, mountainHeight, clouds, pine, spare, frost, sparks]]
const PALETTES = [
  [[0x060d27, 0x224c75, 0x62aea9], [1, 0.1, 0.38, 0, 0, 1.02, 0.16, 0.9, 0, 0.8, 0]],
  [[0x050e26, 0x214572, 0x7d9eca], [0.28, 0.04, 0.5, 0.9, 0, 1.12, 0.36, 0.95, 0, 1, 0]],
  [[0x080e29, 0x194263, 0x5ca39c], [0.08, 0.14, 0.67, 0, 0, 0.81, 0.39, 1, 0, 0.13, 0]],
  [[0x110e2a, 0x494871, 0xdb9486], [0, 0.49, 0.94, 0, 0, 0.83, 0.68, 0.78, 0, 0.17, 0]],
  [[0x150a22, 0x702039, 0xf0613a], [0, 1, 0.6, 0, 0, 1.08, 0.62, 0, 0, 0, 1]],
  [[0x050e2a, 0x233d79, 0x8d86ac], [0, 0.08, 0.28, 0, 0, 0.53, 0.27, 0.11, 0, 0, 0]],
  [[0x191436, 0x614072, 0xffac69], [0, 0.79, 0.64, 0, 0, 0.78, 0.34, 0.71, 0, 0.15, 0]],
  [[0x060e21, 0x263361, 0x928aad], [0, 0.16, 0.82, 0, 0.93, 0.69, 0.97, 0.45, 0, 0, 0]],
  [[0x0d0722, 0x3e1f68, 0xec548e], [0, 0.12, 0.43, 0, 0.26, 0.45, 0.52, 0, 0, 0, 0]],
  [[0x070621, 0x372569, 0xa66692], [0.2, 0.1, 0.23, 0, 0, 0.9, 0.09, 0.16, 0, 0.19, 0]],
  [[0x160d2b, 0x6a3455, 0xf6824f], [0, 0.9, 0.37, 0, 0, 0.74, 0.15, 0, 0, 0, 0]],
  [[0x041125, 0x145479, 0x70c9b0], [0.17, 0.23, 0.7, 0, 0, 0.87, 0.61, 0.49, 0, 0, 0]],
];

const clampi = (v, max) => (v < 0 ? 0 : v > max ? max : v);

function pad3(n) {
  return String(n).padStart(3, '0');
}

// Bounded LRU scene loader to keep decoded bitmaps small in memory.
class SceneStreamer {
  constructor(maxEntries = 4) {
    this.maxEntries = maxEntries;
    this.cache = new Map();     // id -> { bitmap, edge }
    this.inflight = new Map();  // id -> Promise
  }

  get(id) {
    const hit = this.cache.get(id);
    if (!hit) return null;
    this.cache.delete(id);
    this.cache.set(id, hit);
    return hit;
  }

  load(id) {
    const hit = this.get(id);
    if (hit) return Promise.resolve(hit);
    if (this.inflight.has(id)) return this.inflight.get(id);

    const key = pad3(id);
    const p = Promise.all([
      fetch(`assets/scenes/${key}.webp`).then((r) => {
        if (!r.ok) throw new Error(`Scene ${key}.webp HTTP ${r.status}`);
        return r.blob();
      }).then((blob) => createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })),
      fetch(`assets/scenes/${key}.edge`).then((r) => {
        if (!r.ok) throw new Error(`Scene ${key}.edge HTTP ${r.status}`);
        return r.arrayBuffer();
      }).then((buf) => new Uint8Array(buf)),
    ]).then(([bitmap, edge]) => {
      const entry = { bitmap, edge };
      this.cache.set(id, entry);
      this.inflight.delete(id);
      this._evict();
      return entry;
    }).catch((err) => {
      this.inflight.delete(id);
      throw err;
    });

    this.inflight.set(id, p);
    return p;
  }

  prefetch(id) {
    if (!this.cache.has(id) && !this.inflight.has(id)) {
      this.load(id).catch(() => {});
    }
  }

  _evict() {
    while (this.cache.size > this.maxEntries) {
      const [oldestId, oldest] = this.cache.entries().next().value;
      this.cache.delete(oldestId);
      if (oldest && oldest.bitmap && oldest.bitmap.close) {
        oldest.bitmap.close();
      }
    }
  }
}

async function fetchImageBitmap(url, maxTex) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url} (${res.status})`);
  const blob = await res.blob();
  const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  if (bmp.width > maxTex || bmp.height > maxTex) {
    const scale = Math.min(maxTex / bmp.width, maxTex / bmp.height);
    const resized = await createImageBitmap(bmp, {
      resizeWidth: Math.max(1, Math.round(bmp.width * scale)),
      resizeHeight: Math.max(1, Math.round(bmp.height * scale)),
      resizeQuality: 'high',
    });
    bmp.close();
    return resized;
  }
  return bmp;
}

class NightPassageApp {
  constructor() {
    this.canvas = document.getElementById('canvas');
    this.loader = window.__nightLoader;

    this.gl = null;
    this.manifest = null;
    this.count = 400;
    this.streamer = new SceneStreamer(7);
    this.audio = null;

    // UI & playback state
    this.menu = true;
    this.settings = false;
    this.menuItem = 0;
    this.started = false;
    this.paused = false;
    this.info = false;
    this.typed = 0;
    this.jump = 0;
    this.skip = false;
    this.previous = false;
    this.announcedId = -1;
    this.toastId = -1;
    this.toastAge = 99;
    this.introShown = false;
    this.introAge = 99;
    this._wasFullscreen = false;
    this._exitingFsByKey = false;
    this._fsPauseAt = 0;

    // Persisted user settings (quality: 0=Auto, 1=1080p, 2=1440p, 3=4K)
    this.speed = 3;      // 1x
    this.quality = 0;    // Auto
    this.fx = 2;         // Full
    this.musicLevel = 80;
    this.sfxLevel = 100;
    this.muted = false;
    this.quiet = false;

    // Shuffle bag & travel state
    this.bag = [];
    this.history = [];
    this.cursor = 0;
    this.last = 0;
    this.seed = Math.random() * 100.0;
    this.slotA = { id: -1, slot: 0, uploaded: false };
    this.slotB = { id: -1, slot: 1, uploaded: false };
    this.phase = 0;
    this.dist = 12000;
    this.elapsed = 0;
    this.scroll = this.seed * 304.0;
    this.startWall = performance.now() * 0.001;
    this.prevWall = this.startWall;
    this.allocatedQuality = -1;
    this.fade = 0;
    this.swapping = false;

    // WebGL resources
    this.programs = [];
    this.uniforms = [];
    this.textures = [];
    this.fbos = [];
    this.vao = null;
    this.maxTex = 4096;

    // Reusable typed buffers to avoid per-frame GC allocations
    this._palA = new Float32Array(20);
    this._palB = new Float32Array(20);
    this._palMix = new Float32Array(20);
    this._devices = new Float32Array(16 * 4);
  }

  resolvedQuality(w, h) {
    if (this.quality > 0) return this.quality - 1;
    if (w > 2560 || h > 1440) return 2;
    if (w > 1920 || h > 1080) return 1;
    return 0;
  }

  _setProgress(pct, label) {
    this.loader?.setProgress(pct, label);
  }

  _showError(msg) {
    this.loader?.setError(msg);
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.speed === 'number') this.speed = clampi(d.speed, 8);
      if (typeof d.fx === 'number') this.fx = clampi(d.fx, 2);
      if (typeof d.musicLevel === 'number') this.musicLevel = 5 * clampi(Math.round(d.musicLevel / 5), 20);
      if (typeof d.sfxLevel === 'number') this.sfxLevel = 5 * clampi(Math.round(d.sfxLevel / 5), 20);
    } catch (_) {}
  }

  saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        speed: this.speed,
        quality: this.quality,
        fx: this.fx,
        musicLevel: this.musicLevel,
        sfxLevel: this.sfxLevel,
      }));
    } catch (_) {}
  }

  biome(id) {
    return this.manifest.scenes[id][0];
  }

  fixturesFor(id) {
    return this.manifest.scenes[id][2];
  }

  compatible(a, b) {
    if (Math.floor(a / 10) === Math.floor(b / 10)) return true;
    const x = this.biome(a), y = this.biome(b);
    if (x === 4 || y === 4 || x === 8 || y === 8 || x === 10 || y === 10) return false;
    return (a < 140 && b < 140 && x === y) ||
      (a >= 270 && b >= 270 && x === y && Math.abs(Math.floor(a / 10) - Math.floor(b / 10)) <= 2);
  }

  pick(prev, requested = -1) {
    if (this.bag.length === 0) {
      for (let i = 0; i < this.count; i++) this.bag.push(i);
    }
    let j = Math.floor(Math.random() * this.bag.length);
    if (requested >= 0) {
      const idx = this.bag.indexOf(requested);
      if (idx >= 0) j = idx;
    } else if (prev >= 0) {
      const related = Math.floor(Math.random() * 3) !== 0;
      const prevG = Math.floor(prev / 10);
      const prevB = this.biome(prev);
      for (let n = 0; n < 48; n++) {
        const cand = this.bag[j];
        const candG = Math.floor(cand / 10);
        if (cand !== prev && (related ? (this.biome(cand) === prevB && candG !== prevG) : candG !== prevG)) {
          break;
        }
        j = Math.floor(Math.random() * this.bag.length);
      }
      if (this.bag[j] === prev && this.bag.length > 1) j = (j + 1) % this.bag.length;
    }
    const id = this.bag[j];
    this.bag[j] = this.bag[this.bag.length - 1];
    this.bag.pop();
    return id;
  }

  follow(id) {
    if (this.cursor >= 800) {
      this.history = this.history.slice(400);
      this.last -= 400;
      this.cursor -= 400;
    }
    if (this.cursor === this.last) {
      this.history[++this.last] = this.pick(id, -1);
    }
    return this.history[this.cursor + 1];
  }

  gap(a, b) {
    return TW + (this.compatible(a, b) ? 0 : 60) + Math.floor(Math.random() * 40);
  }

  visitorType(id) {
    const group = Math.floor(id / 10);
    if (id % 5 === 1) return -1;
    if (group === 14 || group === 26) return 4;
    if (group === 17 || group === 22) return 0;
    if (group === 7 || group === 16 || group === 12 || group === 38) return 2;
    if (group === 21 || group === 25 || group === 13) return 5;
    if (group === 4 || group === 32 || group === 31) return 7;
    if (group === 5 || group === 28 || group === 0 || group === 6) return 1;
    return (id % 2) ? 6 : 3;
  }

  hasPlanet(id) {
    const g = Math.floor(id / 10);
    return (g === 4 || g === 3 || g === 26 || g === 31 || g === 32 || g === 36 || g === 9 || g === 6) && this.biome(id) === 9;
  }

  fillPalette(out, id) {
    const [tints, v] = PALETTES[this.biome(id)];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const tint = ((tints[i] >> (16 - j * 8)) & 255) / 255.0;
        out[4 * i + j] = tint * (1 + 0.11 * Math.sin(id * 39.54 + 2.6 * j));
      }
      out[4 * i + 3] = v[i];
    }
    for (let k = 0; k < 8; k++) out[12 + k] = v[3 + k];
    out[14] *= 1 + 0.14 * Math.sin(id * 43.23);
  }

  compileShader(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error(`Shader compile error: ${log}`);
    }
    return s;
  }

  createProgram(fragSrc, uniformNames) {
    const gl = this.gl;
    const p = gl.createProgram();
    const vs = this.compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fragSrc);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(`Program link error: ${gl.getProgramInfoLog(p)}`);
    }
    const locs = {};
    for (const name of uniformNames) locs[name] = gl.getUniformLocation(p, name);
    return { program: p, locs };
  }

  bindTex(i) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[i]);
  }

  setupTexture(i, w, h, src, kind = 'rgba') {
    const gl = this.gl;
    this.bindTex(i);
    const isMipTarget = (i === 7 || i === 8);
    const isBackdrop = (i < 3);
    const isPixelUI = (i === 11 || i === 12);

    if (kind === 'edge') {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, w, h, 0, gl.RG, gl.UNSIGNED_BYTE, src);
      return;
    }

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, (isMipTarget || isBackdrop) ? gl.LINEAR_MIPMAP_LINEAR : (isPixelUI ? gl.NEAREST : gl.LINEAR));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, isPixelUI ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, isBackdrop ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, i === 0 ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (isMipTarget) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 7);

    if (src === null) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }
    if (isBackdrop || isMipTarget) gl.generateMipmap(gl.TEXTURE_2D);
  }

  allocateRenderTargets(q) {
    const gl = this.gl;
    // Respect GPU max renderbuffer/texture size
    let w = WIDTHS[q], h = HEIGHTS[q];
    while (w > this.maxTex && q > 0) { q--; w = WIDTHS[q]; h = HEIGHTS[q]; }
    this.allocatedQuality = q;
    for (let i = 0; i < 2; i++) {
      this.setupTexture(7 + i, w, h, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbos[i]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.textures[7 + i], 0);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      if (status !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error(`Framebuffer incomplete (0x${status.toString(16)})`);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  uploadSceneToSlot(slotObj, id, data) {
    const gl = this.gl;
    slotObj.id = id;
    slotObj.uploaded = true;
    this.bindTex(5 + slotObj.slot);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1400, 1, gl.RG, gl.UNSIGNED_BYTE, data.edge);
    this.bindTex(3 + slotObj.slot);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, data.bitmap);
  }

  async init() {
    this.loadSettings();

    // Parse optional deep-link parameters (?scene=141&ride=1&settings=1&info=1&seed=4)
    const params = new URLSearchParams(window.location.search);
    const reqScene = params.has('scene') ? clampi((parseInt(params.get('scene'), 10) || 1) - 1, 399) : -1;
    if (params.has('seed')) this.seed = (parseFloat(params.get('seed')) || 0) % 100;
    if (params.get('ride') === '1') { this.menu = false; this.started = true; }
    if (params.get('settings') === '1') { this.menu = true; this.settings = true; }
    if (params.get('info') === '1') { this.info = true; }

    const gl = this.canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      this._showError('WebGL 2 is required to render Night Ride. Please enable hardware acceleration or use a modern browser.');
      return;
    }
    this.gl = gl;
    this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    try {
      this._setProgress(15, 'LOADING');
      const mRes = await fetch('assets/manifest.json');
      if (!mRes.ok) throw new Error(`Manifest HTTP ${mRes.status}`);
      this.manifest = await mRes.json();
      this.count = this.manifest.count;
      this.audio = new NightAudio(this.manifest.music);
      this.audio.musicLevel = this.musicLevel;
      this.audio.sfxLevel = this.sfxLevel;

      const id0 = this.pick(-1, reqScene);
      this.history = [id0];
      this.cursor = 0;
      this.last = 0;
      const id1 = this.follow(id0);

      this._setProgress(30, 'LOADING');
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);

      this.programs = [
        this.createProgram(SKY_FRAG, [
          'clouds', 'ridges', 'trees', 'leftArt', 'rightArt', 'flights',
          'encounter', 'planet', 'controls', 'devices', 'parallax', 'effects',
          'texelSpan', 'viewTop', 'scroll', 'seed', 'time', 'centers',
          'top', 'middle', 'low', 'air', 'extra',
        ]),
        this.createProgram(WATER_FRAG, [
          'clouds', 'trees', 'skyTex', 'edgeL', 'edgeR', 'local', 'flakes',
          'effects', 'scroll', 'seed', 'time', 'centers',
          'top', 'middle', 'low', 'air', 'extra',
        ]),
        this.createProgram(SHOW_FRAG, [
          'image', 'skyTex', 'letters', 'menuTex', 'crop', 'flip', 'fade',
          'menuState', 'menuValues', 'viewport', 'menuSize', 'started',
          'uiTime', 'effects', 'panel', 'toast', 'uiScale', 'intro',
        ]),
      ];

      this.textures = Array.from({ length: 13 }, () => gl.createTexture());
      this.fbos = [gl.createFramebuffer(), gl.createFramebuffer()];

      this._setProgress(48, 'LOADING');
      const [cloud, ridge, trees, flights, letters, menuTex, sceneA, sceneB] = await Promise.all([
        fetchImageBitmap('assets/core/cloud.webp', this.maxTex),
        fetchImageBitmap('assets/core/ridge.webp', this.maxTex),
        fetchImageBitmap('assets/core/trees.webp', this.maxTex),
        fetchImageBitmap('assets/core/flights.webp', this.maxTex),
        fetchImageBitmap('assets/core/letters.webp?v=2', this.maxTex),
        fetchImageBitmap('assets/core/menu.webp?v=2', this.maxTex),
        this.streamer.load(id0),
        this.streamer.load(id1),
      ]);

      this._setProgress(88, 'LOADING');
      this.setupTexture(0, cloud.width, cloud.height, cloud); cloud.close();
      this.setupTexture(1, ridge.width, ridge.height, ridge); ridge.close();
      this.setupTexture(2, trees.width, trees.height, trees); trees.close();
      this.setupTexture(10, flights.width, flights.height, flights); flights.close();
      this.setupTexture(11, letters.width, letters.height, letters); letters.close();
      this.setupTexture(12, menuTex.width, menuTex.height, menuTex); menuTex.close();

      // Allocate the two live scene slots (1400x225 RGBA + 1400x1 RG8 edge profile)
      for (let s = 0; s < 2; s++) {
        this.setupTexture(3 + s, 1400, 225, null, 'rgba');
        this.setupTexture(5 + s, 1400, 1, null, 'edge');
      }
      this.uploadSceneToSlot(this.slotA, id0, sceneA);
      this.uploadSceneToSlot(this.slotB, id1, sceneB);

      this.dist = this.gap(id0, id1);
      this._ensureUpcoming(3);
      this.resize();
      this.allocateRenderTargets(this.resolvedQuality(this.canvas.width, this.canvas.height));
      this.bindInputs();

      this._setProgress(100, 'LOADING');
      this.loader?.done();

      this.prevWall = performance.now() * 0.001;
      requestAnimationFrame((t) => this.frame(t));
    } catch (err) {
      console.error(err);
      this._showError(err.message || String(err));
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.round(window.innerWidth * dpr));
    const h = Math.max(1, Math.round(window.innerHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  toggleFullscreen(byKey = false) {
    if (!this.isFullscreen()) {
      this._exitingFsByKey = false;
      const req = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
      req?.call(document.documentElement)?.catch?.(() => {});
    } else {
      this._exitingFsByKey = !!byKey;
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      const res = exit?.call(document);
      if (res?.catch) res.catch(() => { this._exitingFsByKey = false; });
    }
  }

  updateCursor() {
    this.canvas.style.cursor = (this.isFullscreen() && !this.menu) ? 'none' : 'default';
  }

  startRide() {
    if (!this.introShown) {
      this.introShown = true;
      this.introAge = 0;
      if (!this.isFullscreen()) {
        this.toggleFullscreen();
      }
    }
    this.menu = false;
    this.settings = false;
    this.menuItem = 0;
    this.started = true;
    this.paused = false;
    this.audio?.unlock();
    this.audio?.updateMix();
    this.updateCursor();
  }

  changeSetting(row, delta, cycle) {
    const limits = [8, 2, 20, 20];
    const values = [
      this.speed,
      this.fx,
      this.muted ? 0 : Math.round(this.musicLevel / 5),
      this.quiet ? 0 : Math.round(this.sfxLevel / 5),
    ];
    if (row < 0 || row >= 4) return;
    let v = values[row] + delta;
    if (cycle && v > limits[row]) v = 0;
    v = clampi(v, limits[row]);
    if (row === 0) this.speed = v;
    else if (row === 1) this.fx = v;
    else if (row === 2) { this.muted = false; this.musicLevel = v * 5; }
    else if (row === 3) { this.quiet = false; this.sfxLevel = v * 5; }
    if (this.audio) {
      this.audio.muted = this.muted;
      this.audio.quiet = this.quiet;
      this.audio.musicLevel = this.musicLevel;
      this.audio.sfxLevel = this.sfxLevel;
      this.audio.updateMix();
    }
    this.saveSettings();
  }

  activate(dir) {
    if (!this.settings) {
      if (dir) return;
      if (this.menuItem === 0) this.startRide();
      else if (this.menuItem === 1) { this.settings = true; this.menuItem = 0; }
    } else if (this.menuItem === 4) {
      if (!dir) { this.settings = false; this.menuItem = 1; }
    } else {
      this.changeSetting(this.menuItem, dir || 1, !dir);
    }
  }

  hitTest(clientX, clientY) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (!width || !height) return { row: -1, dir: 0 };
    const scale = Math.min(height / 1024, width / 900);
    const x = (clientX - width * 0.082) / scale;
    const y = (clientY - height * 0.5) / scale + 512;
    const pitch = this.settings ? 78 : 80;
    const first = this.settings ? 294 : 546;
    const row = Math.floor((y - first) / pitch + 0.5);
    const maxW = this.settings ? 760 : 590;
    const maxRows = this.settings ? 5 : 2;
    const minX = -36;
    if (x < minX || x > maxW || Math.abs(y - first - row * pitch) > 34 || row < 0 || row >= maxRows) {
      return { row: -1, dir: 0 };
    }
    const dir = (this.settings && row < 4 && x > 520) ? (x < 638 ? -1 : 1) : 0;
    return { row, dir };
  }

  isSpotifyHit(clientX, clientY) {
    if (!this.menu || !this.settings) return false;
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (!width || !height) return false;
    const scale = Math.min(height / 1024, width / 900);
    const x = (clientX - width * 0.082) / scale;
    const y = (clientY - height * 0.5) / scale + 512;
    return x >= 366 && x <= 488 && y >= 426 && y <= 474;
  }

  bindInputs() {
    window.addEventListener('resize', () => this.resize());
    // Detect moving the browser window between monitors with different DPI scaling
    const watchDpr = () => {
      if (!window.matchMedia) return;
      const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      mq.addEventListener('change', () => {
        this.resize();
        watchDpr();
      }, { once: true });
    };
    watchDpr();
    this._wasFullscreen = this.isFullscreen();
    const onFullscreenChange = () => {
      const nowFs = this.isFullscreen();
      if (nowFs === this._wasFullscreen) return;
      const exitedByKey = this._exitingFsByKey;
      this._exitingFsByKey = false;
      if (this._wasFullscreen && !nowFs && !this.menu && this.started && !exitedByKey) {
        this.menu = true;
        this.menuItem = 0;
        this._fsPauseAt = performance.now();
      }
      this._wasFullscreen = nowFs;
      this.resize();
      this.updateCursor();
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.menu) return;
      const onSpotify = this.isSpotifyHit(e.clientX, e.clientY);
      this.canvas.style.cursor = onSpotify ? 'pointer' : 'default';
      const { row } = this.hitTest(e.clientX, e.clientY);
      if (row >= 0) this.menuItem = row;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.audio?.unlock();
      if (!this.menu) {
        if (this.introAge < 4.7) this.introAge = 4.7;
        return;
      }
      if (e.button !== 0) return;
      if (this.isSpotifyHit(e.clientX, e.clientY)) {
        this.muted = false;
        this.musicLevel = 0;
        if (this.audio) {
          this.audio.muted = false;
          this.audio.musicLevel = 0;
          this.audio.updateMix();
        }
        this.saveSettings();
        window.open('https://open.spotify.com/artist/4uFZsG1vXrPcvnZ4iSQyrx', '_blank', 'noopener,noreferrer');
        return;
      }
      const { row, dir } = this.hitTest(e.clientX, e.clientY);
      if (row < 0) return;
      this.menuItem = row;
      this.activate(dir);
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const key = e.key;
      const repeat = e.repeat;

      // Unlock WebAudio on the very first key interaction
      this.audio?.unlock();

      if (!repeat && (code === 'KeyF' || code === 'F11')) {
        e.preventDefault();
        this.toggleFullscreen(true);
        return;
      }

      if (this.menu) {
        const limit = this.settings ? 5 : 2;
        if (code === 'ArrowUp' || code === 'ArrowDown') {
          e.preventDefault();
          this.menuItem = (this.menuItem + (code === 'ArrowUp' ? -1 : 1) + limit) % limit;
        } else if ((code === 'ArrowLeft' || code === 'ArrowRight') && (!repeat || this.menuItem < 4)) {
          e.preventDefault();
          this.activate(code === 'ArrowLeft' ? -1 : 1);
        } else if (!repeat && (code === 'Enter' || code === 'NumpadEnter' || code === 'Space')) {
          e.preventDefault();
          this.activate(0);
        } else if (!repeat && code === 'Escape') {
          e.preventDefault();
          if (this.settings) { this.settings = false; this.menuItem = 1; }
          else if (this.started && performance.now() - this._fsPauseAt > 250) this.startRide();
        }
        return;
      }

      // In-ride controls
      if (code === 'ArrowUp' || code === 'ArrowDown') {
        e.preventDefault();
        this.changeSetting(2, code === 'ArrowUp' ? 1 : -1, false);
        return;
      }
      if (repeat) return;

      if (key >= '0' && key <= '9' && (key !== '0' || this.typed > 0)) {
        const digit = key.charCodeAt(0) - 48;
        this.typed = (this.typed * 10 + digit) > this.count ? digit : (this.typed * 10 + digit);
        return;
      }
      if (code === 'Backspace') {
        this.typed = Math.floor(this.typed / 10);
        return;
      }
      if (code === 'Enter' || code === 'NumpadEnter') {
        if (this.typed) this.jump = this.typed;
        this.typed = 0;
        return;
      }
      if (code === 'Escape' && this.typed) {
        this.typed = 0;
        return;
      }

      if (code === 'Escape') {
        this.menu = true;
        this.menuItem = 0;
        this.updateCursor();
      } else if (code === 'KeyI' || code === 'F1') {
        e.preventDefault();
        if (this.typed) this.typed = 0;
        else this.info = !this.info;
      } else if (code === 'KeyM') {
        this.muted = !this.muted;
        if (this.audio) { this.audio.muted = this.muted; this.audio.updateMix(); }
      } else if (code === 'KeyA') {
        this.quiet = !this.quiet;
        if (this.audio) { this.audio.quiet = this.quiet; this.audio.updateMix(); }
      } else if (code === 'Space') {
        e.preventDefault();
        this.paused = !this.paused;
        if (this.introAge < 4.7) this.introAge = 4.7;
      } else if (code === 'ArrowRight' || code === 'KeyN') {
        this.skip = true;
        if (this.introAge < 4.7) this.introAge = 4.7;
      } else if (code === 'ArrowLeft') {
        this.previous = true;
        if (this.introAge < 4.7) this.introAge = 4.7;
      } else if (code === 'Equal' || code === 'NumpadAdd' || key === '+') {
        this.changeSetting(0, 1, false);
      } else if (code === 'Minus' || code === 'NumpadSubtract' || key === '-') {
        this.changeSetting(0, -1, false);
      } else if (key === '0' && this.typed === 0) {
        this.speed = 3;
        this.saveSettings();
      }
    });

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
  }

  _ensureUpcoming(count = 3) {
    if (this.cursor >= 800) {
      this.history = this.history.slice(400);
      this.last -= 400;
      this.cursor -= 400;
    }
    while (this.last < this.cursor + count) {
      this.history[++this.last] = this.pick(this.history[this.last], -1);
    }
    for (let k = 2; k <= count; k++) {
      this.streamer.prefetch(this.history[this.cursor + k]);
    }
    if (this.cursor > 0) {
      this.streamer.prefetch(this.history[this.cursor - 1]);
    }
  }

  async _performJump(targetNum) {
    if (this.swapping) return;
    this.swapping = true;
    try {
      this.cursor = 0;
      this.last = 0;
      this.bag = [];
      const id0 = this.pick(-1, targetNum - 1);
      this.history = [id0];
      const id1 = this.follow(id0);
      const [d0, d1] = await Promise.all([this.streamer.load(id0), this.streamer.load(id1)]);
      this.uploadSceneToSlot(this.slotA, id0, d0);
      this.uploadSceneToSlot(this.slotB, id1, d1);
      this.dist = this.gap(id0, id1);
      this.phase = 0;
      this.skip = false;
      this.previous = false;
      this.announcedId = this.toastId = id0;
      this.toastAge = 0;
      this._ensureUpcoming(3);
    } finally {
      this.swapping = false;
    }
  }

  _commitAdvance(nextId, data, rest, isSkip) {
    if (isSkip) {
      this.scroll += (1 - this.phase) * this.dist;
    }
    this.cursor++;
    const oldA = this.slotA;
    this.slotA = this.slotB;
    this.slotB = oldA;
    this.uploadSceneToSlot(this.slotB, nextId, data);
    this.dist = this.gap(this.slotA.id, this.slotB.id);
    this.phase = isSkip ? 0 : Math.min(0.25, rest / this.dist);
    if (this.announcedId !== this.slotA.id) {
      this.announcedId = this.toastId = this.slotA.id;
      this.toastAge = 0;
    }
    this._ensureUpcoming(3);
  }

  async _advanceScene(rest, isSkip = false) {
    if (this.swapping) return;
    this._ensureUpcoming(3);
    const nextId = this.history[this.cursor + 2];
    const cached = this.streamer.get(nextId);
    if (cached) {
      this._commitAdvance(nextId, cached, rest, isSkip);
      return;
    }
    this.swapping = true;
    try {
      const data = await this.streamer.load(nextId);
      this._commitAdvance(nextId, data, rest, isSkip);
    } finally {
      this.swapping = false;
    }
  }

  _commitPrevious(prevId, data) {
    this.cursor--;
    const oldB = this.slotB;
    this.slotB = this.slotA;
    this.slotA = oldB;
    this.uploadSceneToSlot(this.slotA, prevId, data);
    this.dist = this.gap(this.slotA.id, this.slotB.id);
    this.scroll -= this.dist;
    this.phase = 0;
    this.announcedId = this.toastId = this.slotA.id;
    this.toastAge = 0;
    this._ensureUpcoming(3);
  }

  async _previousScene() {
    if (this.swapping || this.cursor <= 0) return;
    const prevId = this.history[this.cursor - 1];
    const cached = this.streamer.get(prevId);
    if (cached) {
      this._commitPrevious(prevId, cached);
      return;
    }
    this.swapping = true;
    try {
      const data = await this.streamer.load(prevId);
      this._commitPrevious(prevId, data);
    } finally {
      this.swapping = false;
    }
  }

  drawScene(w, h) {
    const gl = this.gl;
    const a = this.slotA;
    const b = this.slotB;

    const desiredQ = this.resolvedQuality(w, h);
    if (this.allocatedQuality !== desiredQ) {
      this.allocateRenderTargets(desiredQ);
    }
    const rw = WIDTHS[this.allocatedQuality];
    const rh = HEIGHTS[this.allocatedQuality];

    let m = Math.min(1, Math.max(0, (this.phase - 0.32) / 0.36));
    m = m * m * (3 - 2 * m);
    this.fillPalette(this._palA, a.id);
    this.fillPalette(this._palB, b.id);
    for (let j = 0; j < 20; j++) {
      this._palMix[j] = this._palA[j] + m * (this._palB[j] - this._palA[j]);
    }
    this.audio?.setWeather(this.biome(m > 0.5 ? b.id : a.id));

    const palNames = ['top', 'middle', 'low', 'air', 'extra'];
    const cxA = 1920 - this.phase * this.dist;
    const cxB = 1920 + (1 - this.phase) * this.dist;

    // Pass 0: Sky + terrain + scene art + fixtures -> targets[0] (texture 7)
    // Pass 1: Water reflections + foreground reeds + weather -> targets[1] (texture 8)
    gl.viewport(0, 0, rw, rh);
    for (let pass = 0; pass < 2; pass++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbos[pass]);
      const { program, locs } = this.programs[pass];
      gl.useProgram(program);

      if (pass === 0) {
        gl.uniform1i(locs.clouds, 0);
        gl.uniform1i(locs.ridges, 1);
        gl.uniform1i(locs.trees, 2);
        gl.uniform1i(locs.leftArt, 3 + a.slot);
        gl.uniform1i(locs.rightArt, 3 + b.slot);
        gl.uniform1i(locs.flights, 10);
        gl.uniform2f(locs.encounter, this.visitorType(a.id), this.visitorType(b.id));
        gl.uniform1f(locs.planet, (this.hasPlanet(a.id) ? 1 - m : 0) + (this.hasPlanet(b.id) ? m : 0));
        gl.uniform4f(
          locs.parallax,
          ((this.scroll * 0.19) % 8192 + 8192) % 8192,
          ((this.scroll * 0.325) % 8192 + 8192) % 8192,
          ((this.scroll * 0.46) % 8192 + 8192) % 8192,
          ((this.scroll * 0.64) % 6060 + 6060) % 6060
        );
        gl.uniform1f(locs.texelSpan, SW / rw);
        gl.uniform1f(locs.viewTop, Math.max(0, (SH - SW * h / w) * 0.5));

        let n = 0;
        for (let side = 0; side < 2; side++) {
          const list = this.fixturesFor(side ? b.id : a.id);
          for (let j = 0; j < list.length && n < 16; j++) {
            const d = list[j];
            const x = d[0] + (side - this.phase) * this.dist + (SW - TW) * 0.5;
            const r = d[2] * 1.4;
            if (x > -r && x < SW + r) {
              this._devices[n * 4 + 0] = x;
              this._devices[n * 4 + 1] = d[1] + 180;
              this._devices[n * 4 + 2] = d[2];
              this._devices[n * 4 + 3] = d[3];
              n++;
            }
          }
        }
        gl.uniform1i(locs.controls, n);
        if (n > 0) gl.uniform4fv(locs.devices, this._devices);
      } else {
        gl.uniform1i(locs.clouds, 0);
        gl.uniform1i(locs.trees, 2);
        gl.uniform1i(locs.skyTex, 7);
        gl.uniform1i(locs.edgeL, 5 + a.slot);
        gl.uniform1i(locs.edgeR, 5 + b.slot);
        gl.uniform4f(
          locs.local,
          (this.scroll * 1.65) % 8192,
          (this.elapsed * 209) % (52 * 128),
          (-this.elapsed * 1300) % (82 * 128),
          (this.scroll * 1.17 - this.elapsed * 12) % (132 * 128)
        );
        gl.uniform4f(
          locs.flakes,
          (1.12 * this.scroll + 17 * this.elapsed) % (134 * 128),
          (-this.elapsed * 39) % (134 * 128),
          (1.66 * this.scroll + 17 * this.elapsed) % (263 * 128),
          (-this.elapsed * 74) % (263 * 128)
        );
      }

      gl.uniform1f(locs.effects, this.fx * 0.5);
      gl.uniform1f(locs.scroll, this.scroll);
      gl.uniform1f(locs.seed, this.seed);
      gl.uniform1f(locs.time, this.elapsed);
      gl.uniform2f(locs.centers, cxA, cxB);
      for (let k = 0; k < 5; k++) {
        gl.uniform4f(
          locs[palNames[k]],
          this._palMix[4 * k + 0],
          this._palMix[4 * k + 1],
          this._palMix[4 * k + 2],
          this._palMix[4 * k + 3]
        );
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.bindTex(7 + pass);
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    // Pass 2: Final pixel-stepped composite + bloom + menu + HUD -> screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    const { program: showProg, locs: sl } = this.programs[2];
    gl.useProgram(showProg);

    const ratio = (w * 9) / (h * 16);
    gl.uniform2f(sl.crop, Math.min(1, ratio), Math.min(1, 1 / ratio));
    gl.uniform1i(sl.skyTex, 7);
    gl.uniform1i(sl.image, 8);
    gl.uniform1i(sl.letters, 11);
    gl.uniform1i(sl.menuTex, 12);
    gl.uniform4f(sl.menuState, this.menu ? (this.settings ? 2 : 1) : 0, this.menuItem, this.speed, this.quality);
    gl.uniform4f(
      sl.menuValues,
      this.fx,
      this.muted ? 0 : Math.round(this.musicLevel / 5),
      this.quiet ? 0 : Math.round(this.sfxLevel / 5),
      this.isFullscreen() ? 1 : 0
    );
    const scale = Math.min(h / 1024, w / 900);
    gl.uniform2f(sl.viewport, w, h);
    gl.uniform2f(sl.menuSize, w / scale, h / scale);
    gl.uniform1f(sl.started, this.started ? 1 : 0);
    gl.uniform1f(sl.uiTime, performance.now() * 0.001 - this.startWall);
    gl.uniform1f(sl.effects, this.fx * 0.5);
    const panelId = (!this.menu && this.typed)
      ? this.typed - 1
      : (!this.menu && this.info ? (this.phase > 0.5 ? b.id : a.id) : -1);
    gl.uniform2f(sl.panel, panelId, this.typed);
    const showToast = !this.menu && this.toastId >= 0 && this.toastAge < 7.5;
    const tlen = showToast ? this.manifest.scenes[this.toastId][1].length : 0;
    const tw = tlen > 0 ? (tlen * 6 - 1) * (tlen > 26 ? 4 : 5) : 0;
    gl.uniform3f(sl.toast, showToast ? this.toastId : -1, this.toastAge, tw);
    let iIn = Math.min(1, Math.max(0, this.introAge / 0.7));
    iIn = iIn * iIn * (3 - 2 * iIn);
    let iOut = 1 - Math.min(1, Math.max(0, (this.introAge - 4.7) / 1.5));
    iOut = iOut * iOut * (3 - 2 * iOut);
    gl.uniform1f(sl.intro, (!this.menu && this.introAge < 6.2) ? iIn * iOut : 0);
    gl.uniform1f(sl.uiScale, Math.min(h / 1024, w / 1240));
    gl.uniform1f(sl.flip, 1.0);
    gl.uniform1f(sl.fade, this.fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  frame(nowMs) {
    requestAnimationFrame((t) => this.frame(t));
    if (document.hidden || !this.gl) {
      this.prevWall = nowMs * 0.001;
      return;
    }

    const now = nowMs * 0.001;
    const dt = Math.min(0.08, Math.max(0, now - this.prevWall));
    this.prevWall = now;
    this.fade = Math.min(1, this.fade + dt * 2.2);

    this.elapsed += dt;
    if (!this.menu && this.introAge < 10) this.introAge += dt;
    if (!this.paused && !this.menu) {
      const ramp = this.introAge < 6.2
        ? 0.25 + 0.75 * Math.min(1, Math.max(0, (this.introAge - 3.8) / 2.4))
        : 1;
      const move = dt * TRAVEL * SPEEDS[this.speed] * ramp;
      this.phase += move / this.dist;
      this.scroll += move;
      if (this.toastAge < 20) this.toastAge += dt;
    }
    if (!this.menu && this.introAge >= 4.6) {
      if (this.announcedId < 0) {
        this.announcedId = this.toastId = this.slotA.id;
        this.toastAge = 0;
      }
      const cxB = 1920 + (1 - this.phase) * this.dist;
      if (this.slotB.id !== this.announcedId && cxB <= 6000) {
        this.announcedId = this.toastId = this.slotB.id;
        this.toastAge = 0;
      }
    }

    if (this.jump) {
      const target = this.jump;
      this.jump = 0;
      this._performJump(target);
    } else if (this.skip) {
      this.skip = false;
      this._advanceScene(0, true);
    } else if (this.previous) {
      this.previous = false;
      this.scroll -= this.phase * this.dist;
      this.phase = 0;
      this._previousScene();
    }

    if (this.phase >= 1.0 && !this.swapping) {
      const rest = (this.phase - 1.0) * this.dist;
      this.phase = 0.999;
      this._advanceScene(rest, false);
    }

    this.resize();
    if (this.canvas.width > 0 && this.canvas.height > 0) {
      this.drawScene(this.canvas.width, this.canvas.height);
    }
  }
}

const app = new NightPassageApp();
app.init();
