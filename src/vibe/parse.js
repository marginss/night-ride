// Reads the one-line notation used by songbook, artistbook, lexicon and genre map.
import { IDS, TAGS, LAYOUTS, PALETTES, WEATHER, BODIES, SKY_AMOUNTS } from './vocab.js';

const COLOUR_KEYS = { a: 'accent', b: 'accent2', l: 'low', m: 'mid', t: 'top', g: 'ground', w: 'window', o: 'moon' };
const split = (text) => (text ? text.split(' ').filter(Boolean) : []);
const list = (text) => split(text);

// Lower case, accents off, punctuation to spaces. Kana and hangul keep their marks.
export function fold(text) {
  return String(text ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ı/g, 'i').replace(/ł/g, 'l')
    .replace(/['’‘`´ʻ]/g, '').replace(/&/g, ' and ').replace(/\$/g, 's').replace(/[^\p{L}\p{N}\p{M}*]+/gu, ' ').trim();
}

// "names | artifacts | tags | everything else | place name"; problems collects unknown words.
export function readEntry(line, problems) {
  const [, want, tagText, mods, name] = line.split(' | ');
  const e = { want: list(want), tags: {}, layouts: [], palettes: [], weather: [], sky: null, colors: null, name };
  if (problems) for (const id of e.want) if (!IDS.has(id)) problems.push(`artifact ${id}`);
  split(tagText).forEach((tag, i) => {
    if (TAGS.has(tag)) e.tags[tag] = Math.max(0.5, 1 - i * 0.12);
    else problems?.push(`tag ${tag}`);
  });
  for (const m of split(mods)) {
    let hit;
    if (LAYOUTS.has(m)) e.layouts.push(m);
    else if (PALETTES.has(m)) e.palettes.push(m);
    else if (WEATHER.has(m)) e.weather.push(m);
    else if (BODIES.has(m)) e.sky = { ...e.sky, body: m };
    else if (SKY_AMOUNTS.has(m)) e.sky = { ...e.sky, [m]: 0.85 };
    else if (m === 'fog') e.fog = 1.6;
    else if ((hit = /^(\d+)\/(\d+)\/(\d+)$/.exec(m))) [e.energy, e.valence, e.tempo] = [hit[1] / 100, hit[2] / 100, +hit[3]];
    else if ((hit = /^([ablmtgwo])#([0-9a-f]{6})$/.exec(m))) e.colors = { ...e.colors, [COLOUR_KEYS[hit[1]]]: parseInt(hit[2], 16) };
    else problems?.push(`word ${m}`);
  }
  return e;
}

// Name -> line, parsed only when somebody asks for it.
export function book(text, key = fold) {
  const lines = new Map(), parsed = new Map();
  for (const line of text.split('\n')) {
    const end = line.indexOf(' | ');
    if (end < 0) continue;
    for (const name of line.slice(0, end).split(' / ')) { const k = key(name); if (k && !lines.has(k)) lines.set(k, line); }
  }
  return {
    lines,
    has: (k) => lines.has(k),
    get(k) {
      const line = lines.get(k);
      if (!line) return null;
      if (!parsed.has(line)) parsed.set(line, readEntry(line));
      return parsed.get(line);
    },
  };
}
