// Follows what the listener plays on Spotify. All tokens stay on the server.

const API = 'api/';

const pause = (d) => Math.max(1.5, Math.min(120, Number(d.retryAfter) || 5)) * 1000;

export class SpotifyLink {
  constructor(onChange, onNote) {
    this.onChange = onChange;
    this.onNote = onNote;
    this.configured = false;
    this.connected = false;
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
      this.known = true; this.configured = !!s.configured; this.connected = !!s.connected;
    } catch (_) { this.known = false; this.connected = false; }
    this.checked = true;
    this.onChange('session');
    this.schedule(50);
  }

  async activate() {
    if (this.busy) return;
    if (!this.known) { this.busy = true; await this.session(); this.busy = false; this.onChange('session'); if (!this.known) { this.onNote('Spotify is not reachable right now'); return; } }
    if (!this.configured) { this.onNote('Spotify is coming soon'); return; }
    if (!this.connected) { this.busy = true; this.onChange('session'); location.assign(`${API}spotify/login`); return; }
    this.busy = true;
    try {
      const r = await fetch(`${API}spotify/disconnect`, { method: 'POST', headers: { 'X-Night-Ride': '1' } });
      if (!r.ok) throw new Error();
      this.connected = false; this.held = null; this.set(null); this.onNote('Spotify disconnected');
    } catch (_) { this.onNote('Could not disconnect. Please try again'); }
    this.busy = false; this.onChange('session');
  }

  schedule(ms) {
    clearTimeout(this.timer);
    if (this.connected && !document.hidden) this.timer = setTimeout(() => this.poll(), ms);
  }

  // Back from the Spotify window: ask for the song right away.
  refresh() {
    this.fresh = true;
    this.schedule(50);
  }

  async poll() {
    if (this.polling) return;
    this.polling = true;
    let wait = 5;
    try {
      const sent = performance.now(), r = await fetch(`${API}now${this.fresh ? '?fresh=1' : ''}`, { headers: { Accept: 'application/json' }, cache: 'no-store' });
      if (r.status === 401) { this.dropped(); return; }
      if (!r.ok) { wait = Number(r.headers.get('retry-after')) || 0; throw new Error(); }
      const d = await r.json();
      if (d.connected === false) { this.dropped(); return; }
      this.playing = !!d.playing;
      if (this.held) {
        const h = this.held, other = d.track && this.now && d.track.id !== this.now.track.id;
        if (!d.playing) { h.quiet = true; h.loud = 0; } else h.loud ||= performance.now();
        // Let go only when the music was really silent and plays again, started from somewhere else.
        const back = d.playing && (h.quiet ? performance.now() - h.loud > 2500 && performance.now() - h.since > 6000 : other && h.sent && performance.now() - h.since > 6000);
        if (!back) { this.fails = 0; this.fresh = false; this.polling = false; this.schedule(pause(d)); return; }
        this.held = null;
      }
      const e = this.expect, soon = e && performance.now() < e.until;
      // Spotify may still report the old state for a second after a command.
      if (soon && ((e.leaving && d.track?.id === e.leaving) || d.playing !== e.playing)) { this.fails = 0; this.fresh = true; this.polling = false; this.schedule(700); return; }
      this.expect = null;
      this.fails = 0; this.fresh = false; wait = Math.max(1.5, Math.min(120, Number(d.retryAfter) || 5));
      if (wait > 60 && !d.track) this.onNote(`Spotify needs a break. Songs return in ${Math.ceil(wait / 60)} min`);
      // Paused: stay where we are for a while before drifting on through random worlds.
      if (!d.playing && d.track && d.track.id === this.now?.track.id) {
        if (!this.halted) { this.halt(true); this.at = this.haltedAt - d.track.progressMs; }
        if (performance.now() - this.haltedAt < 90_000) { this.polling = false; this.schedule(wait * 1000); return; }
      } else if (d.playing) this.halt(false);
      if (d.track) {
        // Small differences are measuring noise: drift towards them, so lyrics do not jump.
        const at = (sent + performance.now()) / 2 - (d.track.progressMs || 0), off = at - this.at;
        this.at = this.now?.track?.id === d.track.id && Math.abs(off) < 700 ? this.at + off * 0.35 : at;
      }
      // The server is still reading this song. Give it a moment rather than show a wrong world.
      if (d.pending && d.playing && d.track && d.track.id !== this.now?.track?.id) {
        if (this.hold?.id !== d.track.id) { this.hold = { id: d.track.id, since: performance.now() }; this.onChange('next', d.track); }
        if (performance.now() - this.hold.since < 12000) { this.polling = false; this.schedule(1100); return; }
      }
      // Ask again right as the song should end, so the next world arrives with the next song.
      if (d.playing && d.track?.durationMs) wait = Math.min(wait, Math.max(1.5, (d.track.durationMs - d.track.progressMs) / 1000 + 0.6));
      this.set(d.playing && d.track ? d : null);
    } catch (_) {
      this.fails++;
      wait = Math.max(wait, Math.min(120, 5 * 2 ** this.fails));
      if (this.fails > 3 && !this.held) this.set(null);
    } finally { this.polling = false; }
    this.schedule(wait * 1000);
  }

  // The login expired or was revoked on Spotify's side.
  dropped() {
    if (this.busy || !this.connected) return; // signing out on purpose
    clearTimeout(this.timer);
    this.connected = false;
    this.held = null;
    this.set(null);
    this.onChange('session');
    this.onNote('Spotify signed out. Connect again to ride on');
  }

  // next, previous, or toggle between pause and play.
  async control(what) {
    if (!this.connected || this.steering || performance.now() - (this.steered || 0) < 250) return;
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
    if (!this.held) this.halted = false;
    const a = this.now?.track?.id, b = now?.track?.id;
    this.now = now;
    this.hold = null;
    if (a !== b) this.onChange('track');
    else if (b) this.onChange('vibe');
  }

  // Seconds into the song, for lights that breathe with its tempo.
  position() { return this.now ? ((this.halted ? this.haltedAt : performance.now()) - this.at) / 1000 : 0; }
}
