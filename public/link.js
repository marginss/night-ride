// The small window for following a ListenBrainz or Last.fm account.
import { SERVICES } from './spotify.js';
import { drawText, textWidth, GOLD } from './hud.js';

const GUIDE = {
  listenbrainz: [
    ['Create a free account at ', ['listenbrainz.org', 'https://listenbrainz.org/login/'], '.'],
    ['Install ', ['Web Scrobbler', 'https://github.com/web-scrobbler/web-scrobbler#installation'], ' in your browser or ', ['Pano Scrobbler', 'https://play.google.com/store/apps/details?id=com.arn.scrobble'], ' on Android and connect it to ListenBrainz. ', ['Other players', 'https://listenbrainz.org/add-data/'], ' work too. The Spotify connection of ListenBrainz itself is too slow for the ride.'],
    ['Enter your ListenBrainz username here and play a song.'],
  ],
  lastfm: [
    ['Create an account at ', ['last.fm', 'https://www.last.fm/join'], '.'],
    [['Connect Spotify there', 'https://www.last.fm/settings/applications'], ', or ', ['add another player', 'https://www.last.fm/about/trackmymusic'], '.'],
    ['Enter your Last.fm username here and play a song.'],
  ],
};
const PROBLEMS = {
  unknown: 'No listener with this name, or their listening is private.',
  busy: 'Too many requests right now. Please try again in a minute.',
  error: 'The service did not answer. Please try again.',
};

function label(canvas, text, px, color) {
  const dpr = Math.max(1, Math.round(window.devicePixelRatio || 1)), size = px * dpr;
  canvas.width = textWidth(text, size) + size; canvas.height = 9 * size;
  canvas.style.width = `${canvas.width / dpr}px`;
  drawText(canvas.getContext('2d'), 0, 4 * size, text, size, { color });
}

export class LinkWindow {
  constructor(player, onDone) {
    this.player = player;
    this.onDone = onDone;
    this.box = document.getElementById('link');
    const find = (sel) => this.box.querySelector(sel);
    this.title = find('h2 canvas'); this.tabs = find('.tabs'); this.steps = find('ol'); this.input = find('input'); this.problem = find('.problem'); this.go = find('button.go');
    label(this.go.querySelector('canvas'), 'Connect', 2);
    label(find('button.close canvas'), 'Cancel', 2);
    find('button.close').addEventListener('click', () => this.box.close());
    find('form').addEventListener('submit', (e) => { e.preventDefault(); this.connect(); });
    this.box.addEventListener('click', (e) => { if (e.target === this.box) this.box.close(); });
  }

  get open() { return this.box.open; }

  show() {
    const list = this.player.bridges;
    if (!list.length) return;
    this.tabs.replaceChildren(...(list.length > 1 ? list : []).map((id) => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.id = id; b.textContent = SERVICES[id];
      b.addEventListener('click', () => { this.pick(id); this.input.focus(); });
      return b;
    }));
    this.pick(list.includes(this.service) ? this.service : list[0]);
    this.box.showModal();
    this.input.focus();
  }

  pick(id) {
    this.service = id;
    label(this.title, `Ride with ${SERVICES[id]}`, 3, GOLD);
    this.box.setAttribute('aria-label', `Ride with ${SERVICES[id]}`);
    for (const b of this.tabs.children) b.setAttribute('aria-pressed', String(b.dataset.id === id));
    this.steps.replaceChildren(...GUIDE[id].map((parts) => {
      const li = document.createElement('li');
      for (const part of parts) {
        if (typeof part === 'string') { li.append(part); continue; }
        const a = document.createElement('a');
        [a.textContent, a.href] = part; a.target = '_blank'; a.rel = 'noopener noreferrer';
        li.append(a);
      }
      return li;
    }));
    this.input.placeholder = `${SERVICES[id]} username`;
    this.input.setAttribute('aria-label', this.input.placeholder);
    this.problem.textContent = '';
  }

  async connect() {
    const user = this.input.value.trim();
    if (!user || this.busy) return;
    this.busy = this.go.disabled = true;
    this.problem.textContent = '';
    const result = await this.player.link(this.service, user);
    this.busy = this.go.disabled = false;
    if (result !== 'ok') { this.problem.textContent = PROBLEMS[result] || PROBLEMS.error; return; }
    this.box.close();
    this.onDone();
  }
}
