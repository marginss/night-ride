// Follows what the listener plays on Spotify. All tokens stay on the server.

const API = 'api/';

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
      this.connected = false; this.set(null); this.onNote('Spotify disconnected');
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
      this.fails = 0; this.fresh = false; wait = Math.max(1.5, Math.min(120, Number(d.retryAfter) || 5));
      if (wait > 60 && !d.track) this.onNote(`Spotify needs a break. Songs return in ${Math.ceil(wait / 60)} min`);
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
      if (this.fails > 3) this.set(null);
    } finally { this.polling = false; }
    this.schedule(wait * 1000);
  }

  // The login expired or was revoked on Spotify's side.
  dropped() {
    if (this.busy || !this.connected) return; // signing out on purpose
    clearTimeout(this.timer);
    this.connected = false;
    this.set(null);
    this.onChange('session');
    this.onNote('Spotify signed out. Connect again to ride on');
  }

  set(now) {
    const a = this.now?.track?.id, b = now?.track?.id;
    this.now = now;
    this.hold = null;
    if (a !== b) this.onChange('track');
    else if (b) this.onChange('vibe');
  }

  // Seconds into the song, for lights that breathe with its tempo.
  position() { return this.now ? (performance.now() - this.at) / 1000 : 0; }
}
