// Live pixel lettering: scene titles, the menu rows, notes and the song display.

const HEX = {
  A: '0e11111f111111', B: '1e11111e11111e', C: '0f10101010100f', D: '1e11111111111e',
  E: '1f10101e10101f', F: '1f10101e101010', G: '0f10101711110f', H: '1111111f111111',
  I: '0e04040404040e', J: '0702020212120c', K: '11121418141211', L: '1010101010101f',
  M: '111b1515111111', N: '11191513111111', O: '0e11111111110e', P: '1e11111e101010',
  Q: '0e11111115120d', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404',
  U: '1111111111110e', V: '11111111110a04', W: '1111111515150a', X: '11110a040a1111',
  Y: '11110a04040404', Z: '1f01020408101f', 0: '0e11131519110e', 1: '040c040404040e',
  2: '0e11010204081f', 3: '1e01010e01011e', 4: '02060a121f0202', 5: '1f10101e01011e',
  6: '0e10101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01010e',
  ' ': '00000000000000', "'": '04040800000000', '/': '01010204081010', '+': '0004041f040400',
  '-': '0000001f000000', '.': '00000000000606', '%': '19190204081313', '×': '00110a040a1100',
  '<': '02040810080402', '>': '08040201020408', '(': '02040808080402', ')': '08040202020408',
  ',': '00000000060408', ':': '00060600060600', ';': '00060600060408', '!': '04040404040004',
  '?': '0e110102040004', '"': '0a0a0000000000', '&': '0c12140815120d', '#': '0a0a1f0a1f0a0a',
  '*': '00150e1f0e1500', '=': '00001f001f0000', _: '0000000000001f', '[': '0e08080808080e',
  ']': '0e02020202020e', $: '040f140e051e04', '@': '0e11171517100e', '~': '00000815020000',
  '…': '00000000000015', '·': '00000004000000', Æ: '0f14141f141417', Ø: '0f13151515191e',
  ß: '0c12121c11111e', Ł: '08080a0c18080f', Đ: '0e09091d09090e', Þ: '10101e11111e10', '°': '060909060000 00'.replace(' ', ''),
  '¿': '0400040810110e', '¡': '04000404040404', '€': '07081e081e0807', '£': '0609081e08081f',
};
const FONT = new Map(Object.entries(HEX).map(([c, h]) => [c, h.match(/../g).map((b) => parseInt(b, 16))]));
// Accents sit in the two rows above a capital (or below for cedilla and ogonek).
const MARKS = { '\u0301': [2, 4], '\u0300': [8, 4], '\u0302': [4, 10], '\u0303': [13, 18], '\u0308': [10, 0], '\u030a': [4, 10], '\u030c': [10, 4], '\u0306': [17, 14], '\u0304': [14, 0], '\u0307': [4, 0], '\u030b': [9, 18] };
const BELOW = { '\u0327': [4, 8], '\u0328': [4, 6], '\u0323': [0, 4] };
const PLAIN = { '‘': "'", '’': "'", '´': "'", '`': "'", '“': '"', '”': '"', '–': '-', '—': '-', '‐': '-', '•': '·', '−': '-' };

export const IVORY = '#fff0c8', GOLD = '#ffca75', SILVER = '#c7d7e5', INK = '#0a1128';

function parse(str) {
  const out = [];
  for (const ch of String(str).toUpperCase().normalize('NFD')) {
    if (MARKS[ch] || BELOW[ch]) { if (out.length) (out[out.length - 1].m ||= []).push(ch); continue; }
    const c = PLAIN[ch] || ch;
    if (/\p{M}|\u200b|\ufe0f/u.test(c)) continue;
    out.push(FONT.has(c) ? { g: FONT.get(c), w: 6 } : { c, w: /[\u1100-\u9fff\uac00-\ud7af\uf900-\uffef]|\p{Extended_Pictographic}/u.test(c) ? 10 : 7 });
  }
  return out;
}
const span = (cells) => Math.max(0, cells.reduce((s, x) => s + x.w, 0) - 1);
export const textWidth = (str, px) => span(parse(str)) * px;

function other(ctx, ch, x, y, px, col, w) {
  // Scripts without bitmap letters: drawn small, hardened and scaled up so they still look stepped.
  const k = 2, c = document.createElement('canvas'); c.width = w * k; c.height = 10 * k;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `600 ${9 * k}px system-ui, sans-serif`; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(ch, 0, 8.4 * k, w * k);
  const d = g.getImageData(0, 0, c.width, c.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 95 ? 255 : 0; g.putImageData(d, 0, 0);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(c, x, y - px, (w * px), 10 * px);
}

// y is the vertical centre of the capitals. Returns the drawn width.
export function drawText(ctx, x, y, str, px, { color = IVORY, center = false, shadow = true, max = Infinity } = {}) {
  let cells = parse(str);
  if (span(cells) * px > max) {
    while (cells.length && (span(cells) + 6) * px > max) cells.pop();
    while (cells.length && cells[cells.length - 1].g === FONT.get(' ')) cells.pop();
    cells.push({ g: FONT.get('…'), w: 6 });
  }
  const width = span(cells) * px;
  const x0 = Math.floor(center ? x - width / 2 : x), y0 = Math.floor(y - 3.5 * px);
  const row = (bits, cx, ry, off) => { for (let k = 0; k < 5; k++) if (bits & (16 >> k)) ctx.fillRect(cx + k * px, y0 + ry * px + off, px, px); };
  for (const [off, col] of shadow ? [[px, INK], [0, color]] : [[0, color]]) {
    let cx = x0; ctx.fillStyle = col;
    for (const cell of cells) {
      if (cell.g) {
        cell.g.forEach((bits, j) => row(bits, cx, j, off));
        for (const m of cell.m || []) { const up = MARKS[m]; (up || BELOW[m]).forEach((bits, j) => row(bits, cx, up ? j - 2.5 : 7 + j, off)); }
      } else { other(ctx, cell.c, cx, y0 + off, px, col, cell.w); ctx.fillStyle = col; }
      cx += cell.w * px;
    }
  }
  return width;
}

// A line of text on a canvas of its own, for dialogs.
export function label(canvas, text, px, color) {
  const dpr = Math.max(1, Math.round(window.devicePixelRatio || 1)), size = px * dpr;
  canvas.width = textWidth(text, size) + size; canvas.height = 9 * size;
  canvas.style.width = `${canvas.width / dpr}px`;
  drawText(canvas.getContext('2d'), 0, 4 * size, text, size, { color });
}

const titleScale = (s) => { const w = span(parse(s)); return w * 5 <= 832 ? 5 : w * 4 <= 832 ? 4 : 3; };

function spotifyMark(ctx, x, y, d, dark = '#101010') {
  ctx.save(); ctx.translate(x, y); ctx.scale(d / 24, d / 24);
  ctx.fillStyle = '#1ed760'; ctx.beginPath(); ctx.arc(12, 12, 12, 0, 7); ctx.fill();
  ctx.fillStyle = dark; ctx.fill(new Path2D('M17.5 17.31c-.22.35-.68.46-1.03.24-2.82-1.72-6.37-2.11-10.55-1.16-.4.1-.8-.16-.89-.56-.09-.4.16-.8.57-.89 4.57-1.04 8.5-.59 11.66 1.34.35.22.46.68.24 1.03zm1.47-3.27c-.28.45-.87.59-1.32.31-3.23-1.98-8.15-2.56-11.97-1.4-.49.15-1.01-.13-1.16-.62-.15-.5.13-1.02.62-1.17 4.36-1.32 9.78-.68 13.49 1.59.46.28.6.87.34 1.29zm.12-3.4C15.22 8.33 8.85 8.12 5.16 9.24c-.59.18-1.22-.16-1.4-.75-.18-.59.16-1.22.75-1.4 4.24-1.29 11.29-1.04 15.74 1.6.53.32.7 1 .39 1.53-.32.53-1.01.71-1.54.42z'));
  ctx.restore();
}

export class Hud {
  constructor(gl) {
    this.gl = gl;
    this.cv = document.createElement('canvas'); this.cv.width = 1024; this.cv.height = 768;
    this.ctx = this.cv.getContext('2d', { willReadFrequently: true });
    this.dirty = true; this.width = 0; this.state = {};
    this.tex = gl.createTexture();
    this.note = document.getElementById('note');
    this.chip = document.getElementById('now');
  }

  _set(key, value) { if (this.state[key] === value) return false; this.state[key] = value; this.dirty = true; return true; }

  title(str) {
    if (!this._set('title', str)) return;
    this.ctx.clearRect(0, 0, 1024, 48);
    this.width = drawText(this.ctx, 8, 20, str, titleScale(str), { max: 832 });
  }

  // Menu rows: { text, value, arrows, mark } drawn 80 px apart.
  rows(list) {
    if (!this._set('rows', JSON.stringify(list))) return;
    const c = this.ctx; c.clearRect(0, 128, 1024, 640);
    list.forEach((row, i) => {
      const y = 168 + i * 80, w = drawText(c, 16, y, row.text, 4);
      if (row.mark) spotifyMark(c, 16 + w + 18, y - 18, 36);
      if (row.value) drawText(c, 638, y, row.value, row.value.length > 7 ? 3 : 4, { color: row.color || GOLD, center: true });
      if (row.arrows) { drawText(c, 536, y, '<', 4, { color: GOLD }); drawText(c, 720, y, '>', 4, { color: GOLD }); }
    });
  }

  upload(unit) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    if (!this.dirty) return;
    this.dirty = false;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, this.cv);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  }

  // Short message where the lyrics go, in the same plain lettering. keep: also when a song begins meanwhile.
  say(str, keep = false, ms = 5200) {
    this.kept = keep;
    const dpr = window.devicePixelRatio || 1, px = Math.max(1, Math.round((Math.min(window.innerHeight, window.innerWidth * 0.7) * dpr) / 330)), cv = this.note, w = textWidth(str, px);
    cv.width = w + px * 4; cv.height = px * 13; cv.style.width = `${cv.width / dpr}px`;
    drawText(cv.getContext('2d'), px * 2, px * 6.5, str, px);
    cv.setAttribute('aria-label', str); cv.classList.add('on');
    clearTimeout(this._note); this._note = setTimeout(() => cv.classList.remove('on'), ms);
  }

  // The song at the bottom left: cover, title and artist, linking back to Spotify.
  playing(track) {
    const a = this.chip, img = a.querySelector('img');
    if (!track || (this.track?.id === track.id && this.track.url === track.url)) return;
    if (!this.kept) this.note.classList.remove('on'); // no need to ask for a song any more
    this.track = track;
    if (/^https:\/\/(open\.spotify\.com|www\.youtube\.com|www\.last\.fm|listenbrainz\.org)\//.test(track.url || '')) a.href = track.url; else a.removeAttribute('href');
    a.setAttribute('aria-label', `${track.title}${track.artists.length ? ` by ${track.artists.join(', ')}` : ''} on ${this.via || 'Spotify'}`);
    img.hidden = true;
    img.onload = () => { img.hidden = false; };
    if (/^https:\/\/i\.scdn\.co\//.test(track.art || '')) img.src = track.art; else img.removeAttribute('src');
    this.song();
  }

  // Mentioned quietly beside the artist, and gone with the rest of the song display.
  noLyrics(id) {
    if (this.track?.id !== id) return;
    this.silent = id;
    this.song();
  }

  song() {
    if (!this.track) return;
    const { title, artists } = this.track, dpr = window.devicePixelRatio || 1, cv = this.chip.querySelector('canvas');
    const unit = Math.min(window.innerHeight / 1024, window.innerWidth / 1240) * 0.6 * dpr, via = this.via, inset = via ? 0 : 14, who = artists.join(', ').trim() + (via ? ` · via ${via}` : ''), more = this.silent === this.track.id ? '· No lyrics' : '';
    const big = Math.max(2, Math.round(unit * 5)), px = Math.max(1, Math.round(unit * 3.6)), max = Math.min(1150 * unit, window.innerWidth * dpr * 0.62);
    const w = Math.min(textWidth(title, big), max), extra = more ? textWidth(more, px) + 7 * px : 0, wide = Math.min(textWidth(who, px) + extra, max - inset * px);
    cv.width = Math.ceil(Math.max(w, wide + inset * px)) + big; cv.height = 15 * big + 14 * px;
    cv.style.width = `${cv.width / dpr}px`;
    const c = cv.getContext('2d'), drawn = drawText(c, 0, 6.5 * big, title, big, { max });
    c.fillStyle = 'rgba(235,194,128,.5)'; c.fillRect(0, 12 * big, drawn, Math.max(1, Math.round(unit * 2)));
    const y = 15 * big + 6 * px;
    if (!via) spotifyMark(c, 0, y - 5 * px, 10 * px);
    const end = inset * px + drawText(c, inset * px, y, who, px, { color: SILVER, max: max - inset * px - extra });
    c.globalAlpha = 0.6;
    if (more) drawText(c, end + 7 * px, y, more, px, { color: SILVER });
    c.globalAlpha = 1;
  }
}
