import { VERT_SRC, showFrag } from './shaders.js';
import { NightAudio } from './audio.js';
import { Postcards, fetchImageBitmap } from './classic.js';
import { Hud } from './hud.js';
import { SpotifyLink } from './spotify.js';
import { WorldRenderer } from './world/renderer.js';
import { WorldBuilder } from './world/builder-client.js';
import { compose, fingerprint } from './world/compose.js';
import { hashString } from './world/kit.js';
import { WORLD_COLOR, NO_WORLD } from './world/shaders.js';

const WORLD_SECONDS = 95; // one world from edge to edge at 1x
const DISSOLVE = { auto: 3, skip: 1.2, song: 1.6 };
const POSTCARD_EVERY = 7;
const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 4, 8];
const STORAGE_KEY = 'night-ride-web-settings-v2';

const clampi = (v, max) => (v < 0 ? 0 : v > max ? max : v);
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

class NightRide {
  constructor() {
    this.canvas = document.getElementById('canvas');
    this.loader = window.__nightLoader;
    this.gl = null;
    this.audio = null;
    this.maxTex = 4096;

    // UI & playback state
    this.menu = true;
    this.settings = false;
    this.menuItem = 0;
    this.started = false;
    this.paused = false;
    this.info = false;
    this.typed = 0;
    this.toastAge = 99;
    this.announced = null;
    this.introShown = false;
    this.introAge = 99;
    this._wasFullscreen = false;
    this._exitingFsByKey = false;
    this._fsPauseAt = 0;
    this.aim = [0, 0];
    this.look = [0, 0];

    // Persisted user settings
    this.speed = 3;      // 1x
    this.fx = 2;         // Full
    this.musicLevel = 80;
    this.sfxLevel = 100;
    this.muted = false;
    this.quiet = false;

    // The journey: a list of stops with the visible one at `at`
    this.stops = [];
    this.at = 0;
    this.goal = null;     // stop we want to reach as soon as it is ready
    this.turn = null;     // running dissolve { from, to, t, dur }
    this.sincePostcard = 2;
    this.families = [];
    this.song = null;
    this.seed = Math.random() * 100;

    this.elapsed = 0;
    this.scroll = this.seed * 304;
    this.startWall = performance.now() * 0.001;
    this.prevWall = this.startWall;
    this.fade = 0;

    // Adaptive quality: 0 full, 1 no multisampling, 2 fewer pixels
    this.tier = 0;
    this.slow = 0;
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
        fx: this.fx,
        musicLevel: this.musicLevel,
        sfxLevel: this.sfxLevel,
      }));
    } catch (_) {}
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

  async init() {
    this.loadSettings();
    // Optional deep links: ?scene=141 (panorama) &ride=1 &settings=1 &info=1 &seed=4 &world=<number>
    const params = new URLSearchParams(window.location.search);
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
      const sheets = Promise.all([fetchImageBitmap('assets/core/letters.webp?v=2', this.maxTex), fetchImageBitmap('assets/core/menu.webp?v=2', this.maxTex)]);
      sheets.catch(() => {});
      const mRes = await fetch('assets/manifest.json');
      if (!mRes.ok) throw new Error(`Manifest HTTP ${mRes.status}`);
      const manifest = await mRes.json();
      this.audio = new NightAudio(manifest.music);
      this.cards = new Postcards(gl, manifest, this.maxTex);
      this.applyAudio();

      try {
        this.worlds = new WorldRenderer(gl);
        this.builder = new WorldBuilder();
      } catch (err) {
        console.warn('Generated worlds are unavailable, riding through the panoramas.', err);
        this.worlds = null;
      }
      this._setProgress(35, 'LOADING');
      this.vao = gl.createVertexArray();
      this.show = this.createProgram(showFrag(this.worlds ? WORLD_COLOR : NO_WORLD), [
        'image', 'skyTex', 'letters', 'menuTex', 'ui', 'crop', 'flip', 'fade',
        'menuState', 'menuValues', 'viewport', 'menuSize', 'started', 'kinds', 'spotify',
        'uiTime', 'effects', 'panel', 'toast', 'uiScale', 'intro',
        'worldA', 'worldB', 'worldRes', 'dissolve', 'worldFx', 'worldSeed', 'mistCol',
      ]);
      this.hud = new Hud(gl);
      this.spotify = new SpotifyLink((what) => (what === 'track' ? this.onTrack() : what === 'vibe' ? this.onVibe() : this.refreshSpotifyRow()), (msg) => this.hud.say(msg));
      this.refreshSpotifyRow();

      const [letters, menuTex] = await sheets;
      this.letters = this.sheet(letters);
      this.menuTex = this.sheet(menuTex);

      const scene = params.has('scene') ? clampi((parseInt(params.get('scene'), 10) || 1) - 1, 399) : -1;
      const first = scene >= 0 || !this.worlds ? this.postcard(scene) : this.world(params.has('world') ? parseInt(params.get('world'), 10) >>> 0 : randomSeed());
      this.stops = [first];
      this.resize();
      this._setProgress(60, 'LOADING');
      await this.prepare(first);
      if (first.state !== 'ready') throw first.error || new Error('The first scene did not load');
      this.lookAhead();
      this.bindInputs();
      this._setProgress(100, 'LOADING');
      this.loader?.done();
      this.prevWall = performance.now() * 0.001;
      requestAnimationFrame((t) => this.frame(t));
      this.spotify.start();
      setTimeout(() => this.cards.load().catch(() => {}), 2500);
    } catch (err) {
      console.error(err);
      this._showError(err.message || String(err));
    }
  }

  // Nearest-neighbour texture for the baked interface sheets.
  sheet(bmp) {
    const gl = this.gl, t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE12);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    bmp.close();
    return t;
  }

  // --- journey ----------------------------------------------------------

  recent() {
    const seen = new Set();
    for (const s of this.stops.slice(-14)) if (s.recipe) for (const f of fingerprint(s.recipe)) seen.add(f);
    return seen;
  }

  world(seed, vibe, name) {
    const recipe = compose(seed, vibe, vibe ? new Set() : this.recent());
    return { kind: 'world', recipe, name: name || recipe.name, p: 0, state: 'new', tempo: recipe.light.tempo };
  }

  postcard(id = -1) {
    if (id < 0) {
      if (!this.families.length) this.families = Array.from({ length: 40 }, (_, i) => i).sort(() => Math.random() - 0.5);
      id = this.families.pop() * 10 + Math.floor(Math.random() * 10);
    }
    return { kind: 'card', id, name: this.cards.name(id), p: 0, state: 'new', tempo: 60 };
  }

  plan() {
    const last = this.stops[this.stops.length - 1];
    if (!this.worlds) return this.postcard();
    if (this.song) {
      this.song.n++;
      return { ...this.world(hashString(`${this.song.id}:${this.song.n}`), this.song.vibe, this.song.name), song: this.song.id };
    }
    if (++this.sincePostcard >= POSTCARD_EVERY && this.cards.ready && last?.kind !== 'card') {
      this.sincePostcard = 0;
      return this.postcard();
    }
    return this.world(randomSeed());
  }

  // Keeps two finished stops ahead and one behind; everything else gives its memory back.
  lookAhead() {
    const hold = this.at + (this.goal ? 1 : 0);
    if (this.stops.length > 80) { const cut = this.at - 20; if (cut > 0) { this.stops.splice(0, cut); this.at -= cut; } }
    while (this.stops.length < hold + 3) this.stops.push(this.plan());
    this.stops.forEach((s, i) => {
      if (i >= this.at - 1 && i <= hold + 2) this.prepare(s);
      else if (s.gpu && s !== this.turn?.from && s !== this.turn?.to) this.release(s);
    });
  }

  release(s) {
    if (s.gpu) this.worlds.dispose(s.gpu);
    s.gpu = null;
    s.state = 'new';
  }

  prepare(s) {
    if (s.state === 'ready') return Promise.resolve();
    if (s.work) return s.work;
    s.state = 'loading';
    s.work = (async () => {
      try {
        if (s.kind === 'card') await this.cards.prepare(s.id);
        else {
          const data = await this.build(s.recipe);
          if (s.dropped) return;
          s.gpu = this.worlds.upload(s.recipe, data);
        }
        s.state = 'ready';
      } catch (err) {
        console.warn(`Could not prepare ${s.name}`, err);
        s.error = err;
        s.state = 'failed';
      } finally { s.work = null; }
    })();
    return s.work;
  }

  async build(recipe) {
    try {
      if (this.builder) return await this.builder.build(recipe);
    } catch (err) {
      console.warn('World worker unavailable, building in the page.', err);
      this.builder = null;
    }
    const { build } = await import('./world/builder.js');
    return build(recipe);
  }

  get here() { return this.turn ? this.turn.to : this.stops[this.at]; }

  step(dir) {
    const from = this.goal ? this.stops.indexOf(this.goal.stop) : this.at;
    const i = from + dir;
    if (i < 0) return;
    while (this.stops.length <= i) this.stops.push(this.plan());
    this.go(this.stops[i], DISSOLVE.skip);
  }

  go(stop, dur) {
    this.goal = { stop, dur };
    this.prepare(stop);
  }

  jumpTo(id) {
    const card = this.postcard(id);
    this.drop(this.at + 1);
    this.stops.push(card);
    this.go(card, DISSOLVE.skip);
  }

  // Forgets every stop from index i on.
  drop(i) {
    for (const s of this.stops.splice(i)) {
      if (s === this.turn?.to || s === this.turn?.from) continue;
      s.dropped = true;
      if (s.gpu) this.release(s);
    }
    if (this.goal && !this.stops.includes(this.goal.stop)) this.goal = null;
  }

  travel(dt) {
    const g = this.goal;
    if (g?.stop.state === 'failed') {
      const i = this.stops.indexOf(g.stop);
      this.goal = null;
      if (i >= 0) this.stops.splice(i, 1);
      if (i >= 0 && i < this.at) this.at--;
      this.lookAhead();
    } else if (g && g.stop === this.here) {
      this.goal = null;
    } else if (g && g.stop.state === 'ready') {
      if (this.turn) this.settle();
      const from = this.stops[this.at], to = g.stop;
      const i = this.stops.indexOf(to);
      this.goal = null;
      if (i < 0) return;
      this.at = i;
      to.p = 0;
      this.toastFor(to);
      if (from.kind === 'card' && to.kind === 'card') this.fade = 0; // one canvas slot: dip to black instead
      else this.turn = { from, to, t: 0, dur: g.dur };
      this.lookAhead();
    }
    if (this.turn) {
      this.turn.t += dt / this.turn.dur;
      if (this.turn.t >= 1) { this.settle(); this.lookAhead(); }
    }
  }

  settle() {
    this.turn.to.slot = this.turn.to.kind === 'world' ? this.slotOf(this.turn, 1) : 0;
    this.turn = null;
  }

  // During a dissolve the arriving world draws into the texture the leaving one does not use.
  slotOf(turn, side) {
    const a = turn.from.slot || 0;
    return side ? 1 - a : a;
  }

  // A song brings its own title display with the album cover.
  songToast() {
    const track = this.hud.track;
    return !!track && this.announced?.song === track.id;
  }

  toastFor(stop) {
    this.announced = stop;
    this.toastAge = 0;
    this.hud.title(stop.name);
  }

  // --- Spotify ----------------------------------------------------------

  refreshSpotifyRow() {
    this.hud.spotifyRow(this.spotify.label);
  }

  onTrack() {
    const now = this.spotify.now;
    this.hud.playing(now?.track);
    this.applyAudio();
    if (!now) {
      if (this.song) { this.song = null; this.drop(this.at + 1); this.lookAhead(); }
      return;
    }
    if (!this.worlds) return;
    const { track, vibe } = now;
    this.song = { id: track.id, vibe: { ...(vibe || {}) }, name: track.title, n: 0, key: JSON.stringify(vibe) };
    const stop = { ...this.world(hashString(track.id), this.song.vibe, track.title), song: track.id };
    this.drop(this.at + 1);
    this.stops.push(stop);
    this.go(stop, DISSOLVE.song);
    this.lookAhead();
  }

  // Slower lookups can refine the mood of the current song: upcoming variations use it, the visible world stays.
  onVibe() {
    const { vibe, track } = this.spotify.now;
    if (!vibe || this.song?.id !== track.id) return;
    const key = JSON.stringify(vibe);
    if (key === this.song.key) return;
    this.song.key = key;
    this.song.vibe = { ...vibe };
    if (this.goal) return;
    this.drop(this.at + 1);
    this.lookAhead();
  }

  beat(stop) {
    const now = this.spotify.now;
    const bpm = (now && stop.song ? stop.recipe?.light.tempo : stop.tempo) || 76;
    const t = now && stop.song ? this.spotify.position() : this.elapsed;
    // Fast songs pulse on every second beat, which keeps the light gentle.
    return Math.pow(Math.max(0, Math.sin((t * Math.PI * (bpm > 130 ? bpm / 2 : bpm)) / 60)), 3);
  }

  // The built-in piano steps aside while Spotify is playing; the saved volume stays untouched.
  applyAudio() {
    if (!this.audio) return;
    this.audio.muted = this.muted || !!this.spotify?.now;
    this.audio.quiet = this.quiet;
    this.audio.musicLevel = this.musicLevel;
    this.audio.sfxLevel = this.sfxLevel;
    this.audio.updateMix();
  }

  weatherSound(stop) {
    if (stop.kind === 'card') return this.cards.biome(stop.id);
    const w = stop.recipe.weather.map((x) => x.type), l = stop.recipe.layout;
    if (w.includes('rain') || w.includes('drizzle')) return 7;
    if (w.includes('blizzard') || w.includes('snow')) return 1;
    if (l === 'forest' || l === 'swamp' || l === 'terraces') return 2;
    return l === 'alpine' || l === 'dunes' ? 4 : 0;
  }

  // --- interface --------------------------------------------------------

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.round(window.innerWidth * dpr));
    const h = Math.max(1, Math.round(window.innerHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.hud?.song();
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
      if (!this.isFullscreen()) this.toggleFullscreen();
    }
    this.menu = false;
    this.settings = false;
    this.menuItem = 0;
    this.started = true;
    this.paused = false;
    this.audio?.unlock();
    this.applyAudio();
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
    this.applyAudio();
    this.saveSettings();
  }

  activate(dir) {
    if (!this.settings) {
      if (dir) return;
      if (this.menuItem === 0) this.startRide();
      else if (this.menuItem === 1) { this.settings = true; this.menuItem = 0; }
    } else if (this.menuItem === 5) {
      if (!dir) { this.settings = false; this.menuItem = 1; }
    } else if (this.menuItem === 4) {
      if (!dir) this.spotify.activate();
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
    const maxRows = this.settings ? 6 : 2;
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
      if (e.pointerType !== 'touch') {
        this.aim[0] = (e.clientX / window.innerWidth) * 2 - 1;
        this.aim[1] = 1 - (e.clientY / window.innerHeight) * 2;
      }
      if (!this.menu) return;
      const onSpotify = this.isSpotifyHit(e.clientX, e.clientY);
      const { row } = this.hitTest(e.clientX, e.clientY);
      this.canvas.style.cursor = onSpotify || (this.settings && row === 4) ? 'pointer' : 'default';
      if (row >= 0) this.menuItem = row;
    });

    // Touch: swipe for the next or previous scene, tap for the pause menu.
    let touch = null;
    this.canvas.addEventListener('pointerup', (e) => {
      if (!touch || e.pointerId !== touch.id) return;
      const dx = e.clientX - touch.x, dy = e.clientY - touch.y, quick = performance.now() - touch.t < 350;
      touch = null;
      if (this.menu) return;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) { this.step(dx < 0 ? 1 : -1); }
      else if (quick && Math.hypot(dx, dy) < 12) { this.menu = true; this.menuItem = 0; this.updateCursor(); }
    });
    this.canvas.addEventListener('pointercancel', () => { touch = null; });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.audio?.unlock();
      if (!this.menu) {
        if (this.introAge < 4.7) this.introAge = 4.7;
        if (e.pointerType === 'touch') touch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
        return;
      }
      if (e.button !== 0) return;
      if (this.isSpotifyHit(e.clientX, e.clientY)) {
        this.muted = false;
        this.musicLevel = 0;
        this.applyAudio();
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
        const limit = this.settings ? 6 : 2;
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
        this.typed = (this.typed * 10 + digit) > 400 ? digit : (this.typed * 10 + digit);
        return;
      }
      if (code === 'Backspace') {
        this.typed = Math.floor(this.typed / 10);
        return;
      }
      if (code === 'Enter' || code === 'NumpadEnter') {
        if (this.typed) this.jumpTo(this.typed - 1);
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
        this.applyAudio();
      } else if (code === 'KeyA') {
        this.quiet = !this.quiet;
        this.applyAudio();
      } else if (code === 'Space') {
        e.preventDefault();
        this.paused = !this.paused;
        if (this.introAge < 4.7) this.introAge = 4.7;
      } else if (code === 'ArrowRight' || code === 'KeyN') {
        this.step(1);
        if (this.introAge < 4.7) this.introAge = 4.7;
      } else if (code === 'ArrowLeft') {
        this.step(-1);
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
      this.lost = true;
    });
  }

  // --- drawing ----------------------------------------------------------

  drawStop(stop, slot, w, h) {
    if (stop.kind === 'card') {
      if (this.cards.show(stop.id)) this.cards.render(w, h, { progress: stop.p, elapsed: this.elapsed, scroll: this.scroll, seed: this.seed, effects: this.fx * 0.5 });
      return 0;
    }
    return this.worlds.render(stop.gpu, slot, { progress: Math.min(1, stop.p), time: this.elapsed, beat: this.beat(stop), fx: this.fx * 0.5, lookX: this.look[0], lookY: this.look[1] });
  }

  drawScene(w, h) {
    const gl = this.gl;
    const turn = this.turn;
    const from = turn ? turn.from : this.stops[this.at];
    const to = turn?.to;
    const slotA = turn ? this.slotOf(turn, 0) : from.slot || 0;
    if (this.worlds) {
      const px = Math.max(1, Math.round(h / (this.tier > 1 ? 216 : 270)));
      this.worlds.resize(Math.max(4, Math.round(w / px) * 2), Math.max(4, Math.round(h / px) * 2), this.tier > 0 ? 0 : 4);
    }
    this.drawStop(from, slotA, w, h);
    if (to) this.drawStop(to, 1 - slotA, w, h);
    this.audio?.setWeather(this.weatherSound(to && turn.t > 0.5 ? to : from));

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.bindVertexArray(this.vao);
    const { program, locs: u } = this.show;
    gl.useProgram(program);
    const bind = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };
    bind(7, this.cards.textures[7]);
    bind(8, this.cards.textures[8]);
    bind(11, this.letters);
    bind(12, this.menuTex);
    this.hud.upload(13);
    gl.uniform1i(u.skyTex, 7);
    gl.uniform1i(u.image, 8);
    gl.uniform1i(u.letters, 11);
    gl.uniform1i(u.menuTex, 12);
    gl.uniform1i(u.ui, 13);
    const ratio = (w * 9) / (h * 16);
    gl.uniform2f(u.crop, Math.min(1, ratio), Math.min(1, 1 / ratio));
    if (this.worlds) {
      bind(14, this.worlds.targets[slotA].t);
      bind(15, this.worlds.targets[1 - slotA].t);
      gl.uniform1i(u.worldA, 14);
      gl.uniform1i(u.worldB, 15);
      gl.uniform2f(u.worldRes, this.worlds.w, this.worlds.h);
      gl.uniform1f(u.dissolve, turn ? Math.max(0.0001, ease(turn.t)) : 0);
      gl.uniform1f(u.worldFx, 0.45 + 0.275 * this.fx);
      gl.uniform1f(u.worldSeed, turn ? (turn.seed ||= Math.random() * 50 + 1) : 0);
      const mist = (to?.recipe || from.recipe)?.palette.low ?? 0x4a6a9a;
      gl.uniform3f(u.mistCol, ((mist >> 16) & 255) / 340, ((mist >> 8) & 255) / 340, (mist & 255) / 340);
    }
    gl.uniform2f(u.kinds, from.kind === 'card' ? 1 : 0, to?.kind === 'card' ? 1 : 0);
    gl.uniform2f(u.spotify, this.spotify.configured && !this.spotify.busy ? 1 : 0.5, 0);
    gl.uniform4f(u.menuState, this.menu ? (this.settings ? 2 : 1) : 0, this.menuItem, this.speed, 0);
    gl.uniform4f(
      u.menuValues,
      this.fx,
      this.muted ? 0 : Math.round(this.musicLevel / 5),
      this.quiet ? 0 : Math.round(this.sfxLevel / 5),
      this.isFullscreen() ? 1 : 0
    );
    const scale = Math.min(h / 1024, w / 900);
    gl.uniform2f(u.viewport, w, h);
    gl.uniform2f(u.menuSize, w / scale, h / scale);
    gl.uniform1f(u.started, this.started ? 1 : 0);
    gl.uniform1f(u.uiTime, performance.now() * 0.001 - this.startWall);
    gl.uniform1f(u.effects, this.fx * 0.5);
    const panel = !this.menu && (this.typed || this.info);
    if (panel) {
      const card = this.typed ? this.typed - 1 : this.here.kind === 'card' ? this.here.id : -1;
      this.hud.panel(this.typed ? this.cards.name(card) : this.here.name, card >= 0 ? `${String(card + 1).padStart(3, '0')}/400` : '');
      this.hud.upload(13);
    }
    gl.uniform2f(u.panel, panel ? 0 : -1, this.typed);
    const showToast = !this.menu && this.announced && !this.announced.song && this.toastAge < 7.5;
    gl.uniform3f(u.toast, showToast ? 0 : -1, this.toastAge, this.hud.width);
    const intro = ease(this.introAge / 0.7) * (1 - ease((this.introAge - 4.7) / 1.5));
    gl.uniform1f(u.intro, !this.menu && this.introAge < 6.2 ? intro : 0);
    gl.uniform1f(u.uiScale, Math.min(h / 1024, w / 1240));
    gl.uniform1f(u.flip, 1.0);
    gl.uniform1f(u.fade, this.fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Steps the quality down when frames stay slow for a while.
  watchSpeed(raw) {
    if (this.tier >= 2 || raw > 0.25 || this.elapsed < 3) return;
    this.slow = raw > 0.024 ? this.slow + raw : Math.max(0, this.slow - raw * 1.5);
    if (this.slow > 2.5) { this.tier++; this.slow = 0; }
  }

  frame(nowMs) {
    requestAnimationFrame((t) => this.frame(t));
    if (document.hidden || !this.gl || this.lost) {
      this.prevWall = nowMs * 0.001;
      return;
    }
    const now = nowMs * 0.001;
    const raw = Math.max(0, now - this.prevWall);
    const dt = Math.min(0.08, raw);
    this.prevWall = now;
    this.watchSpeed(raw);
    this.fade = Math.min(1, this.fade + dt * 2.2);
    this.elapsed += dt;
    if (this.worlds) this.worlds.safe = this.fx < 2 || this.calm.matches;

    if (!this.menu && this.introAge < 10) this.introAge += dt;
    const moving = !this.paused && !this.menu;
    if (moving) {
      const ramp = this.introAge < 6.2 ? 0.25 + 0.75 * Math.min(1, Math.max(0, (this.introAge - 3.8) / 2.4)) : 1;
      const rate = SPEEDS[this.speed] * ramp;
      const go = (s) => {
        // Glide to a halt instead of stopping dead if the next stop is still on its way.
        const room = 1 - s.p;
        s.p += Math.min((dt * rate) / WORLD_SECONDS, room * Math.min(1, dt * 1.5));
      };
      if (this.turn) go(this.turn.from);
      go(this.here);
      this.scroll += dt * rate * 60;
      if (this.toastAge < 20) this.toastAge += dt;
      const here = this.stops[this.at];
      if (!this.turn && !this.goal && (1 - here.p) * WORLD_SECONDS <= (DISSOLVE.auto + 0.8) * rate) {
        while (this.stops.length < this.at + 2) this.stops.push(this.plan());
        this.go(this.stops[this.at + 1], Math.max(DISSOLVE.skip, DISSOLVE.auto / Math.max(1, rate / 2)));
      }
    }
    if (!this.menu && this.introAge >= 4.6 && this.announced !== this.here) this.toastFor(this.here);
    for (const i of [0, 1]) {
      const aim = this.menu || this.fx === 0 ? 0 : this.aim[i];
      this.look[i] += (aim - this.look[i]) * Math.min(1, dt * 1.6);
    }
    this.travel(dt);
    this.hud.chip.classList.toggle('on', !this.menu && this.songToast() && this.toastAge < 6.6);

    this.resize();
    if (this.canvas.width > 0 && this.canvas.height > 0) this.drawScene(this.canvas.width, this.canvas.height);
  }
}

const app = new NightRide();
app.calm = window.matchMedia('(prefers-reduced-motion: reduce)');
app.init();
