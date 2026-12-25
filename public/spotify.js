// Follows what the listener plays, on Spotify itself, through ListenBrainz or Last.fm, or in the page's own player.
// All tokens stay on the server.

const API = 'api/';

export const SERVICES = { listenbrainz: 'ListenBrainz', lastfm: 'Last.fm' };

// How long a new song may keep the old scene on screen: until a first guess is good enough, and at the very most.
const GUESS = 6000, PATIENCE = 20_000;

// ListenBrainz allows 30 questions in 10 seconds from one address, which has to do for several tabs.
const EVERY = 2000, QUIET = 10_000, SPARE = 8;
// Seconds until a scrobbler has told ListenBrainz about a new song. An estimate from how Web Scrobbler and Pano Scrobbler work.
const LATE = { listenbrainz: 2 };

const pause = (d) => Math.max(1.5, Math.min(120, Number(d.retryAfter) || 5)) * 1000;

export class SpotifyLink {
  constructor(onChange, onNote) {
    this.onChange = onChange;
    this.onNote = onNote;
    this.configured = false;
    this.connected = false;
    this.bridge = null; // the tracker in use instead of a Spotify login
    this.deck = null; // the player for a pasted link, see player.js
    this.early = null; // what the server said about the next song in it: { id, answer, whole }
    this.bridges = [];
    this.shift = 0; // seconds a tracker notices songs too late
    this.busy = false;
    this.known = false;
    this.checked = false; // asked the server at least once
    this.now = null;
    this.halted = false; // paused on Spotify
    this.haltedAt = 0;
    this.held = null; // paused by the listener here: { since, quiet, sent }
    this.expect = null; // what we just asked Spotify to do
    this.at = 0;
    this.hold = null; // a new song the server is still reading
    this.fails = 0;
    this.settled = true; // the server has said everything about this song
    this.reading = null; // the song it is still working on: { id, since }
    this.sent = []; // when the last minute's questions were asked
    this.trip = Infinity; // the quickest answer so far, half of it is the way back
    this.next = 0; // when to ask ListenBrainz again
    this.rest = 0; // it does not answer us, the server has to look until then
    this.mute = 0; // our server needs a break until then
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(this.timer); else this.refresh(); });
    window.addEventListener('focus', () => this.refresh());
    // Came back from Spotify's page with the browser's back button.
    window.addEventListener('pageshow', (e) => { if (e.persisted) { this.busy = false; this.session(); } });
  }

  async start() {
    const url = new URL(location.href), back = url.searchParams.get('spotify');
    if (back) {
      url.searchParams.delete('spotify');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
    await this.session();
    const notes = {
      connected: this.connected ? 'Spotify connected' : null,
      denied: 'Spotify connection cancelled',
      not_allowed: 'This Spotify account is not on the guest list yet',
      error: 'Spotify did not answer. Please try again',
    };
    if (back) this.onNote(notes[back] || notes.error);
  }

  async session() {
    try {
      const r = await fetch(`${API}session`, { headers: { Accept: 'application/json' }, cache: 'no-store' });
      if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) throw new Error();
      const s = await r.json();
      this.known = true; this.configured = !!s.configured;
      this.bridges = (s.bridges || []).filter((id) => SERVICES[id]);
      if (!this.deck) { this.connected = !!s.connected; this.bridge = SERVICES[s.bridge] ? s.bridge : null; this.name = s.name; this.heard = this.told = this.turned = null; this.next = this.rest = this.mute = this.odd = this.silent = 0; }
    } catch (_) { this.known = false; this.connected = !!this.deck; }
    this.checked = true;
    this.onChange('session');
    this.schedule(50);
  }

  get service() { return this.deck?.name || SERVICES[this.bridge] || 'Spotify'; }
  // Named beside the song, unless Spotify's own sign stands there.
  get via() { return this.deck ? this.deck.via : this.bridge ? this.service : null; }
  // Can the arrow keys change the song?
  get skips() { return this.deck ? this.deck.skips : !this.bridge; }

  // From now on the ride follows this player.
  insert(deck) {
    this.asking?.abort();
    this.deck?.close();
    this.deck = deck;
    this.connected = true;
    this.bridge = this.held = this.expect = this.early = null;
    this.set(null);
    deck.tell = (what, text) => {
      if (what === 'song') this.turn();
      else if (what === 'state') this.halt(deck.paused);
      else if (what === 'note' || what === 'skipped') this.onNote(text, what === 'skipped');
      else if (what === 'end') this.eject(text);
    };
    this.onChange('session');
    if (deck.item) this.turn();
  }

  // Takes the player away and goes back to whatever was connected before.
  async eject(note) {
    if (!this.deck) return;
    this.asking?.abort();
    clearTimeout(this.preparing);
    this.deck.close();
    this.deck = this.early = null;
    this.connected = false;
    this.set(null);
    await this.session();
    if (note) this.onNote(note);
  }

  // The player went on to another song.
  turn() {
    const now = performance.now(), quick = now - this.turnedAt < 1500;
    this.turnedAt = now;
    this.asking?.abort();
    this.halt(this.deck.paused);
    this.settled = false; this.finished = this.reading = null; this.fails = 0;
    this.hold = { id: null, since: now };
    // Someone running through the list does not need a world for every song.
    this.schedule(quick ? 600 : 0);
    clearTimeout(this.preparing);
    this.preparing = setTimeout(() => this.prepare(8), 3000);
  }

  // Has the next song of the list read while this one plays.
  async prepare(tries) {
    const { deck } = this, id = deck?.next;
    if (!id || id === deck.item?.id || tries < 1) return;
    if (this.early?.id !== id || !this.early.whole) {
      try {
        const r = document.hidden ? null : await fetch(`${API}song?${new URLSearchParams({ from: deck.item.from, id, ahead: '1' })}`, { headers: { Accept: 'application/json', 'X-Night-Ride': '1' }, cache: 'no-store' });
        if (r?.ok && this.deck === deck && deck.next === id) {
          const answer = await r.json(), more = answer.pending || answer.more;
          if (!answer.track) return;
          this.early = { id, answer, whole: !more && !!answer.vibe?.focus };
          if (!more) { this.onChange('ahead', answer); return; }
        }
      } catch (_) { /* it can also be read when it plays */ }
    } else return;
    if (this.deck !== deck) return;
    clearTimeout(this.preparing);
    this.preparing = setTimeout(() => this.prepare(tries - 1), document.hidden ? 15_000 : 4000);
  }

  // How the server finds the words of the current song.
  get words() {
    return this.deck?.item ? new URLSearchParams({ ...this.deck.item, seconds: Math.round(this.deck.seconds) }).toString() : new URLSearchParams({ id: this.now?.track.id || '' }).toString();
  }

  // -> 'ok' | 'unknown' | 'busy' | 'error'
  async link(service, user) {
    try {
      const r = await fetch(`${API}link?${new URLSearchParams({ with: service, user })}`, { method: 'POST', headers: { 'X-Night-Ride': '1' } });
      if (r.status === 429) return 'busy';
      const { result = 'error' } = await r.json();
      if (result !== 'ok') return result;
      this.held = null;
      await this.session();
      return this.connected ? 'ok' : 'error';
    } catch (_) { return 'error'; }
  }

  // ListenBrainz can be asked from here, so the server only has to look when the song changes.
  get direct() { return this.bridge === 'listenbrainz' && performance.now() >= this.rest; }

  // Asks ListenBrainz what is playing. -> 'new' | 'same' | null when there was no answer
  async hear() {
    const sent = performance.now();
    this.next = sent + EVERY;
    try {
      const r = await fetch(`https://api.listenbrainz.org/1/user/${encodeURIComponent(this.name)}/playing-now`, { cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000) });
      const reset = Math.min(60, Number(r.headers.get('x-ratelimit-reset-in')) || 10) * 1000;
      if (!r.ok) throw reset;
      const m = (await r.json()).payload?.listens?.[0]?.track_metadata, heard = m ? `${m.artist_name}|${m.track_name}` : '';
      const now = performance.now(), mid = (sent + now) / 2, fresh = heard !== this.heard;
      if (fresh) {
        // The song began between the last two answers.
        if (this.heard !== null) this.turned = { title: this.title(m), at: mid - this.mid < 6000 ? (mid + this.mid) / 2 : mid };
        this.heard = heard; this.hears = this.title(m); this.odd = 0; this.changed = now;
      }
      this.mid = mid; this.misses = 0;
      if (!heard && now - this.changed > 180_000) this.next = sent + QUIET;
      // Many listeners play something ListenBrainz learns about far too late, or not at all.
      if (heard) this.silent = Infinity;
      else if (now > (this.silent ||= now + 20_000)) { this.silent = Infinity; this.onNote('ListenBrainz reports no song. Web Scrobbler tells it at once'); }
      const left = r.headers.get('x-ratelimit-remaining');
      if (left !== null && Number(left) < SPARE) this.next = Math.max(this.next, now + reset);
      return fresh ? 'new' : 'same';
    } catch (err) {
      this.misses = (this.misses || 0) + 1;
      this.rest = performance.now() + Math.min(300_000, (typeof err === 'number' ? err : 10_000) * 2 ** (this.misses - 1));
      return null;
    }
  }

  title(m) { return String(m?.track_name || '').trim().slice(0, 300); }

  // Does the server know what ListenBrainz says? If not, it gets asked right away, then less and less often.
  agreed() { return performance.now() - this.asked < (this.hears === this.told ? 60_000 : this.odd ? Math.min(15_000, 1000 * 2 ** this.odd) : 0); }

  async unchanged() {
    if (!this.direct || this.fresh) return false;
    if (performance.now() < this.mute) return true;
    if (this.hold || !this.settled) {
      // The server is still reading. Listen for a skip meanwhile, without making it wait.
      if (performance.now() >= this.next) this.hear().then((news) => { if (news === 'new' && this.hears !== this.told) this.refresh(); });
      return false;
    }
    if (performance.now() < this.next) return true;
    if (!(await this.hear())) return false;
    if (this.agreed()) return true;
    this.fresh = true;
    return false;
  }

  async activate() {
    if (this.busy) return;
    if (this.deck) return this.eject();
    if (!this.known) { this.busy = true; await this.session(); this.busy = false; this.onChange('session'); if (!this.known) { this.onNote('Spotify is not reachable right now'); return; } }
    if (!this.configured) { this.onNote('Spotify is coming soon'); return; }
    if (!this.connected) { this.busy = true; this.onChange('session'); location.assign(`${API}spotify/login`); return; }
    this.busy = true;
    try {
      const r = await fetch(`${API}spotify/disconnect`, { method: 'POST', headers: { 'X-Night-Ride': '1' } });
      if (!r.ok) throw new Error();
      const { service } = this;
      this.connected = false; this.bridge = null; this.held = null; this.set(null); this.onNote(`${service} disconnected`);
    } catch (_) { this.onNote('Could not disconnect. Please try again'); }
    this.busy = false; this.onChange('session');
  }

  schedule(ms) {
    clearTimeout(this.timer);
    if (!this.connected || document.hidden || (this.deck && this.finished === this.deck.item)) return;
    const now = performance.now();
    if (this.direct) ms = Math.min(ms, Math.max(50, this.next - now, this.mute - now));
    this.timer = setTimeout(() => this.poll(), ms);
  }

  // Quick questions while a song is being read. The server allows 90 a minute from one address, which has to do for two tabs.
  soon(ms) { return this.sent.length < 24 ? ms : 3000; }

  // Milliseconds until the song should be over.
  left() { return this.now?.track.durationMs && !this.halted ? this.now.track.durationMs - (performance.now() - this.at) : Infinity; }

  // Back from the Spotify window: ask for the song right away.
  refresh() {
    this.fresh = true;
    this.schedule(50);
  }

  async poll() {
    const { deck } = this, item = deck?.item;
    if (this.polling || (deck && !item)) return;
    this.polling = true;
    // The player can be on another song by the time an answer comes.
    const turned = () => this.deck !== deck || deck?.item !== item;
    let wait = 5, fresh = false;
    try {
      if (await this.unchanged()) { this.polling = false; this.schedule(Math.max(50, this.next - performance.now(), this.mute - performance.now())); return; }
      this.asked = performance.now(); this.odd++;
      this.sent = [...this.sent.filter((at) => this.asked - at < 60_000), this.asked];
      // Cleared before asking, because a skip can be heard while the answer is on its way.
      fresh = this.fresh; this.fresh = false;
      const sent = this.asked;
      let d = deck && this.early?.id === item.id && this.early.whole ? this.early.answer : null;
      if (!d) {
        this.asking = new AbortController();
        const r = await fetch(deck ? `${API}song?${new URLSearchParams(item)}` : `${API}now${fresh ? '?fresh=1' : ''}`, { headers: { Accept: 'application/json', ...(deck ? { 'X-Night-Ride': '1' } : {}) }, cache: 'no-store', signal: this.asking.signal });
        if (r.status === 401) { this.dropped(); return; }
        if (!r.ok) { wait = Number(r.headers.get('retry-after')) || 0; throw new Error(); }
        d = await r.json();
      }
      if (turned()) { this.polling = false; this.schedule(0); return; }
      const got = performance.now();
      if (deck && !d.track) d = this.unknown();
      if (d.connected === false) { this.dropped(); return; }
      this.playing = !!d.playing;
      this.told = d.playing && d.track ? d.track.title : '';
      if (!d.track || !(d.pending || d.more)) this.reading = null;
      else if (this.reading?.id !== d.track.id) this.reading = { id: d.track.id, since: got };
      this.settled = !this.reading || got - this.reading.since > PATIENCE;
      if (this.held) {
        const h = this.held, other = d.track && this.now && d.track.id !== this.now.track.id;
        if (!d.playing) { h.quiet = true; h.loud = 0; } else h.loud ||= performance.now();
        // Let go only when the music was really silent and plays again, started from somewhere else.
        const back = d.playing && (h.quiet ? performance.now() - h.loud > 2500 && performance.now() - h.since > 6000 : other && h.sent && performance.now() - h.since > 6000);
        if (!back) { this.fails = 0; this.polling = false; this.schedule(pause(d)); return; }
        this.held = null;
      }
      const e = this.expect, soon = e && performance.now() < e.until;
      // Spotify may still report the old state for a second after a command.
      if (soon && ((e.leaving && d.track?.id === e.leaving) || d.playing !== e.playing)) { this.fails = 0; this.fresh = true; this.polling = false; this.schedule(700); return; }
      this.expect = null;
      this.fails = 0; wait = Math.max(1.5, Math.min(120, Number(d.retryAfter) || 5));
      if (wait > 60 && !d.track) this.onNote(`${this.service} needs a break. Songs return in ${Math.ceil(wait / 60)} min`);
      // The player itself says when it is paused.
      if (deck) this.halt(deck.paused);
      // Paused: stay where we are for a while before drifting on through random worlds.
      else if (!d.playing && d.track && d.track.id === this.now?.track.id) {
        if (!this.halted) { this.halt(true); if (!this.bridge) this.at = this.haltedAt - d.track.progressMs; }
        if (performance.now() - this.haltedAt < 90_000) { this.polling = false; this.schedule(wait * 1000); return; }
      } else if (d.playing) this.halt(false);
      // Trackers only name the song, so its time is counted from the moment it appeared.
      const same = this.bridge && d.track && d.track.id === this.now?.track?.id, again = same && !this.halted && (performance.now() - this.at - d.track.progressMs) > 30_000;
      if (d.track && !deck && (!same || again)) {
        // Small differences are measuring noise: drift towards them, so lyrics do not jump.
        // The server may wait for the song before it answers, so a slow answer does not mean a slow way back.
        this.trip = Math.min(this.trip, got - sent);
        const { turned } = this, heard = this.bridge && turned?.title === d.track.title && got - turned.at < 15_000 ? turned.at : Infinity;
        const at = Math.min(got - this.trip / 2 - (d.track.progressMs || 0), heard), off = at - this.at;
        this.at = this.now?.track?.id === d.track.id && Math.abs(off) < 700 ? this.at + off * 0.35 : at;
      }
      // The server is still reading this song. Give it a moment rather than show a wrong world.
      if (d.pending && d.playing && d.track && d.track.id !== this.now?.track?.id) {
        if (this.hold?.id !== d.track.id) { this.hold = { id: d.track.id, since: got }; this.onChange('next', d.track); }
        const held = got - this.hold.since;
        const again = this.soon(held < GUESS ? 700 : 2000);
        if (held < (d.vibe ? GUESS : PATIENCE)) { this.polling = false; this.schedule(held < GUESS ? Math.min(again, Math.max(700, GUESS - held)) : again); return; }
      }
      this.set(d.playing && d.track ? d : null);
      // Ask again right as the song should end, so the next world arrives with the next song.
      const left = d.playing && !deck ? this.left() + 400 : Infinity;
      if (left < wait * 1000) { wait = left > 400 ? Math.max(1, left / 1000) : 1.5; this.fresh = !this.bridge; }
      // The first scene is here, the others follow in a moment.
      if (!this.settled) wait = Math.min(wait, this.soon(1000) / 1000);
      else if (deck && !d.pending && !d.more && wait >= 60) this.finished = item;
    } catch (_) {
      if (turned()) { this.polling = false; this.schedule(0); return; }
      this.fails++; this.fresh ||= fresh;
      wait = Math.max(wait, Math.min(120, 5 * 2 ** this.fails));
      this.mute = performance.now() + wait * 1000;
      if (deck) { if (this.hold) this.set(this.unknown()); }
      else if (this.fails > 3 && !this.held) this.set(null);
    } finally { this.polling = false; }
    this.schedule(wait * 1000);
  }

  // A song our server knows nothing about still gets a world of its own.
  unknown() { return { connected: true, playing: true, track: { id: `${this.deck.item.from}-${this.deck.item.id}`, ...this.deck.guess() }, vibe: null, retryAfter: 60 }; }

  // The login expired or was revoked on Spotify's side.
  dropped() {
    if (this.busy || !this.connected) return; // signing out on purpose
    clearTimeout(this.timer);
    this.connected = false;
    this.held = null;
    this.set(null);
    this.onNote(`${this.service} signed out. Connect again to ride on`);
    this.bridge = null;
    this.onChange('session');
  }

  // next, previous, or toggle between pause and play.
  async control(what) {
    if (!this.connected || this.steering || performance.now() - (this.steered || 0) < 250) return;
    if (this.deck) {
      this.steered = performance.now();
      const note = this.deck.control(what);
      if (note) this.onNote(note);
      return;
    }
    if (this.bridge) {
      // A tracker only listens. The ride itself can still wait.
      if (what !== 'toggle') { this.onNote('Skip songs in your music player'); return; }
      if (!this.now) return;
      this.steered = performance.now();
      const stop = !this.halted;
      this.held = stop ? { since: performance.now(), quiet: false, sent: true } : null;
      this.halt(stop);
      return;
    }
    this.steering = true;
    this.steered = performance.now();
    const action = what !== 'toggle' ? what : (this.halted ? 'resume' : this.now || this.playing ? 'pause' : 'resume'), id = this.now?.track.id;
    // The key decides, not the answer from Spotify, which can be late or missing.
    this.held = action === 'pause' ? { since: performance.now(), quiet: false, sent: false } : null;
    this.halt(action === 'pause');
    this.expect = { playing: action !== 'pause', leaving: what === 'toggle' ? null : id, until: performance.now() + 5000 };
    let result = 'error';
    try {
      const r = await fetch(`${API}spotify/control?do=${action}`, { method: 'POST', headers: { 'X-Night-Ride': '1' } });
      if (r.status === 401) { this.dropped(); return; }
      ({ result = 'busy' } = await r.json());
      if (result === 'ok' && this.held) this.held.sent = true;
    } catch (_) { /* reported below */ } finally { this.steering = false; }
    if (result !== 'ok') {
      this.expect = null;
      const notes = {
        scope: 'Disconnect and connect Spotify again to use the keys', premium: 'Skipping and pausing needs Spotify Premium',
        device: 'Open Spotify and play something first', busy: 'Spotify needs a short break', error: 'Spotify did not answer',
      };
      if (notes[result]) this.onNote(notes[result]);
    }
    this.fresh = true;
    this.schedule(350);
  }

  // A paused song keeps its place: the scene stands still and the lyrics wait.
  halt(on) {
    if (this.halted === on) return;
    const t = performance.now();
    if (on) this.haltedAt = t; else this.at += t - this.haltedAt;
    this.halted = on;
  }

  set(now) {
    if (!this.held) this.halted = !!this.deck?.paused;
    const a = this.now?.track?.id, b = now?.track?.id;
    this.now = now;
    this.hold = null;
    if (a !== b) this.onChange('track');
    else if (b) this.onChange('vibe');
  }

  // Seconds into the song, for lights that breathe with its tempo.
  position() { return this.deck ? (this.now ? this.deck.position() : 0) : this.now ? ((this.halted ? this.haltedAt : performance.now()) - this.at) / 1000 + (this.bridge ? this.shift + (LATE[this.bridge] || 0) : 0) : 0; }
}
