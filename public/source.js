// Follows the embedded player: which song it plays, what our server knows about it, and what comes next.

// How long a new song may keep the old scene on screen: until a first guess is good enough, and at the very most.
const GUESS = 6000, PATIENCE = 20_000;

const ask = async (query, signal) => fetch(`api/song?${new URLSearchParams(query)}`, { headers: { Accept: 'application/json', 'X-Night-Ride': '1' }, cache: 'no-store', signal });

export class Source {
  constructor(onChange, onNote) {
    this.onChange = onChange; // 'player' | 'track' | 'vibe' | 'next' | 'ahead'
    this.onNote = onNote;
    this.deck = null; // the player, see player.js
    this.now = null;
    this.halted = false; // paused in the player
    this.waiting = null; // the player the menu has paused
    this.hold = null; // a new song the server is still reading: { id, since }
    this.early = null; // what the server said about the next song: { id, answer, whole }
    this.settled = true; // the server has said everything about this song
    this.reading = null; // the song it is still working on: { id, since }
    this.finished = null; // the video there is nothing more to ask about
    this.fails = 0;
    this.sent = []; // when the last minute's questions were asked
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(this.timer); else this.schedule(50); });
  }

  // From now on the ride follows this player.
  insert(deck) {
    this.clear();
    this.deck = deck;
    deck.tell = (what, text) => {
      if (what === 'song') this.turn();
      else if (what === 'state') this.halted = deck.paused;
      else if (what === 'note' || what === 'skipped') this.onNote(text, what === 'skipped');
      else if (what === 'end') this.eject(text);
    };
    this.onChange('player');
    if (deck.item) this.turn();
  }

  // Takes the player away. Without one there is no ride.
  eject(note) {
    if (!this.deck) return;
    this.clear();
    this.onChange('player');
    if (note) this.onNote(note);
  }

  clear() {
    this.asking?.abort();
    clearTimeout(this.timer);
    clearTimeout(this.preparing);
    this.deck?.close();
    this.deck = this.early = null;
    this.set(null);
  }

  // The player went on to another song.
  turn() {
    const now = performance.now();
    // Someone running through the list does not need a world for every song.
    this.from = now + (now - this.turnedAt < 1500 ? 600 : 0); // when to ask about it
    this.turnedAt = now;
    this.asking?.abort();
    this.halted = this.deck.paused;
    this.settled = false; this.finished = this.reading = null; this.fails = 0;
    this.hold = { id: null, since: now };
    const known = this.early?.id === this.deck.item.id && this.early.answer.track;
    if (known) { this.hold.id = known.id; this.onChange('next', known); }
    this.schedule(this.from - now);
    clearTimeout(this.preparing);
    this.preparing = setTimeout(() => this.prepare(8), 3000);
  }

  // Has the next song of the list read while this one plays.
  async prepare(tries) {
    const { deck } = this, id = deck?.next;
    if (!id || id === deck.item?.id || tries < 1 || (this.early?.id === id && this.early.whole)) return;
    try {
      const r = document.hidden ? null : await ask({ id, ahead: '1' });
      if (r?.ok && this.deck === deck && deck.next === id) {
        const answer = await r.json(), more = answer.pending || answer.more;
        if (!answer.track) return;
        this.early = { id, answer, whole: !more && !!answer.vibe?.focus };
        if (!more) { this.onChange('ahead', answer); return; }
      }
    } catch (_) { /* it can also be read when it plays */ }
    if (this.deck !== deck) return;
    clearTimeout(this.preparing);
    this.preparing = setTimeout(() => this.prepare(tries - 1), document.hidden ? 15_000 : 4000);
  }

  // How the server finds the words of the current song.
  get words() { return this.deck?.item ? new URLSearchParams({ id: this.deck.item.id, seconds: Math.round(this.deck.seconds) }).toString() : ''; }

  schedule(ms) {
    clearTimeout(this.timer);
    if (!this.deck?.item || document.hidden || this.finished === this.deck.item) return;
    this.timer = setTimeout(() => this.poll(), ms);
  }

  // Quick questions while a song is being read. The server allows 90 a minute from one address, which has to do for two tabs.
  soon(ms) { return this.sent.length < 24 ? ms : 3000; }

  async poll() {
    const { deck } = this, item = deck?.item;
    if (this.polling || !item) return;
    this.polling = true;
    // The player can be on another song by the time an answer comes.
    const turned = () => this.deck !== deck || deck.item !== item;
    let wait = 0;
    try {
      wait = await this.look(item, turned);
    } catch (err) {
      if (!turned()) {
        this.fails++;
        wait = Math.max((err.rest || 0) * 1000, Math.min(120, 5 * 2 ** this.fails) * 1000);
        if (this.hold) this.set(this.unknown());
      }
    }
    this.polling = false;
    this.schedule(turned() ? Math.max(0, this.from - performance.now()) : wait);
  }

  // Asks about one song. -> milliseconds until the next question
  async look(item, turned) {
    let d = this.early?.id === item.id && this.early.whole ? this.early.answer : null;
    if (!d) {
      const now = performance.now();
      this.sent = [...this.sent.filter((at) => now - at < 60_000), now];
      this.asking = new AbortController();
      // The first answer may come without scenes, so the title is there at once.
      const r = await ask({ id: item.id, ...(this.hold?.id === null ? { first: '1' } : {}) }, this.asking.signal);
      if (!r.ok) throw Object.assign(new Error('busy'), { rest: Number(r.headers.get('retry-after')) });
      d = await r.json();
    }
    if (turned()) return 0;
    if (!d.track) d = this.unknown();
    this.fails = 0;
    const got = performance.now(), busy = d.pending || d.more;
    if (!busy) this.reading = null;
    else if (this.reading?.id !== d.track.id) this.reading = { id: d.track.id, since: got };
    this.settled = !this.reading || got - this.reading.since > PATIENCE;
    // The server is still reading this song. Give it a moment rather than show a wrong world.
    if (d.pending && d.track.id !== this.now?.track.id) {
      if (this.hold?.id !== d.track.id) { this.hold = { id: d.track.id, since: got }; this.onChange('next', d.track); }
      const held = got - this.hold.since, again = this.soon(held < GUESS ? 700 : 2000);
      if (held < (d.vibe ? GUESS : PATIENCE)) return held < GUESS ? Math.min(again, Math.max(700, GUESS - held)) : again;
    }
    this.set(d);
    const wait = Math.max(1.5, Math.min(120, Number(d.retryAfter) || 5)) * 1000;
    // The first scene is here, the others follow in a moment.
    if (!this.settled) return Math.min(wait, this.soon(1000));
    if (!busy && wait >= 60_000) this.finished = item;
    return wait;
  }

  // A song our server knows nothing about still gets a world of its own.
  unknown() { return { track: { id: `video-${this.deck.item.id}`, ...this.deck.guess() }, vibe: null, retryAfter: 60 }; }

  // next, previous, or toggle between pause and play.
  control(what) {
    if (!this.deck || performance.now() - (this.steered || 0) < 250) return;
    this.steered = performance.now();
    const note = this.deck.control(what);
    if (note) this.onNote(note);
  }

  // The song waits while the menu is open. One that was paused before stays paused after it.
  wait(on) {
    const { deck } = this;
    if (on) {
      this.waiting = deck && !deck.paused ? deck : null;
      this.waiting?.halt(true);
    } else if (this.waiting) {
      if (this.waiting === deck && deck.paused) deck.halt(false);
      this.waiting = null;
    }
  }

  set(now) {
    this.halted = !!this.deck?.paused;
    const a = this.now?.track.id, b = now?.track.id;
    this.now = now;
    this.hold = null;
    if (a !== b) this.onChange('track');
    else if (b) this.onChange('vibe');
  }

  // Seconds into the song, for lights that breathe with its tempo.
  position() { return this.now && this.deck ? this.deck.position() : 0; }
}
