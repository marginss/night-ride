import { VERT_SRC, showFrag } from './shaders.js';
import { Hud } from './hud.js';
import { Lyrics } from './lyrics.js';
import { LinkWindow } from './link.js';
import { SpotifyLink } from './spotify.js';
import { WorldRenderer } from './world/renderer.js';
import { WorldBuilder } from './world/builder-client.js';
import { compose, fingerprint } from './world/compose.js';
import { hashString } from './world/kit.js';
import { WORLD_COLOR } from './world/shaders.js';

const WORLD_SECONDS = 95; // one world from edge to edge at 1x
const DISSOLVE = { auto: 3, skip: 1.2, song: 1.2, act: 1.6 };
const PREVIEW_SECONDS = 26; // how long a world stays behind the start page
const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 4, 8];
const EFFECTS = ['Off', 'Low', 'Full'];
const SHIFT = { from: -30, to: 90 }; // seconds the lyrics can be moved when a tracker is late
const STORAGE_KEY = 'night-ride-web-settings-v2';

const clampi = (v, max) => (v < 0 ? 0 : v > max ? max : v);
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
async function image(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`);
  return createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

// Seconds the key hints stay and take to fade. Phones have no keys to explain.
const HINTS = { until: 4.7, fade: 1.2, touch: window.matchMedia('(hover: none) and (pointer: coarse)').matches };

// Embedded players need room beside the ride and a mouse, so pasted playlists are for computers only.
const MOUSE = window.matchMedia('(hover: hover) and (pointer: fine)');
const roomForPlayer = () => MOUSE.matches && window.innerWidth >= 900 && window.innerHeight >= 500;

class NightRide {
  constructor() {
    this.canvas = document.getElementById('canvas');
    this.loader = window.__nightLoader;
    this.gl = null;

    // UI & playback state
    this.menu = true;
    this.settings = false;
    this.menuItem = 0;
    this.started = false;
    this.paused = false;
    this.toastAge = 99;
    this.announced = null;
    this.shift = -SHIFT.from;
    this.introAge = HINTS.touch ? 99 : 0; // key hints when the ride begins
    this.rideAge = 0;     // seconds since the ride began
    this._wasFullscreen = false;
    this._exitingFsByKey = false;
    this._fsPauseAt = 0;

    // Persisted user settings
    this.speed = 3;      // 1x
    this.fx = 2;         // Full
    this.words = 0;      // lyrics off

    // The journey: a list of stops with the visible one at `at`
    this.stops = [];
    this.at = 0;
    this.goal = null;     // stop we want to reach as soon as it is ready
    this.turn = null;     // running dissolve { from, to, t, dur }
    this.song = null;     // what Spotify is playing
    this.preview = 0;     // seconds the current world has been behind the start page

    this.elapsed = 0;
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
      if (d.words === 1) this.words = 1;
      if (typeof d.shift === 'number') this.shift = clampi(Math.round(d.shift), SHIFT.to - SHIFT.from);
    } catch (_) {}
  }

  saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ speed: this.speed, fx: this.fx, words: this.words, shift: this.shift }));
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
    // ?world=<number> opens a particular world behind the start page.
    const params = new URLSearchParams(window.location.search);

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
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    try {
      this._setProgress(15, 'LOADING');
      const sheets = Promise.all([image('assets/core/menu.webp?v=2'), image('assets/core/hints.webp?v=2')]);
      sheets.catch(() => {});
      // The first scene is built in the background while the shaders compile here.
      try { this.builder = new WorldBuilder(); } catch (_) { this.builder = null; }
      const first = this.world(params.has('world') ? parseInt(params.get('world'), 10) >>> 0 : randomSeed());
      this.stops = [first];
      const built = this.prepare(first, true);
      try {
        this.worlds = new WorldRenderer(gl);
      } catch (err) {
        console.error(err);
        throw new Error('This browser cannot draw Night Ride. Please update it or your graphics driver');
      }
      this._setProgress(35, 'LOADING');
      this.vao = gl.createVertexArray();
      this.show = this.createProgram(showFrag(WORLD_COLOR), [
        'menuTex', 'ui', 'fade', 'menuState', 'viewport', 'menuSize', 'started',
        'uiTime', 'effects', 'toast', 'uiScale', 'hints', 'intro', 'keys',
        'worldA', 'worldB', 'worldRes', 'dissolve', 'worldFx', 'worldSeed', 'mistCol',
      ]);
      this.hud = new Hud(gl);
      this.spotify = new SpotifyLink((what, track) => (what === 'track' ? this.onTrack() : what === 'vibe' ? this.onVibe() : what === 'next' ? this.onNext(track) : what === 'ahead' ? this.onAhead(track) : this.onSession()), (msg, keep) => this.hud.say(msg, keep));
      this.spotify.shift = this.shift + SHIFT.from;
      this.linking = new LinkWindow(this.spotify, () => { this.menuItem = 0; this.hud.say(`${this.spotify.service} connected`); });
      this.lyrics = new Lyrics(document.getElementById('lyrics'), (id) => this.hud.noLyrics(id));

      this.spotify.start();

      const [menuTex, hints] = await sheets;
      this.menuTex = this.sheet(menuTex);
      this.hints = this.sheet(hints);

      this.resize();
      this._setProgress(60, 'LOADING');
      await built;
      if (first.data) this.load(first);
      if (first.state !== 'ready') throw first.error || new Error('The first scene did not load');
      this.lookAhead();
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
    return { recipe, name: name || recipe.name, p: 0, state: 'new', tempo: recipe.light.tempo };
  }

  // A song that was read tells its story in several scenes, one after the other.
  act(n, { vibe } = this.song) {
    const { scenes } = vibe;
    return scenes?.length ? { ...vibe, ...scenes[n % scenes.length] } : vibe;
  }

  // One scene of the current song. Asking for the same one twice gives another view of the same place.
  scene(act, song = this.song) {
    const count = song.vibe.scenes?.length || 1e9, take = (song.takes[act % count] = (song.takes[act % count] ?? -1) + 1);
    return { ...this.world(hashString(`${song.id}:${act}:${take}`), this.act(act, song), song.name), song: song.id, act: act % count };
  }

  // Follows the song: when it reaches the line where a new scene begins, go there.
  follow() {
    const scenes = this.song?.vibe.scenes, now = this.here;
    if (!scenes?.length || this.goal || this.turn || now.song !== this.song.id || this.spotify.hold) return;
    const t = this.spotify.position() + 0.5;
    let due = 0;
    scenes.forEach((s, i) => { if (t >= (s.at || 0)) due = i; });
    if (due === now.act || now.p * WORLD_SECONDS < 6) return;
    // The road ran out a little early and the next scene is already here.
    if (now.act === due + 1 && (scenes[now.act].at || 0) - t < 25) return;
    const next = this.stops[this.at + 1];
    if (!(next?.song === this.song.id && next.act === due)) { this.drop(this.at + 1); this.stops.push(this.scene(due)); }
    this.go(this.stops[this.at + 1], DISSOLVE.act);
  }

  // The next stop: another side of the current song, or a random world while nothing is playing.
  plan() {
    if (this.song) {
      this.song.n++;
      const last = this.stops[this.stops.length - 1], act = last?.song === this.song.id ? last.act + 1 : this.song.n;
      return this.scene(act);
    }
    return this.world(randomSeed());
  }

  // The stop after this one, planned now if nothing was looked ahead yet.
  coming() {
    while (this.stops.length < this.at + 2) this.stops.push(this.plan());
    return this.stops[this.at + 1];
  }

  // Keeps two finished stops ahead and one behind; everything else gives its memory back.
  lookAhead() {
    const hold = this.at + (this.goal ? 1 : 0);
    if (this.stops.length > 80) { const cut = this.at - 20; if (cut > 0) { this.stops.splice(0, cut); this.at -= cut; } }
    // Scenes of a song that is ending, or that is not fully read yet, would only be thrown away.
    const sure = !this.spotify.hold && (!this.song || this.spotify.settled);
    while (sure && this.stops.length < hold + 3) this.stops.push(this.plan());
    this.stops.forEach((s, i) => {
      if (i >= this.at - 1 && i <= hold + 2) this.prepare(s);
      else if ((s.gpu || s.data) && s !== this.turn?.from && s !== this.turn?.to) this.release(s);
    });
  }

  release(s) {
    if (s.gpu) this.worlds.dispose(s.gpu);
    s.gpu = s.data = null;
    s.state = 'new';
  }

  // Builds the geometry of a stop. urgent: somebody is waiting for it, so it goes before everything else.
  prepare(s, urgent = false) {
    if (s.state === 'ready' || s.state === 'built') return Promise.resolve();
    if (s.work) { if (urgent) this.builder?.hurry(s.recipe); return s.work; }
    s.state = 'loading';
    s.work = (async () => {
      try {
        const data = await this.build(s.recipe, urgent);
        if (s.dropped || !data) { s.state = 'new'; return; }
        s.data = data;
        s.state = 'built';
      } catch (err) {
        console.warn(`Could not prepare ${s.name}`, err);
        s.error = err;
        s.state = 'failed';
      } finally { s.work = null; }
    })();
    return s.work;
  }

  // Hands a built stop to the graphics card.
  load(s) {
    try {
      s.gpu = this.worlds.upload(s.recipe, s.data);
      s.state = 'ready';
    } catch (err) {
      console.warn(`Could not load ${s.name}`, err);
      s.error = err;
      s.state = 'failed';
    }
    s.data = null;
  }

  async build(recipe, urgent) {
    try {
      if (this.builder) return await this.builder.build(recipe, urgent);
    } catch (err) {
      console.warn('World worker unavailable, building in the page.', err);
      this.builder = null;
    }
    const { build } = await import('./world/builder.js');
    return build(recipe);
  }

  get here() { return this.turn ? this.turn.to : this.stops[this.at]; }

  go(stop, dur) {
    this.goal = { stop, dur };
    this.prepare(stop, true);
  }

  discard(s) {
    if (s === this.turn?.to || s === this.turn?.from) return;
    s.dropped = true;
    if (s.work) this.builder?.cancel(s.recipe);
    if (s.gpu || s.data) this.release(s);
  }

  // Forgets every stop from index i on.
  drop(i) {
    for (const s of this.stops.splice(i)) this.discard(s);
    if (this.goal && !this.stops.includes(this.goal.stop)) this.goal = null;
  }

  travel(dt) {
    const g = this.goal;
    // A running dissolve is finished quickly instead of being cut off.
    const pace = this.turn && (g?.stop.state === 'built' || g?.stop.state === 'ready') ? Math.max(1, this.turn.dur / 0.25) : 1;
    if (g?.stop.state === 'failed') {
      const i = this.stops.indexOf(g.stop);
      this.goal = null;
      if (i >= 0) this.stops.splice(i, 1);
      if (i >= 0 && i < this.at) this.at--;
      this.lookAhead();
    } else if (g && g.stop === this.here) {
      this.goal = null;
    } else if (g && !this.turn && g.stop.state === 'built') {
      this.load(g.stop);
      this.travel(0);
      return;
    } else if (g && !this.turn && g.stop.state === 'ready') {
      const from = this.stops[this.at], to = g.stop;
      const i = this.stops.indexOf(to);
      this.goal = null;
      if (i < 0) return;
      this.at = i;
      to.p = 0;
      this.toastFor(to);
      this.preview = 0;
      this.turn = { from, to, t: 0, dur: g.dur };
      this.lookAhead();
    }
    if (this.turn) {
      this.turn.t += (dt * pace) / this.turn.dur;
      if (this.turn.t >= 1) { this.settle(); this.lookAhead(); }
    } else if (!this.goal) {
      // Scenes for later wait until nothing moves between worlds, one per frame.
      const s = this.stops.find((q) => q.state === 'built');
      if (s) this.load(s);
    }
  }

  settle() {
    this.turn.to.slot = this.slotOf(this.turn, 1);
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

  get connected() { return this.spotify.connected; }

  // Signed in or out. Without Spotify there is no ride, only the start page.
  onSession() {
    this.hud.via = this.spotify.via;
    if (this.connected || !this.started) return;
    this.started = false;
    this.menu = true;
    this.settings = false;
    this.menuItem = 0;
    this.updateCursor();
  }

  // A new song is on, its world is still being worked out: show what is playing meanwhile.
  onNext(track) {
    this.hud.playing(track);
    this.early = performance.now();
    // Nobody will see the rest of the old song.
    this.drop(this.at + 1);
  }

  // The player knows which song comes next: build its first scene, so it is there with the first note.
  onAhead({ track, vibe }) {
    const song = this.songOf(track, vibe), before = this.upcoming;
    if (before?.song.id === song.id && before.song.key === song.key) return;
    if (before) this.discard(before.stop);
    this.upcoming = { song, stop: this.scene(0, song) };
    this.prepare(this.upcoming.stop);
  }

  songOf(track, vibe) { return { id: track.id, vibe: { ...(vibe || {}) }, name: track.title, n: 0, takes: {}, key: JSON.stringify(vibe) }; }

  onTrack() {
    const { now } = this.spotify, { upcoming } = this;
    this.upcoming = null;
    this.hud.playing(now?.track);
    if (!now) {
      if (upcoming) this.discard(upcoming.stop);
      if (this.song) { this.song = null; this.drop(this.at + 1); this.lookAhead(); }
      return;
    }
    const { track, vibe } = now;
    const early = upcoming?.song.id === track.id && upcoming.song.key === JSON.stringify(vibe) ? upcoming : null;
    this.song = early?.song || this.songOf(track, vibe);
    // Joining in the middle of a song starts in the middle of its story.
    const t = this.spotify.position();
    let act = 0;
    this.song.vibe.scenes?.forEach((s, i) => { if (t >= (s.at || 0)) act = i; });
    const stop = early && act === 0 ? early.stop : this.scene(act);
    if (upcoming && upcoming.stop !== stop) this.discard(upcoming.stop);
    this.drop(this.at + 1);
    this.stops.push(stop);
    this.go(stop, DISSOLVE.song);
    this.lookAhead();
  }

  // Slower lookups can refine the mood of the current song: upcoming variations use it, the visible world stays.
  onVibe() {
    const { vibe, track } = this.spotify.now;
    if (this.song?.id !== track.id) return;
    // Its scene was given up for another song that never came.
    if (!this.goal && this.here.song !== track.id) { this.onTrack(); return; }
    if (!vibe) return;
    const key = JSON.stringify(vibe);
    if (key === this.song.key) { this.lookAhead(); return; }
    // The words arrived after the first guess was already on screen: move to the right place now.
    if (vibe.focus && !this.song.vibe.focus) { this.onTrack(); return; }
    this.song.key = key;
    this.song.vibe = { ...vibe };
    // Whatever is on screen or about to be stays, only what comes after it is planned anew.
    this.drop(this.at + (this.goal ? 2 : 1));
    this.lookAhead();
  }

  beat(stop) {
    const now = this.spotify.now;
    const bpm = (now && stop.song ? stop.recipe?.light.tempo : stop.tempo) || 76;
    const t = now && stop.song ? this.spotify.position() : this.elapsed;
    // Fast songs pulse on every second beat, which keeps the light gentle.
    return Math.pow(Math.max(0, Math.sin((t * Math.PI * (bpm > 130 ? bpm / 2 : bpm)) / 60)), 3);
  }

  // --- interface --------------------------------------------------------

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    // The size the canvas really has on the page, which on phones is not always the size of the window.
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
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

  // What the menu shows right now. Without a connection a pasted playlist is the quickest way in, so it comes first.
  menuRows() {
    const s = this.spotify;
    if (this.settings) {
      const rows = [
        { id: 'speed', text: 'Travel speed', value: `${SPEEDS[this.speed]}×`, arrows: true },
        { id: 'fx', text: 'Visual effects', value: EFFECTS[this.fx], arrows: true },
        { id: 'words', text: 'Lyrics', value: this.words ? 'On' : 'Off', arrows: true },
      ];
      if (s.bridge) { const t = this.shift + SHIFT.from; rows.push({ id: 'shift', text: 'Lyrics timing', value: `${t > 0 ? '+' : ''}${t} s`, arrows: true }); }
      if (s.connected) rows.push({ id: 'leave', text: s.service, mark: !s.via, value: s.busy ? '...' : s.deck ? 'Stop' : 'Disconnect' });
      rows.push({ id: 'back', text: 'Back' });
      return rows;
    }
    const first = s.connected ? { id: 'ride', text: this.started ? 'Resume ride' : 'Panorama ride' }
      : { id: 'connect', mark: true, off: s.busy || !s.known || !s.configured, text: s.busy ? 'Connecting' : !s.checked || s.configured ? 'Connect to start' : s.known ? 'Spotify is coming soon' : 'Spotify is offline' };
    const other = !s.connected && s.bridges.length ? [{ id: 'link', text: s.bridges.includes('lastfm') ? 'Last.fm / ListenBrainz' : 'Use ListenBrainz' }] : [];
    const paste = s.deck || (roomForPlayer() && (s.known ? s.configured : !s.checked)) ? [{ id: 'paste', text: s.deck ? 'Change playlist' : 'Paste a playlist' }] : [];
    return [...(s.connected ? [first, ...paste] : [...paste, first]), ...other, { id: 'settings', text: 'Settings' }];
  }

  startRide() {
    if (!this.connected) return;
    if (!this.rideAge && !this.isFullscreen()) this.toggleFullscreen();
    const { deck } = this.spotify;
    if (!this.started && !this.spotify.now && !deck?.item) this.hud.say(deck ? `Press play in the ${deck.name} player` : this.spotify.bridge ? 'Play a song and the ride follows' : 'Play a song on Spotify and the ride follows');
    if (!this.spotify.skips) this.introAge = 99; // the song keys do not work here
    this.menu = false;
    this.settings = false;
    this.menuItem = 0;
    this.started = true;
    this.paused = false;
    this.toastAge = 0;
    this.updateCursor();
  }

  // The key hints cover the first seconds of the ride. Any key or click sends them away.
  hinting() { return this.introAge < HINTS.until; }
  skipHints() { if (this.hinting()) this.introAge = HINTS.until; }

  changeSetting(id, delta, cycle) {
    const limit = { speed: SPEEDS.length - 1, fx: EFFECTS.length - 1, words: 1, shift: SHIFT.to - SHIFT.from }[id];
    const v = this[id] + delta;
    this[id] = cycle && v > limit ? 0 : clampi(v, limit);
    this.spotify.shift = this.shift + SHIFT.from;
    this.saveSettings();
  }

  activate(dir) {
    const { id } = this.menuRows()[this.menuItem] || {};
    if (id === 'speed' || id === 'fx' || id === 'words' || id === 'shift') this.changeSetting(id, dir || 1, !dir);
    else if (dir) return;
    else if (id === 'ride') this.startRide();
    else if (id === 'connect' || id === 'leave') this.spotify.activate();
    else if (id === 'link') this.linking.show();
    else if (id === 'paste') this.paste();
    else if (id === 'settings') { this.settings = true; this.menuItem = 0; }
    else if (id === 'back') this.leaveSettings();
  }

  // Everything about pasted playlists is loaded when somebody asks for it.
  async paste() {
    try {
      const { PasteWindow } = await import('./player.js');
      this.pasting ||= new PasteWindow(this.spotify, () => this.startRide());
      if (!document.querySelector('dialog[open]')) this.pasting.show();
    } catch (err) {
      console.warn(err);
      this.hud.say('This did not load. Please try again');
    }
  }

  leaveSettings() {
    this.settings = false;
    this.menuItem = this.menuRows().findIndex((row) => row.id === 'settings');
  }

  // Measured on the canvas itself, so a tap always meets what is drawn there. A finger may also land between two rows.
  hitTest({ clientX, clientY, pointerType }) {
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return { row: -1, dir: 0 };
    const scale = Math.min(height / 1024, width / 900);
    const x = (clientX - left - width * 0.082) / scale;
    const y = (clientY - top - height * 0.5) / scale + 512;
    const pitch = this.settings ? 78 : 80;
    const first = this.settings ? 294 : 546;
    const row = Math.floor((y - first) / pitch + 0.5);
    const maxW = this.settings ? 760 : 590;
    const rows = this.menuRows();
    const minX = -36;
    if (x < minX || x > maxW || Math.abs(y - first - row * pitch) > (pointerType === 'touch' ? pitch / 2 : 34) || row < 0 || row >= rows.length) {
      return { row: -1, dir: 0 };
    }
    const dir = (rows[row].arrows && x > 520) ? (x < 638 ? -1 : 1) : 0;
    return { row, dir };
  }

  bindInputs() {
    window.addEventListener('resize', () => this.resize());
    // The address bar of a phone slides away without a resize of the window.
    new ResizeObserver(() => this.resize()).observe(this.canvas);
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
      const { row } = this.hitTest(e);
      this.canvas.style.cursor = row >= 0 ? 'pointer' : 'default';
      if (row >= 0) this.menuItem = row;
    });

    // Touch: swipe for the next or previous song, tap for the menu.
    let touch = null;
    this.canvas.addEventListener('pointerup', (e) => {
      if (!touch || e.pointerId !== touch.id) return;
      const dx = e.clientX - touch.x, dy = e.clientY - touch.y, quick = performance.now() - touch.t < 350;
      touch = null;
      if (this.menu) return;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) this.spotify.control(dx < 0 ? 'next' : 'previous');
      else if (quick && Math.hypot(dx, dy) < 12) { this.menu = true; this.menuItem = 0; this.updateCursor(); }
    });
    this.canvas.addEventListener('pointercancel', () => { touch = null; });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.menu) {
        this.skipHints();
        if (e.pointerType === 'touch') touch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
        return;
      }
      if (e.button !== 0) return;
      const { row, dir } = this.hitTest(e);
      if (row < 0) return;
      this.menuItem = row;
      this.activate(dir);
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const key = e.key;
      const repeat = e.repeat;
      if (document.querySelector('dialog[open]')) return; // typing a name or a link

      if (!repeat && (code === 'KeyF' || code === 'F11')) {
        e.preventDefault();
        this.toggleFullscreen(true);
        return;
      }

      if (this.menu) {
        const rows = this.menuRows(), limit = rows.length;
        if (code === 'ArrowUp' || code === 'ArrowDown') {
          e.preventDefault();
          this.menuItem = (this.menuItem + (code === 'ArrowUp' ? -1 : 1) + limit) % limit;
        } else if ((code === 'ArrowLeft' || code === 'ArrowRight') && (!repeat || rows[this.menuItem]?.arrows)) {
          e.preventDefault();
          this.activate(code === 'ArrowLeft' ? -1 : 1);
        } else if (!repeat && (code === 'Enter' || code === 'NumpadEnter' || code === 'Space')) {
          e.preventDefault();
          this.activate(0);
        } else if (!repeat && code === 'Escape') {
          e.preventDefault();
          if (this.settings) this.leaveSettings();
          else if (this.started && performance.now() - this._fsPauseAt > 250) this.startRide();
        }
        return;
      }

      // In-ride controls
      if (repeat) return;
      this.skipHints();

      if (code === 'Escape') {
        this.menu = true;
        this.menuItem = 0;
        this.updateCursor();
      } else if (code === 'ArrowRight' || code === 'ArrowLeft') {
        e.preventDefault();
        this.spotify.control(code === 'ArrowRight' ? 'next' : 'previous');
      } else if (code === 'Space') {
        e.preventDefault();
        this.spotify.control('toggle');
      } else if (code === 'Equal' || code === 'NumpadAdd' || key === '+') {
        this.changeSetting('speed', 1, false);
      } else if (code === 'Minus' || code === 'NumpadSubtract' || key === '-') {
        this.changeSetting('speed', -1, false);
      } else if (key === '0') {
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

  drawStop(stop, slot) {
    return this.worlds.render(stop.gpu, slot, { progress: Math.min(1, stop.p), time: this.elapsed, beat: this.beat(stop), fx: this.fx * 0.5 });
  }

  drawScene(w, h) {
    const gl = this.gl;
    const turn = this.turn;
    const from = turn ? turn.from : this.stops[this.at];
    const to = turn?.to;
    const slotA = turn ? this.slotOf(turn, 0) : from.slot || 0;
    const px = Math.max(1, Math.round(h / (this.tier > 1 ? 216 : 270)));
    this.worlds.resize(Math.max(4, Math.round(w / px) * 2), Math.max(4, Math.round(h / px) * 2), this.tier > 0 ? 0 : 4);
    this.drawStop(from, slotA);
    if (to) this.drawStop(to, 1 - slotA);
    const rows = this.menuRows();
    if (this.menu) { this.menuItem = Math.min(this.menuItem, rows.length - 1); this.hud.rows(rows); }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.bindVertexArray(this.vao);
    const { program, locs: u } = this.show;
    gl.useProgram(program);
    const bind = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };
    bind(12, this.menuTex);
    this.hud.upload(13);
    bind(11, this.hints);
    gl.uniform1i(u.hints, 11);
    gl.uniform1f(u.keys, this.spotify.skips ? 1 : 0);
    gl.uniform1i(u.menuTex, 12);
    gl.uniform1i(u.ui, 13);
    bind(14, this.worlds.targets[slotA].t);
    bind(15, this.worlds.targets[1 - slotA].t);
    gl.uniform1i(u.worldA, 14);
    gl.uniform1i(u.worldB, 15);
    gl.uniform2f(u.worldRes, this.worlds.w, this.worlds.h);
    gl.uniform1f(u.dissolve, turn ? Math.max(0.0001, ease(turn.t)) : 0);
    gl.uniform1f(u.worldFx, 0.45 + 0.275 * this.fx);
    gl.uniform1f(u.worldSeed, turn ? (turn.seed ||= Math.random() * 50 + 1) : 0);
    const mist = (to || from).recipe.palette.low;
    gl.uniform3f(u.mistCol, ((mist >> 16) & 255) / 340, ((mist >> 8) & 255) / 340, (mist & 255) / 340);
    gl.uniform4f(u.menuState, this.menu ? (this.settings ? 2 : 1) : 0, this.menuItem, rows.length, rows[0].off ? 0.55 : 1);
    const scale = Math.min(h / 1024, w / 900);
    gl.uniform2f(u.viewport, w, h);
    gl.uniform2f(u.menuSize, w / scale, h / scale);
    gl.uniform1f(u.started, this.started ? 1 : 0);
    gl.uniform1f(u.uiTime, performance.now() * 0.001 - this.startWall);
    gl.uniform1f(u.effects, this.fx * 0.5);
    const intro = this.menu ? 0 : ease(this.introAge / 0.7) * (1 - ease((this.introAge - HINTS.until) / HINTS.fade));
    gl.uniform1f(u.intro, intro);
    const showToast = !this.menu && !this.hinting() && this.announced && !this.announced.song && this.toastAge < 7.5;
    gl.uniform3f(u.toast, showToast ? 0 : -1, this.toastAge, this.hud.width);
    gl.uniform1f(u.uiScale, Math.min(h / 1024, w / 1240));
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
    this.worlds.safe = this.fx < 2 || this.calm.matches;

    if (!this.menu) { this.rideAge += dt; this.introAge += dt; }
    // Before the ride, random worlds drift by behind the start page.
    if (!this.started && !this.song && !this.turn && !this.goal && (this.preview += dt) > PREVIEW_SECONDS) this.go(this.coming(), DISSOLVE.auto);
    if (!this.started) this.here.p = Math.min(0.9, this.here.p + (dt * 0.4) / WORLD_SECONDS);
    const moving = !this.paused && !this.menu && !this.spotify.halted;
    if (moving) {
      const ramp = 0.25 + 0.75 * ease(this.rideAge / 3); // pull away gently
      const rate = SPEEDS[this.speed] * ramp;
      const go = (s) => {
        // Glide to a halt instead of stopping dead if the next stop is still on its way.
        const room = 1 - s.p;
        s.p += Math.min((dt * rate) / WORLD_SECONDS, room * Math.min(1, dt * 1.5));
      };
      if (this.turn) go(this.turn.from);
      go(this.here);
      if (this.toastAge < 20 && !this.hinting()) this.toastAge += dt;
      const here = this.stops[this.at];
      if (!this.turn && !this.goal && (1 - here.p) * WORLD_SECONDS <= (DISSOLVE.auto + 0.8) * rate) {
        this.go(this.coming(), Math.max(DISSOLVE.skip, DISSOLVE.auto / Math.max(1, rate / 2)));
      }
    }
    if (!this.menu && this.announced !== this.here) this.toastFor(this.here);
    this.follow();
    this.travel(dt);
    const waiting = this.spotify.hold && performance.now() - this.early < 6000;
    this.hud.chip.classList.toggle('on', !this.menu && !this.hinting() && (waiting || (this.songToast() && (this.spotify.halted || this.toastAge < 6.6))));
    const song = this.spotify.hold ? null : this.spotify.now?.track;
    if (this.words && this.started) this.lyrics.load(song?.id || null, this.spotify.words);
    this.lyrics.update(this.spotify.position(), !!this.words && !this.menu && !this.hinting() && !!song);

    this.resize();
    if (this.canvas.width > 0 && this.canvas.height > 0) this.drawScene(this.canvas.width, this.canvas.height);
  }
}

const app = new NightRide();
app.calm = window.matchMedia('(prefers-reduced-motion: reduce)');
app.init();
