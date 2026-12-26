// Shows the line being sung, in the same pixel lettering as the titles.
import { drawText, textWidth, IVORY, SILVER } from './hud.js';

const EARLY = 0.2; // seconds a line appears before it is sung

export class Lyrics {
  constructor(canvas, onMissing) {
    this.cv = canvas;
    this.onMissing = onMissing;
    this.id = null;
    this.lines = null;
    this.shown = null;
    window.addEventListener('resize', () => { this.shown = null; });
  }

  // query: how the server finds the song
  async load(id, query = '') {
    if (this.id === id) return;
    this.id = id; this.lines = null; this.shown = null;
    if (!id) return;
    try {
      const r = await fetch(`api/lyrics?${query}`, { headers: { Accept: 'application/json', 'X-Night-Ride': '1' }, cache: 'no-store' });
      if (!r.ok) throw new Error();
      const { lines } = await r.json();
      if (this.id !== id) return;
      this.lines = lines;
      if (!lines) this.onMissing(id);
    } catch (_) {
      // Try again in a moment, the server may still be looking.
      if (this.id === id) setTimeout(() => { if (this.id === id && !this.lines) this.id = null; }, 5000);
    }
  }

  update(seconds, visible) {
    let i = -1;
    if (visible && this.lines) {
      const t = seconds + EARLY;
      let lo = 0, hi = this.lines.length - 1;
      while (lo <= hi) { const m = (lo + hi) >> 1; if (this.lines[m][0] <= t) { i = m; lo = m + 1; } else hi = m - 1; }
      // A last line does not hang around forever.
      const end = this.lines[i + 1]?.[0] ?? (this.lines[i]?.[0] + 8);
      if (i >= 0 && (!this.lines[i][1] || t > Math.min(end, this.lines[i][0] + 12))) i = -1;
    }
    const key = i < 0 ? '' : `${this.id}:${i}`;
    if (key === this.shown) return;
    this.shown = key;
    this.cv.classList.toggle('on', i >= 0);
    if (i >= 0) this.draw(this.lines[i][1], this.lines[i + 1]?.[1] || '');
  }

  draw(line, next) {
    const dpr = window.devicePixelRatio || 1, W = window.innerWidth * dpr;
    const px = Math.max(2, Math.round((Math.min(window.innerHeight, window.innerWidth * 0.7) * dpr) / 230)), small = Math.max(1, Math.round(px * 0.6)), side = document.getElementById('player')?.offsetWidth || 0;
    // The words keep clear of the player, however wide the window is.
    const edge = 33.6 * Math.min(window.innerHeight / 1024, window.innerWidth / 1240) + side + 16;
    const max = Math.min(side ? W - 2 * edge * dpr - 4 * px : W * 0.86, px * 330);
    const rows = [''];
    for (const word of line.split(' ')) {
      const longer = rows[rows.length - 1] ? `${rows[rows.length - 1]} ${word}` : word;
      if (textWidth(longer, px) <= max || !rows[rows.length - 1]) rows[rows.length - 1] = longer; else rows.push(word);
    }
    const cv = this.cv, step = 13 * px;
    cv.width = Math.ceil(max + 4 * px); cv.height = rows.length * step + 14 * small;
    cv.style.width = `${cv.width / dpr}px`;
    cv.setAttribute('aria-label', line);
    const c = cv.getContext('2d'), x = cv.width / 2;
    rows.forEach((row, k) => drawText(c, x, k * step + 7 * px, row, px, { color: IVORY, center: true, max }));
    c.globalAlpha = 0.6;
    if (next) drawText(c, x, rows.length * step + 7 * small, next, small, { color: SILVER, center: true, max });
    c.globalAlpha = 1;
  }
}
