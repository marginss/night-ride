// Plays a pasted YouTube or Spotify link in the company's own player. Loaded once somebody opens the dialog;
// the scripts of YouTube and Spotify only after a link was pasted. The player always stays visible and nothing covers it.
import { label, GOLD } from './hud.js';

const REMEMBER = 'night-ride-playlist';
const WAIT = 12_000; // how long a player may take to come up
const YOUTUBE = 'https://www.youtube-nocookie.com'; // the same player without cookies

export const PROBLEMS = {
  link: 'This is not a YouTube or Spotify link. Copy it from the Share button.',
  mix: 'YouTube makes this mix for you alone, so it cannot play here. Save it as a playlist first.',
  private: 'This list is private. Make a playlist that is public or unlisted.',
  page: 'Please paste the link of a playlist, an album or a single song.',
  short: 'Please open this short link first and copy the address it leads to.',
  empty: 'This playlist is empty, private or may not play outside YouTube.',
  blocked: 'This video may not play outside YouTube.',
  offline: 'The player did not load. Please check your connection or your ad blocker.',
};

// -> { from, link, … } or { problem }
export function parseLink(text) {
  const words = String(text || '').trim().slice(0, 2000);
  const uri = /^spotify:([a-z]+):([A-Za-z0-9]{22})$/.exec(words);
  if (uri) return spotifyLink(uri[1], uri[2]);
  const address = words.split(/\s+/).find((w) => /^(https?:\/\/)?([\w-]+\.)*(youtube(-nocookie)?\.com|youtu\.be|spotify\.(com|link)|spoti\.fi)(\/|$)/i.test(w));
  let url;
  try { url = new URL(/^https?:/i.test(address) ? address : `https://${address}`); } catch (_) { return { problem: 'link' }; }
  if (!address) return { problem: 'link' };
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, ''), path = url.pathname.split('/').filter(Boolean);
  if (host === 'spotify.link' || host === 'spoti.fi' || host === 'spotify.app.link') return { problem: 'short' };
  if (host === 'open.spotify.com' || host === 'play.spotify.com') {
    const at = path.findLastIndex((p) => ['playlist', 'album', 'track', 'artist', 'show', 'episode'].includes(p));
    return at < 0 ? { problem: 'page' } : spotifyLink(path[at], path[at + 1]);
  }
  const short = host === 'youtu.be';
  if (!short && !['youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) return { problem: 'link' };
  const id = (v) => (/^[\w-]{11}$/.test(v || '') ? v : null);
  const video = id(short ? path[0] : ['embed', 'shorts', 'live', 'v'].includes(path[0]) ? path[1] : url.searchParams.get('v'));
  const list = url.searchParams.get('list');
  if (list) {
    if (/^(WL|LL|LM|HL)$/.test(list)) return { problem: 'private' };
    // RDCLAK5uy_ are the public playlists of YouTube Music. Everything else with RD is made for one listener.
    if (/^(RD(?!CLAK5uy_)|UL)/.test(list)) return { problem: 'mix' };
    if (!/^[\w-]{12,80}$/.test(list)) return { problem: 'link' };
    return { from: 'youtube', list, video, link: `https://www.youtube.com/${video ? `watch?v=${video}&` : 'playlist?'}list=${list}` };
  }
  return video ? { from: 'youtube', list: null, video, link: `https://www.youtube.com/watch?v=${video}` } : { problem: 'page' };
}

function spotifyLink(kind, id) {
  if (!['playlist', 'album', 'track'].includes(kind) || !/^[A-Za-z0-9]{22}$/.test(id || '')) return { problem: 'page' };
  return { from: 'spotify', uri: `spotify:${kind}:${id}`, link: `https://open.spotify.com/${kind}/${id}` };
}

// Loads a company's script into a page. It calls the given global function when it is ready.
function script(page, src, callback) {
  return new Promise((resolve, reject) => {
    const s = page.document.createElement('script');
    const fail = () => { clearTimeout(timer); s.remove(); reject(new Error('offline')); };
    const timer = setTimeout(fail, WAIT);
    page[callback] = (api) => { clearTimeout(timer); resolve(api); };
    s.src = src; s.async = true; s.onerror = fail;
    page.document.head.append(s);
  });
}

// Turns the few times a second a player tells its position into a steady clock.
export class Clock {
  constructor() { this.at = 0; this.since = 0; this.running = false; this.rate = 1; }
  read(t = performance.now()) { return this.at + (this.running ? Math.min(2, (t - this.since) / 1000) * this.rate : 0); }
  sync(seconds, running, t = performance.now()) {
    const off = seconds - this.read(t);
    // Small differences are measuring noise.
    this.at = running && this.running && Math.abs(off) < 0.4 ? this.read(t) + off * 0.3 : seconds;
    this.since = t; this.running = running;
  }
}

class Deck {
  constructor(wanted) {
    this.wanted = wanted;
    this.item = null; // what plays now: { from, id }, a new object for every song
    this.next = null; // the id of the song after it, if the player tells
    this.paused = false;
    this.seconds = 0; // length of what plays
    this.clock = new Clock();
    this.tell = () => {}; // 'song' | 'state' | 'note' | 'skipped' | 'end'
    this.box = document.createElement('div');
    this.box.id = 'player'; this.box.className = wanted.from;
    this.box.append(document.createElement('div'));
    document.body.append(this.box);
    document.body.classList.add('playing');
    // A click into the player takes the keyboard with it. Hand it back, unless someone went there with the Tab key.
    this.key = (e) => { this.tabbed = e.key === 'Tab'; };
    window.addEventListener('keydown', this.key, true);
    this.guard = setInterval(() => {
      if (!this.tabbed && this.box.contains(document.activeElement)) { document.activeElement.blur(); window.focus(); }
    }, 300);
  }

  position() { return this.clock.read(); }

  close() {
    this.closed = true;
    this.tell = () => {};
    clearInterval(this.timer);
    clearInterval(this.guard);
    window.removeEventListener('keydown', this.key, true);
    this.box.remove();
    if (!document.getElementById('player')) document.body.classList.remove('playing');
  }

  play(id) {
    this.item = { from: this.wanted.from, id };
    this.seconds = 0;
    this.clock = new Clock();
    this.tell('song');
  }

  pause(on) {
    if (this.paused === on) return;
    this.paused = on;
    this.tell('state');
  }
}

export class YouTubeDeck extends Deck {
  name = 'YouTube';
  via = 'YouTube';
  skips = true;
  broken = new Set(); // videos that may not play on other sites
  misses = 0;
  way = 1;

  async open() {
    if (!window.YT?.Player) await script(window, 'https://www.youtube.com/iframe_api', 'onYouTubeIframeAPIReady');
    if (this.closed) return;
    const { list, video } = this.wanted;
    await new Promise((resolve, reject) => {
      const late = setTimeout(() => reject(new Error(this.answered ? 'empty' : 'offline')), WAIT);
      this.opened = () => { clearTimeout(late); resolve(); };
      this.failed = (why) => { clearTimeout(late); reject(new Error(why)); };
      this.player = new window.YT.Player(this.box.firstChild, {
        width: 356, height: 200, host: YOUTUBE,
        ...(list ? {} : { videoId: video }),
        // Without the list a single video would not start over.
        playerVars: { ...(list ? { listType: 'playlist', list } : { playlist: video }), autoplay: 1, loop: 1, playsinline: 1, fs: 0, rel: 0, origin: location.origin },
        events: {
          onReady: () => {
            this.answered = true; this.ready = performance.now();
            setTimeout(() => { if (!this.closed && !this.told && !this.paused) this.tell('note', 'Press play in the player'); }, 6000);
            this.look();
          },
          onStateChange: () => this.look(),
          onError: (e) => this.fail(e.data),
        },
      });
      this.timer = setInterval(() => this.look(), 250);
    });
  }

  // A single video that starts over is its own list of two for YouTube.
  videos() { return this.wanted.list ? this.player.getPlaylist?.() || [] : [this.wanted.video]; }

  // Compares what the player says with what we know.
  look() {
    const p = this.player;
    if (this.closed || !p?.getPlayerState) return;
    const state = p.getPlayerState(), data = p.getVideoData?.() || {}, list = this.videos(), id = data.video_id;
    // A link to one video of a list starts there.
    if (list.length && !this.begun) {
      this.begun = true;
      const from = this.wanted.list ? list.indexOf(this.wanted.video) : -1;
      if (from > 0 && id !== this.wanted.video) { p.playVideoAt(from); return; }
    }
    this.list = list;
    const at = Math.max(list.indexOf(id), 0);
    if (id && id !== this.item?.id) this.play(id);
    this.data = data;
    this.next = list.length > 1 ? list[this.beside(at, 1)] : null;
    // A video that may not play says so within a moment.
    if (id && (list.length || !this.wanted.list) && (state === 1 || performance.now() - this.ready > 3000)) this.opened();
    this.seconds = p.getDuration?.() || 0;
    // While it loads or shows an advertisement the time of the song stands still.
    const now = p.getCurrentTime?.() || 0, t = performance.now();
    if (now !== this.told) { this.told = now; this.moved = t; }
    this.clock.rate = p.getPlaybackRate?.() || 1;
    this.clock.sync(now, state === 1 && t - this.moved < 700);
    if (state === 1) { this.misses = 0; this.way = 1; }
    // The list starts over by itself, this is for the times it does not.
    if (state !== 0) this.over = 0;
    else if (t - (this.over ||= t) > 2500) { this.over = t; if (this.wanted.list) p.playVideoAt(this.beside(list.length - 1, 1)); else p.playVideo(); }
    if (t > (this.asked || 0)) this.pause(state === 2);
  }

  // The place next to this one, past everything that cannot play.
  beside(at, way) {
    const n = this.list.length;
    for (let i = 1; i <= n; i++) { const k = (at + way * i + n * i) % n; if (!this.broken.has(this.list[k])) return k; }
    return at;
  }

  fail(code) {
    if (this.closed) return;
    const p = this.player, id = p.getVideoData?.().video_id, list = this.videos();
    if (list.length < 2) {
      const why = this.wanted.list ? 'empty' : 'blocked';
      if (this.item && !this.wanted.list) this.tell('end', PROBLEMS[why]);
      this.failed(why);
      return;
    }
    this.list = list;
    const blocked = list[p.getPlaylistIndex?.()] || id;
    this.broken.add(blocked);
    if (this.broken.size >= list.length || ++this.misses > 15) { this.tell('end', 'None of these videos may play here'); this.failed('empty'); return; }
    this.tell('skipped', code === 100 ? 'This video is gone. Skipping it' : 'This video may not play here. Skipping it');
    clearTimeout(this.skipping);
    this.skipping = setTimeout(() => { if (!this.closed && this.broken.has(this.list[p.getPlaylistIndex()])) this.step(this.way); }, 1200);
  }

  step(way) {
    this.way = way;
    this.player.playVideoAt(this.beside(Math.max(this.player.getPlaylistIndex(), 0), way));
  }

  // next, previous or toggle. -> a note when that is not possible
  control(what) {
    const p = this.player;
    if (what === 'toggle') {
      this.asked = performance.now() + 700; // it reports the old state for a moment
      const stop = !this.paused && p.getPlayerState() !== 5;
      if (stop) p.pauseVideo(); else p.playVideo();
      this.pause(stop);
      return null;
    }
    if ((this.list?.length || 0) < 2) {
      if (what === 'next') return 'This is the only song';
      p.seekTo(0, true);
      return null;
    }
    this.asked = performance.now() + 700;
    this.pause(false);
    this.step(what === 'next' ? 1 : -1);
    return null;
  }

  // The names YouTube shows, for when our server has nothing better.
  guess() { return { title: this.data?.title || 'YouTube', artists: [this.data?.author || ''], url: `https://www.youtube.com/watch?v=${this.item.id}` }; }

  close() {
    super.close();
    clearTimeout(this.skipping);
    try { this.player?.destroy(); } catch (_) { /* it never came up */ }
  }
}

export class SpotifyDeck extends Deck {
  name = 'Spotify';
  via = null; // the song display already carries Spotify's sign
  skips = false;

  async open() {
    // Spotify's script runs in a small page of its own, see src/security.js.
    const frame = document.createElement('iframe');
    frame.allow = 'autoplay; encrypted-media; clipboard-write'; frame.title = 'Spotify player';
    frame.width = 356; frame.height = 152; frame.src = 'spotify-player.html';
    await new Promise((resolve) => { frame.onload = resolve; this.box.firstChild.replaceWith(frame); });
    if (this.closed) return;
    const page = frame.contentWindow, place = page.document.createElement('div');
    page.document.body.append(place);
    const api = await script(page, 'https://open.spotify.com/embed/iframe-api/v1', 'onSpotifyIframeApiReady');
    if (this.closed) return;
    await new Promise((resolve, reject) => {
      const late = setTimeout(() => reject(new Error('offline')), WAIT);
      api.createController(place, { uri: this.wanted.uri, width: 356, height: 152 }, (c) => {
        this.controller = c;
        if (this.closed) { c.destroy(); return; }
        c.addListener('ready', () => { clearTimeout(late); resolve(); });
        c.addListener('playback_started', (e) => this.begin(e.data?.playingURI));
        c.addListener('playback_update', (e) => this.update(e.data || {}));
      });
    });
  }

  begin(uri) {
    const id = /^spotify:track:([A-Za-z0-9]{22})$/.exec(uri || '')?.[1];
    if (!this.closed && id && id !== this.item?.id) this.play(id);
  }

  update({ playingURI, isPaused, isBuffering, duration, position }) {
    if (this.closed) return;
    this.begin(playingURI);
    if (!this.item) return;
    this.seconds = duration / 1000 || 0;
    this.clock.sync(position / 1000 || 0, !isPaused && !isBuffering);
    if (performance.now() > (this.asked || 0)) this.pause(Boolean(isPaused));
  }

  control(what) {
    if (what !== 'toggle') return 'Skip songs in the player';
    // Started by a script, Spotify may play previews only. So the first click belongs to the listener.
    if (!this.item) return 'Press play in the Spotify player';
    this.asked = performance.now() + 900;
    const stop = !this.paused;
    if (stop) this.controller.pause(); else this.controller.resume();
    this.clock.sync(this.clock.read(), !stop);
    this.pause(stop);
    return null;
  }

  guess() { return { title: 'Spotify', artists: [], url: `https://open.spotify.com/track/${this.item.id}` }; }

  close() {
    super.close();
    try { this.controller?.destroy(); } catch (_) { /* it never came up */ }
  }
}

const recall = () => { try { return localStorage.getItem(REMEMBER) || ''; } catch (_) { return ''; } };

// The dialog for the link, in the look of the ListenBrainz one.
export class PasteWindow {
  constructor(link, onDone) {
    this.link = link;
    this.onDone = onDone;
    this.box = document.getElementById('paste');
    const find = (sel) => this.box.querySelector(sel);
    this.input = find('input'); this.problem = find('.problem'); this.go = find('button.go');
    label(find('h2 canvas'), 'Paste a playlist', 3, GOLD);
    label(this.go.querySelector('canvas'), 'Play', 2);
    label(find('button.close canvas'), 'Cancel', 2);
    find('button.close').addEventListener('click', () => this.box.close());
    find('form').addEventListener('submit', (e) => { e.preventDefault(); this.play(); });
    this.box.addEventListener('click', (e) => { if (e.target === this.box) this.box.close(); });
    this.box.addEventListener('close', () => { if (this.loading) this.stop(); });
  }

  show() {
    this.input.value = recall();
    this.say('');
    this.box.showModal();
    this.input.select();
  }

  say(text, fine = false) { this.problem.textContent = text; this.problem.classList.toggle('fine', fine); }

  // Gives up on a player that is still loading.
  stop() {
    this.loading?.close();
    this.loading = null;
    this.go.disabled = false;
    if (this.link.deck?.closed) this.link.eject();
  }

  async play() {
    if (this.loading) return;
    const wanted = parseLink(this.input.value);
    if (wanted.problem) { this.say(PROBLEMS[wanted.problem]); return; }
    this.go.disabled = true;
    this.say('Loading the player...', true);
    this.link.deck?.close(); // two players would sing at once
    const deck = this.loading = wanted.from === 'youtube' ? new YouTubeDeck(wanted) : new SpotifyDeck(wanted);
    try {
      await deck.open();
    } catch (err) {
      if (this.loading !== deck) return;
      this.stop();
      this.say(PROBLEMS[err.message] || PROBLEMS.offline);
      return;
    }
    if (this.loading !== deck) return;
    this.loading = null;
    this.go.disabled = false;
    try { localStorage.setItem(REMEMBER, wanted.link); } catch (_) { /* no storage, no memory */ }
    this.link.insert(deck);
    this.box.close();
    this.onDone(deck);
  }
}
