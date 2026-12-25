// Decides what a song looks like: songbook first, then title words, artist, genre and audio features.
import { THEMES } from '../../public/world/themes.js';
import { SONGBOOK } from './songbook.js';
import { ARTISTBOOK } from './artistbook.js';
import { LEXICON } from './lexicon.js';
import { GENRES } from './genres.js';
import { STAPLES } from './pieces.js';
import { allowed, suits, LAYOUTS } from './vocab.js';
import { book, fold, readEntry } from './parse.js';
import { regionOfArtist, regionOfGenres, regionOfPlaces, regionOfWords } from './regions.js';

const artistBook = book(ARTISTBOOK), lexicon = book(LEXICON), genreBook = book(GENRES);

// ---- helpers ----
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const round = (x) => Math.round(x * 100) / 100;
const number = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);

function weighted(r, items, weight) {
  let sum = 0;
  for (const x of items) sum += weight(x);
  let t = r() * sum;
  for (const x of items) if ((t -= weight(x)) <= 0) return x;
  return items[items.length - 1];
}

// ---- titles ----
const NOISE = /\b(feat|ft|featuring|with|remaster(ed)?|re ?recorded|version|edit|mix|remix|live|mono|stereo|deluxe|bonus|demo|acoustic|instrumental|karaoke|soundtrack|original|explicit|single|sped up|slowed|reverb|official|video|audio|from|anniversary|session|sessions|unplugged|edition|prod)\b/i;
export function plainTitle(title) {
  let t = String(title ?? '').slice(0, 300);
  t = t.replace(/\s*[([{][^)\]}]*[)\]}]/g, (part) => (NOISE.test(part) ? '' : part));
  t = t.replace(/\s+[-–—]\s+([^-–—]*)$/, (part) => (NOISE.test(part) || /\b(19|20)\d\d\b/.test(part) ? '' : part));
  t = t.replace(/\s+(feat|ft|featuring)\b\.?.*$/i, '');
  return t.trim() || String(title ?? '').slice(0, 300);
}
const withoutBrackets = (t) => t.replace(/\s*[([{][^)\]}]*[)\]}]\s*/g, ' ').trim();

// ---- songbook index: artist -> title -> line ----
const songs = new Map(), byTitle = new Map(), parsedSongs = new Map();
{
  let blocks = [];
  const add = (key, line, soft) => {
    if (!key) return;
    for (const b of blocks) if (!soft || !b.has(key)) b.set(key, line);
    if (!byTitle.has(key)) byTitle.set(key, line);
    else if (byTitle.get(key) !== line) byTitle.set(key, null);
  };
  for (const line of SONGBOOK.split('\n')) {
    if (line.startsWith('# ')) {
      blocks = line.slice(2).split(' / ').map((name) => {
        const k = fold(name);
        if (!songs.has(k)) songs.set(k, new Map());
        return songs.get(k);
      });
      continue;
    }
    const end = line.indexOf(' | ');
    if (end < 0) continue;
    for (const name of line.slice(0, end).split(' / ')) {
      add(fold(name), line);
      if (/[([]/.test(name)) add(fold(withoutBrackets(name)), line, true);
    }
  }
}
function findSong(title, artists) {
  const keys = new Set([title, plainTitle(title), withoutBrackets(plainTitle(title)), title.split(/\s[-–—]\s/)[0]].map(fold));
  keys.delete('');
  let line = null;
  for (const a of artists) for (const k of keys) line ||= songs.get(a)?.get(k);
  if (!artists.length) for (const k of keys) line ||= byTitle.get(k);
  if (!line) return null;
  if (!parsedSongs.has(line)) parsedSongs.set(line, readEntry(line));
  return parsedSongs.get(line);
}

// ---- words ----
// Lines about general ideas; a concrete noun in the same title goes first.
const GENERAL = new Set(['night', 'midnight', '3am', 'darkness', 'light', 'time', 'love', 'heart', 'broken', 'baby', 'sad', 'alone', 'goodbye', 'hello', 'dream', 'happy', 'party', 'money', 'music', 'clean bandit', 'home', 'world', 'crazy', 'running', 'win', 'hospital', 'lies', 'fall', 'up', 'new', 'end', 'girl', 'boy', 'hand', 'number one', 'universe boy', 'bad', 'glory', 'sunday', 'city', 'memory', 'child', 'kiss', 'mirror', 'paper', 'red', 'blue', 'green', 'black', 'white', 'america'].flatMap((w) => lexicon.lines.get(w) || []));
// "fall in love" is not about autumn, and a few words mean different things in different languages.
const LANGUAGE = {
  de: new Set('der das ich du und nicht ein eine einen mein meine dein deine wir ist im mit zu von fur auf den dem wie wo bin bist sie es kein keine'.split(' ')),
  fr: new Set('le les des du une et mon ma mes je tu est dans pour sur pas que qui ne moi toi'.split(' ')),
  es: new Set('el los las mi tu ti que te yo por con una un es de como se lo'.split(' ')),
};
const ONLY_IN = { or: 'fr', fee: 'de', tor: 'de', tore: 'de', kind: 'de', gift: 'de', dos: 'es', main: 'fr', son: 'none', mine: 'none', mines: '', may: 'none', stark: 'de', rat: 'de', see: 'en', die: 'en', war: 'en', sin: 'en', bad: 'en', hell: '', on: 'none', as: 'none', mode: 'fr', porte: '', rota: 'es', mal: '', schluss: '', ola: 'es', mil: 'es', mare: '', ex: '', per: 'none', tour: 'none', fell: 'en', aria: '', ace: '', stand: 'none', mur: 'fr', uno: '', mau: '', dame: 'none', mort: 'fr', hase: 'de', hama: '', mori: '', sable: 'fr', lit: 'fr', ete: 'fr', mer: 'fr', tete: 'fr', vent: 'fr', corps: 'fr', glace: 'fr', tide: '', ruhm: '', kin: '', net: '', chat: 'fr', arena: 'es', sang: 'fr', corona: '', leave: '', bas: 'fr', cane: 'none', pared: 'es', nana: '', faro: '', essen: 'none' };
const MEANS = { de: { hell: 'light', see: 'lake', die: null, war: null, bad: null, man: null, kind: 'child', gift: 'poison' } };

const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/, HANGUL = /[\uac00-\ud7af]/, CYRILLIC = /[\u0400-\u04ff]/;
const cjkKeys = [], cyrillicKeys = [];
for (const k of lexicon.lines.keys()) {
  if (CJK.test(k)) cjkKeys.push(k);
  else if (CYRILLIC.test(k) && k.length > 3) cyrillicKeys.push(k);
}
cjkKeys.sort((a, b) => b.length - a.length);

const AFTER_DIE = new Set('for with young hard alone another in to a trying happy living first tonight slow my when if like without laughing easy die by on at again and'.split(' '));

function languageOf(tokens) {
  let best = 'en', most = 0;
  if (tokens[0] === 'die' && tokens.length > 1 && !AFTER_DIE.has(tokens[1])) return 'de';
  for (const lang in LANGUAGE) {
    const n = tokens.filter((t) => LANGUAGE[lang].has(t)).length;
    if (n > most) { most = n; best = lang; }
  }
  return best;
}

function wordKey(t, lang) {
  if (MEANS[lang] && t in MEANS[lang]) return MEANS[lang][t];
  if (ONLY_IN[t] && ONLY_IN[t] !== lang) return null;
  if (lexicon.has(t)) return t;
  const tries = [];
  if (t.length >= 4) tries.push(t.replace(/s$/, ''), t.replace(/es$/, ''), t.replace(/ies$/, 'y'), t.replace(/(in|ing)$/, ''), t.replace(/(in|ing)$/, 'e'), t.replace(/(.)\1(in|ing|ed|er)$/, '$1'), t.replace(/e?d$/, ''), t.replace(/y$/, ''));
  if (t.length >= 6) tries.push(t.replace(/(en|er|em|es|e|n)$/, ''), t.replace(/(en|er)$/, 'e'), t.replace(/(chen|lein)$/, ''), t.replace(/(ito|ita|itos|itas)$/, 'o'), t.replace(/(ito|ita)$/, 'a'));
  for (const k of tries) if (k !== t && k.length >= 3 && !(k in ONLY_IN) && lexicon.has(k)) return k;
  // Compounds: Sommerregen, starlight, Traumschiff.
  if (t.length >= 8) {
    for (let i = 3; i <= t.length - 4; i++) { const k = t.slice(i); if (!(k in ONLY_IN) && lexicon.has(k)) return k; }
    for (let i = t.length - 3; i >= 4; i--) { const k = t.slice(0, i); if (!(k in ONLY_IN) && lexicon.has(k)) return k; }
  }
  return null;
}

function readWords(text) {
  const folded = fold(text), tokens = folded.split(' ').filter(Boolean).slice(0, 40), found = [];
  const lang = languageOf(tokens), add = (key) => {
    const line = lexicon.lines.get(key);
    if (line && !found.some((f) => f.line === line)) found.push({ line, entry: lexicon.get(key), general: GENERAL.has(line) });
  };
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (CJK.test(t)) {
      let rest = t;
      for (const k of cjkKeys) {
        if (!rest.includes(k)) continue;
        if (k.length === 1 && HANGUL.test(k) && !(t.startsWith(k) && t.length <= 3)) continue;
        add(k);
        rest = rest.replaceAll(k, ' ');
      }
      continue;
    }
    let taken = false;
    for (let n = Math.min(5, tokens.length - i); n > 1 && !taken; n--) {
      const phrase = tokens.slice(i, i + n).join(' ');
      if (lexicon.has(phrase)) { add(phrase); i += n - 1; taken = true; }
    }
    if (taken) continue;
    if (t === 'fall' && tokens.length > 1 && !/leaves|autumn|winter|spring/.test(folded)) { add('falling'); continue; }
    if (CYRILLIC.test(t)) { add(lexicon.has(t) ? t : cyrillicKeys.find((k) => t.startsWith(k.slice(0, -1)))); continue; }
    const key = wordKey(t, lang);
    if (key) add(key);
  }
  return found.sort((a, b) => a.general - b.general);
}

// ---- genres ----
const COARSE = new Set('pop,rock,electronic,dance,hip hop,hip hop rap,rap,r and b,r and b soul,rnb,latin,jazz,classical,soundtrack,alternative,indie,metal,country,folk,world,worldwide,german,french,italian,spanish,african,christian,instrumental,vocal,film,film score,electro'.split(','));
const SCRIPTS = [[/[\u3040-\u30ff]/, 'j-pop'], [HANGUL, 'k-pop'], [/[\u4e00-\u9fff]/, 'c-pop'], [/[\u0600-\u06ff]/, 'arabic'], [CYRILLIC, 'russian'], [/[\u0900-\u0dff]/, 'bollywood'], [/[\u0370-\u03ff]/, 'greek'], [/[\u0590-\u05ff]/, 'hebrew'], [/[\u0e00-\u0e7f]/, 'thai pop']];

function readGenres(genres, text) {
  const found = [], add = (key, weight) => {
    const line = genreBook.lines.get(key);
    if (line && !found.some((f) => f.line === line)) found.push({ line, name: key, entry: genreBook.get(key), weight });
  };
  for (const raw of genres) {
    const g = fold(raw);
    if (!g) continue;
    if (genreBook.has(g)) { add(g, COARSE.has(g) ? 0.55 : 1); continue; }
    // "melodic german metalcore" -> the longest run of words that is known, last ones first
    const words = g.split(' ').slice(0, 8);
    let hit = null;
    for (let n = words.length - 1; n > 0 && !hit; n--) for (let i = words.length - n; i >= 0 && !hit; i--) { const k = words.slice(i, i + n).join(' '); if (genreBook.has(k)) hit = k; }
    if (hit) add(hit, COARSE.has(hit) ? 0.45 : 0.8);
  }
  for (const [test, genre] of SCRIPTS) if (test.test(text)) { add(fold(genre), found.length ? 0.45 : 0.7); break; }
  return found.sort((a, b) => b.weight - a.weight).slice(0, 5);
}

// ---- features ----
export function foldTempo(bpm) {
  let t = number(bpm);
  if (!t || t <= 0) return null;
  while (t > 150) t /= 2;
  while (t < 60) t *= 2;
  return Math.round(t * 10) / 10;
}
const unit = (x) => { const n = number(x); return n === null ? null : clamp(n > 1 ? n / 100 : n); };

const COLD = new Set(['moonlit-teal', 'polar', 'ink-and-paper', 'cobalt-rain', 'fen', 'silver-gelatin', 'abyss', 'amethyst-cave', 'regolith', 'blood-moon', 'steel-furnace']);
const WARM = new Set(['peach-dawn', 'rose-quartz', 'coral-lagoon', 'harvest', 'mint-carnival', 'sherbet', 'gold-black', 'seraph', 'ember', 'sahara-indigo']);
const AIRLESS = new Set(['stardust', 'spores', 'sparkles']);
const WET = new Set(['bubbles', 'plankton', 'sparkles', 'spores']);
const FAMILY = [['snow', 'blizzard'], ['rain', 'drizzle'], ['embers', 'ash']];

function weatherFor(kinds, layouts, energy) {
  const under = layouts.every((l) => l === 'undersea'), space = layouts.every((l) => l === 'crater'), out = [];
  for (const type of kinds) {
    if (under ? !WET.has(type) : layouts.includes('undersea')) continue;
    if (space && !AIRLESS.has(type)) continue;
    if (out.some((w) => w.type === type || FAMILY.some((f) => f.includes(type) && f.includes(w.type)))) continue;
    out.push({ type, amount: round(clamp(0.6 + 0.7 * energy, 0.5, 1.3) * (out.length ? 0.6 : 1)) });
    if (out.length === 2) break;
  }
  return out;
}

const topTags = (tags) => Object.fromEntries(Object.entries(tags).filter(([, v]) => v >= 0.18).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, v]) => [k, round(clamp(v, 0, 1.2))]));

function names(artists) {
  const list = (Array.isArray(artists) ? artists : [artists]).map((a) => (a && typeof a === 'object' ? a.name : a)).filter((a) => typeof a === 'string' && a.trim());
  const out = new Set();
  for (const a of list.slice(0, 12)) {
    out.add(fold(a));
    for (const part of a.split(/\s*(?:,|;|\s&\s|\sx\s|\sfeat\.?\s|\sft\.?\s|\sfeaturing\s|\swith\s|\svs\.?\s)\s*/i)) out.add(fold(part));
  }
  out.delete('');
  return [...out];
}

const TOWNS = ['street', 'rooftops', 'alley', 'estate', 'highway', 'railyard', 'waterfront'];
// What each landform can turn into when the mood asks for it.
const NEARBY = `street alley: neon danger dark
street estate: urban lonely danger
street oldtown: cozy romance
street suburbia: suburban childhood
street highway: vehicle roadtrip
street waterfront: city romance luxury
street citypark: nature romance lonely
street railyard: train industrial
valley suburbia: suburban childhood
coast beach: tropical party
coast hilltown: romance travel cozy
coast docks: harbor industrial
dunes desertroad: roadtrip lonely
canyon desertroad: roadtrip vehicle`.split('\n').map((row) => { const [places, tags] = row.split(': '), [of, layout] = places.split(' '); return { of, layout, tags: tags.split(' ') }; });

// ---- the songbook answer ----
const QUARTER = new Map(Object.entries({ suburbia: 'suburb school swingset', estate: 'blockhouse', railyard: 'factory refinery warehouse', waterfront: 'suspensionbridge ferry', oldtown: 'gablehouse palace irontower brandenburg cathedral' }).flatMap(([layout, ids]) => ids.split(' ').map((id) => [id, layout])));
function fromBook(song, artist, f) {
  // The place it was written for, unless the main piece cannot stand there and another written place holds more.
  const holds = (l) => song.want.reduce((sum, id, i) => sum + (allowed(id, l) ? (i ? 0.7 - 0.1 * i : 1) : 0), 0);
  const rank = (l) => holds(l) - 0.8 * song.layouts.indexOf(l);
  let best = song.layouts.reduce((a, l) => (rank(l) > rank(a) ? l : a));
  // Nothing of it can stand in any of them: then the pieces choose.
  if (!holds(best)) best = [...LAYOUTS].filter((l) => l !== 'undersea' && l !== 'crater').reduce((a, l) => (holds(l) > holds(a) ? l : a));
  // Most lines say "street" for anything with houses. The leading pieces tell which kind of town it is.
  if (best === 'street') for (const id of song.want.slice(0, 3)) { const near = QUARTER.get(id); if (near && allowed(id, near) && holds(near) >= 0.6 * holds('street')) { best = near; break; } }
  const want = song.want.filter((id) => allowed(id, best));
  const layouts = [best, ...song.layouts.filter((l) => l !== best && !(l === 'street' && song.layouts[0] === l) && want.every((id) => allowed(id, l)))];
  if (want.length < 2 && artist) want.push(...artist.want.filter((id) => !want.includes(id) && layouts.every((l) => suits(id, l) >= 0.5)).slice(0, 2));
  const tags = { ...song.tags };
  if (artist) for (const [k, v] of Object.entries(artist.tags)) tags[k] = Math.max(tags[k] || 0, v * 0.3);
  const energy = f.energy === null ? song.energy ?? 0.5 : (f.energy + (song.energy ?? f.energy)) / 2;
  const valence = f.valence === null ? song.valence ?? 0.5 : (f.valence + (song.valence ?? f.valence)) / 2;
  const vibe = { from: 'song', tags: topTags(tags), want, avoid: [], layouts, energy: round(energy), valence: round(valence), tempo: foldTempo(f.tempo) ?? foldTempo(song.tempo) ?? 90 };
  if (song.palettes.length) vibe.palette = song.palettes[0];
  if (song.colors) vibe.colors = { ...song.colors };
  if (song.sky) vibe.sky = { ...song.sky };
  if (song.fog) vibe.fog = song.fog;
  const weather = weatherFor(song.weather, layouts, energy);
  if (weather.length) vibe.weather = weather;
  if (song.weather.includes('snow') || song.weather.includes('blizzard')) vibe.snow = 0.9;
  if (song.name) vibe.name = song.name;
  return vibe;
}

const listOf = (genres) => (Array.isArray(genres) ? genres : [genres]).filter((g) => typeof g === 'string').slice(0, 24);

// Where a song lives, as far as its names tell. A place in the title goes before the artist's home.
const regionFor = (title, people, genres) => regionOfPlaces(title) || regionOfArtist(people) || regionOfGenres(genres) || regionOfWords(title);

// What a few words of a scene or a lyric bring to mind.
export const wordsIn = (text) => readWords(text).filter((w) => !w.general).map((w) => w.entry);

// The entries behind an answer: song, artist, genres and title words.
export function lookUp({ title, artists, genres }) {
  const people = names(artists), key = people.find((a) => artistBook.has(a)), name = String(title ?? '');
  return { song: people.length ? findSong(name, people) : null, region: regionFor(name, people, listOf(genres)), artist: key ? artistBook.get(key) : null, kinds: readGenres(listOf(genres), `${name} ${people.join(' ')}`), words: readWords(plainTitle(name)) };
}

export function resolveVibe(input) {
  const { title, artists, album, genres, features, year } = input || {};
  const name = typeof title === 'string' ? title : title == null ? '' : String(title);
  const people = names(artists), f = {};
  for (const k of ['energy', 'valence', 'danceability', 'acousticness', 'instrumentalness']) f[k] = unit(features?.[k]);
  f.tempo = number(features?.tempo);

  const artistKey = people.find((a) => artistBook.has(a)), artist = artistKey ? artistBook.get(artistKey) : null;
  const song = findSong(name, people);
  const region = regionFor(name, people, listOf(genres)), place = region ? { region } : {};
  if (song) return { ...fromBook(song, artist, f), ...place };

  const r = random(hash(`${fold(name) || name}|${people[0] || ''}`));
  const words = readWords(plainTitle(name)), concrete = words.filter((w) => !w.general);
  const albumText = typeof album === 'string' && fold(album) !== fold(name) ? album : '';
  const albumWords = readWords(plainTitle(albumText)).filter((a) => !words.some((w) => w.line === a.line)).slice(0, 2);
  const kinds = readGenres(listOf(genres), `${name} ${typeof artists === 'string' ? artists : people.join(' ')}`);

  // Layers, strongest first. "pick" is how many artifacts a layer may bring.
  const layers = [];
  const push = (entry, weight, pick, source) => entry && layers.push({ entry, weight, pick, source });
  words.slice(0, 5).forEach((w, i) => push(w.entry, (w.general ? 0.72 : 1) * (1 - i * 0.12), w.general ? (concrete.length ? 1 : 2 - Math.min(i, 1)) : concrete.length === 1 ? 2 : 1, 'title'));
  push(artist, words.length ? (concrete.length ? 0.62 : 0.8) : 1, concrete.length ? 1 : words.length ? 2 : 3, 'artist');
  albumWords.forEach((w) => push(w.entry, w.general ? 0.3 : 0.5, 1, 'album'));
  kinds.forEach((g, i) => push(g.entry, g.weight * (artist ? 0.45 : 0.7) * (1 - i * 0.12), words.length || artist ? 1 : 2, 'genre'));

  // Little known about the song: borrow a place from the ride that shares its mood.
  if (!artist && !concrete.length) {
    const mood = {};
    for (const l of layers) for (const k in l.entry.tags) mood[k] = Math.max(mood[k] || 0, l.entry.tags[k] * l.weight);
    const liked = (t) => { let s = 0; for (const k in t.tags) s += (mood[k] || 0) * t.tags[k]; return s; };
    const choices = layers.length ? THEMES.map((t) => [t, liked(t)]).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([t]) => t) : THEMES;
    const t = choices[Math.floor(r() * choices.length)];
    const known = { want: [], palettes: t.palette ? [t.palette] : [], weather: [], sky: null, ...{ tags: t.tags, layouts: t.layouts || [], energy: t.energy } };
    known.want = t.want || [];
    push(known, layers.length ? 0.6 : 1, layers.length ? 1 : 3, 'theme');
  }

  const tags = {}, votes = {}, palettes = {}, colours = {};
  let sky = null, fog;
  for (const { entry, weight, source } of layers) {
    for (const k in entry.tags) tags[k] = Math.max(tags[k] || 0, entry.tags[k] * weight) + (tags[k] ? 0.08 * weight : 0);
    entry.layouts.forEach((l) => { votes[l] = (votes[l] || 0) + weight; });
    entry.palettes.forEach((p, i) => { palettes[p] = (palettes[p] || 0) + weight * (i ? 0.75 : 1); });
    if (source !== 'theme') for (const k in entry.colors || {}) colours[k] ??= entry.colors[k];
    if (entry.sky && (source === 'title' || r() < 0.5)) sky = { ...entry.sky, ...sky };
    if (entry.fog && source !== 'genre') fog = entry.fog;
  }

  // Numbers: measured, or guessed from genre and artist with a little drift per title.
  const guess = (key, spread) => {
    let sum = 0, n = 0;
    for (const l of layers) if (l.entry[key] !== undefined && l.entry[key] !== null) { const w = l.weight * (l.source === 'theme' ? 0.3 : 1); sum += l.entry[key] * w; n += w; }
    return (n ? sum / n : key === 'tempo' ? 100 : 0.5) + (r() - 0.5) * spread;
  };
  const guessed = { energy: guess('energy', 0.2), valence: guess('valence', 0.24) + 0.12 * ((tags.hope || 0) - (tags.melancholy || 0)), tempo: guess('tempo', 18) };
  const energy = f.energy ?? clamp(guessed.energy, 0.03, 0.98), valence = f.valence ?? clamp(guessed.valence, 0.03, 0.97);
  const nudge = (k, v) => { tags[k] = Math.max((tags[k] || 0) + v * 0.35, v * 0.75); };
  if (f.danceability > 0.72 && energy > 0.55) nudge('party', 0.7);
  if (f.acousticness > 0.7) nudge(energy < 0.4 ? 'cozy' : 'nature', 0.55);
  if (f.instrumentalness > 0.6) nudge('abstract', 0.5);
  if (energy < 0.28) nudge('dreamy', 0.55);
  if (energy > 0.85 && valence < 0.4) nudge('danger', 0.6);
  if (valence < 0.24) nudge('melancholy', 0.65);
  if (valence > 0.78) nudge('hope', 0.45);
  const y = number(Number(year));
  if (y > 1950 && y < 1992 && !tags.ancient) nudge('retro', 0.5);

  // Artifacts: the title speaks first, then the artist, then the genre.
  const pool = [], target = 3 + Math.floor(r() * 2.4);
  for (const l of layers) {
    const list = l.entry.want.filter((id) => !pool.some((p) => p.id === id));
    for (let i = 0; i < l.pick && list.length; i++) {
      const id = weighted(r, list, (x) => (l.source === 'title' ? (l.entry.want.indexOf(x) < 2 ? 2 : 1) : STAPLES[x] ? 0.3 : 1));
      list.splice(list.indexOf(id), 1);
      pool.push({ id, weight: l.weight });
    }
  }
  const anchor = pool[0]?.id;

  // The books mostly say "street" for anything with houses. The mood tells which kind of town, shore or road it is.
  for (const near of NEARBY) {
    const affinity = near.tags.reduce((sum, t) => sum + (tags[t] || 0), 0) / near.tags.length;
    votes[near.layout] = Math.max(votes[near.layout] || 0, (votes[near.of] || 0) * Math.min(1.15, 0.2 + 1.3 * affinity));
  }

  // Wood and strings with nothing else to go by belong outdoors or in an old town, not on an avenue.
  if (!concrete.length && f.acousticness > 0.65 && energy < 0.5) {
    for (const l of TOWNS) if (votes[l]) votes[l] *= 0.35;
    for (const l of ['lake', 'valley', 'forest', 'oldtown']) votes[l] = (votes[l] || 0) + 0.3;
  }

  // Landforms: wanted by the words, and kind to the artifacts.
  let ranked = [...LAYOUTS].map((l) => {
    let fit = 0, sum = 0;
    pool.slice(0, 5).forEach((p, i) => { const w = p.weight / (i + 1); fit += suits(p.id, l) * w; sum += w; });
    const care = anchor ? 0.15 + suits(anchor, l) : 1;
    return [l, anchor && suits(anchor, l) === 0 ? 0 : ((votes[l] || 0) + 0.12) * care * (0.3 + (sum ? fit / sum : 0.7)) * (0.7 + 0.6 * r())];
  }).sort((a, b) => b[1] - a[1]);
  let layouts = ranked.filter(([, s], i) => i < 3 && s > ranked[0][1] * 0.5).map(([l]) => l);
  // The sea floor and open space do not share a cast with dry land.
  if (layouts[0] === 'undersea' || layouts[0] === 'crater') layouts = [layouts[0]];
  else layouts = layouts.filter((l) => l !== 'undersea' && l !== 'crater');

  const works = (id) => layouts.every((l) => suits(id, l) >= 0.25);
  let want = pool.map((p) => p.id).filter(works);
  if (want.length < 3 && layouts.length > 1) { layouts = layouts.slice(0, want.length < 2 ? 1 : 2); want = pool.map((p) => p.id).filter(works); }
  for (const l of layers) for (const id of l.entry.want) if (want.length < Math.min(3, target) && !want.includes(id) && works(id)) want.push(id);
  if (layouts[0] === 'undersea') for (const id of ['jellyfish', 'fishschool', 'coral', 'kelp']) if (want.length < 3 && !want.includes(id)) want.push(id);
  if (!want.length) want = [anchor || 'lighthouse'];
  want = want.slice(0, target);

  const from = concrete.length ? 'title' : artist ? 'artist' : kinds.length ? 'genre' : 'guess';
  const vibe = { from, ...place, tags: topTags(tags), want, avoid: [], layouts, energy: round(energy), valence: round(valence), tempo: foldTempo(f.tempo) ?? foldTempo(guessed.tempo) ?? 90 };

  for (const p in palettes) {
    if (valence < 0.35 && COLD.has(p)) palettes[p] *= 1.35;
    if (valence > 0.6 && WARM.has(p)) palettes[p] *= 1.35;
    if (f.acousticness > 0.7 && WARM.has(p)) palettes[p] *= 1.15;
    if (layouts[0] === 'undersea') palettes[p] *= p === 'abyss' || p === 'emerald-deep' || p === 'coral-lagoon' ? 2 : 0.5;
  }
  const choices = Object.keys(palettes);
  if (choices.length) vibe.palette = weighted(r, choices, (p) => palettes[p] ** 2.2);
  if (Object.keys(colours).length) vibe.colors = colours;

  const falling = [];
  for (const { entry, source, weight } of layers) if (entry.weather.length && (source === 'title' ? weight > 0.6 || r() < 0.5 : r() < 0.4)) falling.push(entry.weather[0]);
  if (!falling.length) {
    if (valence < 0.28 && energy < 0.55 && r() < 0.5) falling.push(energy < 0.35 ? 'drizzle' : 'rain');
    else if (f.danceability > 0.75 && valence > 0.7 && r() < 0.5) falling.push('confetti');
    else if (energy > 0.88 && valence < 0.35 && r() < 0.5) falling.push('embers');
    else if (f.acousticness > 0.75 && valence > 0.35 && r() < 0.4) falling.push('fireflies');
  }
  const weather = weatherFor(falling, layouts, energy);
  if (weather.length) vibe.weather = weather;
  if (weather.some((w) => w.type === 'snow' || w.type === 'blizzard')) vibe.snow = 0.9;
  if (sky) vibe.sky = sky;
  if (fog) vibe.fog = fog;
  else if (energy < 0.28) vibe.fog = round(1.15 + 0.25 * r());
  else if (energy > 0.82) vibe.fog = 0.75;
  return vibe;
}
