// Picks a layout, palette, sky, weather and artifacts that belong together and returns a recipe.
import { rng, hashString } from './kit.js';
import { ARTIFACTS, PROPS } from './artifacts.js';
import { LAYOUT_NAMES } from './layouts.js';
import { PALETTES } from './palettes.js';
import { THEMES } from './themes.js';

// How well each landform suits a tag.
export const LAYOUT_TAGS = {
  coast: { harbor: 1, ocean: 0.9, water: 0.8, eastern: 0.4, storm: 0.5, lonely: 0.4, travel: 0.4, medieval: 0.3 },
  lake: { mountain: 0.8, nature: 0.7, cozy: 0.7, water: 0.6, melancholy: 0.5, dreamy: 0.4, romance: 0.4, forest: 0.4, hope: 0.4 },
  valley: { rural: 1, nature: 0.8, flower: 0.9, animal: 0.6, cozy: 0.5, medieval: 0.6, childhood: 0.6, hope: 0.5, party: 0.4, carnival: 0.7, music: 0.5, war: 0.5, sport: 0.4 },
  street: { urban: 1.1, neon: 0.9, party: 0.7, city: 0.7, luxury: 0.7, vehicle: 0.7, cyber: 0.6, suburban: 0.8, roadtrip: 0.5, retro: 0.6, sport: 0.5, music: 0.5 },
  rooftops: { city: 1.2, urban: 0.6, cyber: 0.8, luxury: 0.6, lonely: 0.5, dreamy: 0.3, tech: 0.5 },
  canyon: { desert: 0.8, ancient: 0.7, ruins: 0.6, epic: 0.6, danger: 0.4, travel: 0.5, train: 0.5, fantasy: 0.3 },
  dunes: { desert: 1.2, ancient: 0.6, lonely: 0.5, travel: 0.4, gold: 0.5, roadtrip: 0.6, sacred: 0.3 },
  alpine: { mountain: 1.1, snow: 1, winterholiday: 0.7, epic: 0.6, lonely: 0.4, sacred: 0.4, hope: 0.3 },
  forest: { forest: 1.2, magic: 0.8, spooky: 0.8, fantasy: 0.6, animal: 0.5, nature: 0.6, cozy: 0.3, melancholy: 0.3 },
  swamp: { jungle: 0.9, spooky: 0.9, ruins: 0.5, melancholy: 0.4, danger: 0.4, animal: 0.4, water: 0.4 },
  undersea: { underwater: 1.6, ocean: 0.5, dreamy: 0.4, alien: 0.3, water: 0.4 },
  skyisles: { sky: 1.2, fantasy: 0.8, dreamy: 0.9, magic: 0.7, hope: 0.7, childhood: 0.4, abstract: 0.4 },
  crater: { space: 1.3, alien: 1, tech: 0.5, lonely: 0.5, abstract: 0.3 },
  mirror: { dreamy: 1, abstract: 1, melancholy: 0.8, romance: 0.6, light: 0.6, crystal: 0.5, sky: 0.5, lonely: 0.6, music: 0.4, luxury: 0.3 },
  lavafield: { fire: 1.4, danger: 0.9, war: 0.7, dark: 0.5, epic: 0.5, industrial: 0.4 },
  floes: { ice: 1.4, snow: 0.7, lonely: 0.6, ocean: 0.4, crystal: 0.5, animal: 0.3 },
  terraces: { eastern: 1.1, nature: 0.6, rural: 0.7, sacred: 0.6, flower: 0.5, mountain: 0.3 },
};

const WET = new Set(['coast', 'lake', 'mirror', 'floes', 'canyon', 'lavafield']);

const WEATHER_TAGS = {
  rain: { storm: 1, melancholy: 0.8, urban: 0.4, neon: 0.4, cyber: 0.5, dark: 0.3 }, drizzle: { melancholy: 0.6, forest: 0.3, jungle: 0.4, harbor: 0.3, urban: 0.3 },
  snow: { snow: 1.2, winterholiday: 1.1, ice: 0.7, mountain: 0.3, cozy: 0.3 }, blizzard: { snow: 0.4, storm: 0.4, epic: 0.2, ice: 0.4 },
  petals: { flower: 1, eastern: 0.8, romance: 0.7, hope: 0.4 }, leaves: { forest: 0.5, melancholy: 0.4, rural: 0.4, cozy: 0.4 }, fireflies: { nature: 0.7, cozy: 0.6, forest: 0.6, rural: 0.6, magic: 0.5, childhood: 0.5 },
  embers: { fire: 1.2, war: 0.7, danger: 0.4, industrial: 0.4 }, ash: { war: 0.6, dark: 0.5, fire: 0.4, ruins: 0.3 }, dust: { desert: 0.9, roadtrip: 0.5, ruins: 0.3, ancient: 0.3 },
  spores: { alien: 0.8, magic: 0.7, jungle: 0.4, fantasy: 0.4 }, confetti: { party: 0.9, carnival: 0.7, sport: 0.4, childhood: 0.3 }, feathers: { light: 0.6, sky: 0.4, sacred: 0.4, animal: 0.2 },
  hearts: { romance: 0.7 }, sparkles: { magic: 0.7, light: 0.7, crystal: 0.7, luxury: 0.5, dreamy: 0.5, gold: 0.5 }, notes: { music: 0.5 }, stardust: { space: 0.7, abstract: 0.5, travel: 0.2 }, bills: { gold: 0.4, luxury: 0.3 },
};

const dot = (a, b) => { let s = 0; for (const k in b) if (a[k]) s += a[k] * b[k]; return s; };
function choose(r, list, weight) {
  let sum = 0; const w = list.map((x) => { const v = Math.max(0, weight(x)); sum += v; return v; });
  if (!sum) return list[Math.floor(r() * list.length)];
  let t = r() * sum; for (let i = 0; i < list.length; i++) { t -= w[i]; if (t <= 0) return list[i]; }
  return list[list.length - 1];
}

function toHsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, d = x - n; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); const h = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, s, l]; }
function fromHsl([h, s, l]) { const f = (n) => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return (Math.round(f(0) * 255) << 16) | (Math.round(f(8) * 255) << 8) | Math.round(f(4) * 255); }
function vary(hex, dh, ds, dl) { const [h, s, l] = toHsl([(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]); return fromHsl([(h + dh + 1) % 1, Math.min(1, s * ds), Math.min(0.96, l * dl)]); }

function palette(r, tags, vibe, recent) {
  const base = (vibe.palette && PALETTES.find((p) => p.id === vibe.palette)) || choose(r, PALETTES, (p) => Math.pow(0.12 + dot(tags, p.tags), 2.4) * (recent.has(`p:${p.id}`) ? 0.08 : 1));
  const dh = r.range(-0.028, 0.028), ds = r.range(0.88, 1.1), bright = 0.9 + 0.2 * (vibe.valence ?? 0.5), out = { id: base.id };
  for (const key of ['top', 'mid', 'low', 'ground', 'accent', 'accent2', 'window', 'moon']) out[key] = vary(base[key], key === 'window' || key === 'moon' ? dh * 0.4 : dh, ds, key === 'mid' || key === 'low' ? bright : 1);
  if (vibe.colors) for (const key in vibe.colors) if (key in out) out[key] = vibe.colors[key];
  return out;
}

function skyFor(r, tags, vibe, pal, layout) {
  const e = vibe.energy ?? 0.45, t = (k) => tags[k] || 0;
  const s = { stars: r.range(0.55, 1), galaxy: r.range(0.1, 0.8), nebula: 0, aurora: 0, clouds: r.range(0.05, 0.6), meteors: r.range(0, 0.35), lightning: 0, moon: null, moon2: null, planet: null, sun: null };
  if (r() < 0.12 + 0.5 * (t('space') + t('magic') + t('abstract') * 0.6 + t('dreamy') * 0.4)) s.nebula = r.range(0.35, 1);
  if (r() < 0.06 + 0.5 * (t('ice') + t('snow') * 0.6 + t('magic') * 0.4)) s.aurora = r.range(0.45, 1);
  if (t('storm') > 0.4) { s.clouds = r.range(0.65, 0.95); s.lightning = r.range(0.25, 0.6); s.stars *= 0.3; }
  if (t('neon') + t('cyber') > 0.8) { s.clouds = Math.max(s.clouds, 0.4); s.stars *= 0.5; }
  const big = layout === 'mirror' || layout === 'skyisles' || layout === 'crater' ? 1.6 : 1;
  const kinds = [['moon', 1], ['bigmoon', 0.35 + t('romance') + t('dreamy') * 0.7 + t('spooky') * 0.5], ['twomoons', 0.05 + t('alien') + t('fantasy') * 0.4], ['planet', 0.05 + 1.5 * t('space') + t('alien')], ['ringed', 0.05 + 1.3 * t('space') + 0.5 * t('dreamy') + 0.4 * t('abstract')], ['sun', 1.8 * t('retro') + 0.5 * t('neon') + 0.5 * t('roadtrip')], ['eclipse', 0.03 + 0.8 * t('dark') + 0.4 * t('epic') + 0.3 * t('sacred') + 0.4 * t('abstract')], ['none', 0.25 + 0.6 * t('storm')]];
  const kind = vibe.sky?.body || choose(r, kinds, (k) => k[1])[0], x = r.range(-0.42, 0.42), y = r.range(0.2, 0.36);
  if (kind === 'moon') s.moon = { x, y: r.range(0.24, 0.4), size: r.range(0.022, 0.042), phase: r.range(-0.2, 1) };
  if (kind === 'bigmoon') s.moon = { x: x * 0.7, y: r.range(0.16, 0.27), size: r.range(0.07, 0.15) * Math.min(1.25, big), phase: r.range(0.55, 1) };
  if (kind === 'twomoons') { s.moon = { x, y, size: r.range(0.035, 0.07), phase: r.range(0.1, 1) }; s.moon2 = { x: x + r.range(0.18, 0.3) * r.sign(), y: y + r.range(-0.05, 0.12), size: r.range(0.014, 0.028), phase: r.range(-0.1, 1) }; }
  if (kind === 'planet' || kind === 'ringed') s.planet = { x: x * 0.8, y: r.range(0.18, 0.32), size: r.range(0.07, 0.14) * big, ring: kind === 'ringed', a: vary(pal.accent, r.range(-0.08, 0.08), 0.7, 0.8), b: vary(pal.accent2, r.range(-0.08, 0.08), 0.6, 0.9) };
  if (kind === 'sun') { s.sun = { x: x * 0.5, y: r.range(0.1, 0.17), size: r.range(0.12, 0.17), style: 1 }; s.stars *= 0.8; }
  if (kind === 'eclipse') s.sun = { x: x * 0.7, y: r.range(0.2, 0.3), size: r.range(0.045, 0.085), style: 2 };
  s.meteors += 0.25 * t('hope') + 0.2 * t('space');
  if (e > 0.75) s.meteors += 0.1;
  const { body, ...fixed } = vibe.sky || {};
  return { ...s, ...fixed };
}

const ADJ = {
  dark: ['Blackout', 'Starless', 'Umbral'], light: ['Shining', 'Radiant', 'Opal'], cozy: ['Lamplit', 'Quiet', 'Warm'], neon: ['Neon', 'Electric', 'Ultraviolet'], storm: ['Thunderlit', 'Restless'], snow: ['Snowbound', 'White'], ice: ['Frozen', 'Glacial'], fire: ['Burning', 'Ember'], ocean: ['Tidal', 'Saltwater'], romance: ['Tender', 'Velvet'], melancholy: ['Blue', 'Faraway', 'Fading'], dreamy: ['Drifting', 'Weightless', 'Half-Dreamed'], epic: ['Towering', 'Last Great'], space: ['Orbital', 'Distant'], alien: ['Uncharted', 'Strange'], magic: ['Enchanted', 'Whispering'], ancient: ['Forgotten', 'Eternal'], desert: ['Sunburnt', 'Endless'], retro: ['Analog', 'Afterglow'], party: ['Sleepless', 'Glittering'], spooky: ['Haunted', 'Hollow'], flower: ['Blooming', 'Petal'], gold: ['Golden', 'Gilded'], lonely: ['Solitary', 'Last'], hope: ['Rising', 'Bright'], cyber: ['Synthetic', 'Midnight'], eastern: ['Vermilion', 'Paper'], jungle: ['Overgrown', 'Emerald'], underwater: ['Sunken', 'Deep'], sky: ['Floating', 'Cloudborne'],
};
const PLACE = { coast: ['Shore', 'Isles', 'Bay'], lake: ['Lake', 'Shallows'], valley: ['Fields', 'Meadow', 'Hills'], street: ['Avenue', 'Boulevard', 'Mile'], rooftops: ['Skyline', 'Heights', 'Rooftops'], canyon: ['Canyon', 'Gorge'], dunes: ['Dunes', 'Sands'], alpine: ['Peaks', 'Pass', 'Summit'], forest: ['Woods', 'Hollow', 'Glade'], swamp: ['Marsh', 'Bayou'], undersea: ['Reef', 'Depths', 'Trench'], skyisles: ['Isles', 'Archipelago'], crater: ['Crater', 'Mare', 'Basin'], mirror: ['Mirror', 'Stillness', 'Salt Sea'], lavafield: ['Caldera', 'Forge', 'Cinders'], floes: ['Floes', 'Pack Ice'], terraces: ['Terraces', 'Steps'] };

function title(r, tags, layout, hero) {
  const words = Object.entries(tags).filter(([k]) => ADJ[k]).sort((a, b) => b[1] - a[1]).slice(0, 4).flatMap(([k]) => ADJ[k]);
  const adj = words.length ? r.pick(words) : r.pick(['Midnight', 'Silver', 'Silent']), place = r.pick(PLACE[layout]);
  const n = hero?.name;
  const forms = n ? [`${adj} ${n}`, `${n} of the ${adj} ${place}`, `The ${adj} ${place}`, `${place} of the ${n}`, `${n}, ${adj} ${place}`] : [`The ${adj} ${place}`];
  const short = forms.filter((f) => f.length <= 30);
  return r.pick(short.length ? short : [`The ${adj} ${place}`]);
}

// Painted skylines from the original panoramas, ten variations each: [family, tags].
const SKYLINES = [[0, { medieval: 1, gothic: 0.4 }], [1, { medieval: 0.8, snow: 0.4 }], [2, { desert: 0.8, gold: 0.4 }], [7, { eastern: 1 }], [8, { harbor: 0.8, travel: 0.4 }], [12, { harbor: 1, ocean: 0.6 }], [13, { rural: 1 }], [14, { neon: 1, cyber: 1, city: 0.5 }], [15, { city: 1, urban: 0.6 }], [16, { eastern: 0.9, sacred: 0.5 }], [17, { industrial: 1 }], [18, { snow: 1, cozy: 0.5, winterholiday: 0.5 }], [19, { harbor: 0.8, lonely: 0.4 }], [20, { desert: 0.7, romance: 0.4 }], [21, { carnival: 1.2, party: 0.5 }], [22, { city: 0.8, luxury: 0.7 }], [24, { romance: 0.6, travel: 0.5 }], [27, { city: 0.9, cyber: 0.6, storm: 0.3 }], [28, { fire: 1.2, danger: 0.5 }], [30, { jungle: 1, tropical: 0.6 }], [31, { magic: 0.8, alien: 0.6, fantasy: 0.5 }], [32, { crystal: 1, space: 0.5, abstract: 0.4 }], [33, { ice: 1.2 }], [34, { desert: 1 }], [36, { space: 0.8, tech: 0.7 }], [38, { ruins: 0.9, ancient: 0.8, jungle: 0.4 }], [39, { forest: 0.6, melancholy: 0.4, cozy: 0.3 }]];

// recent: Set of 'a:<artifact>', 'l:<layout>', 'p:<palette>', 't:<theme>' used lately.
export function compose(seed, vibe = {}, recent = new Set()) {
  const r = rng(typeof seed === 'string' ? hashString(seed) : seed), s = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
  let tags = { ...(vibe.tags || {}) }, theme = null;
  if (!Object.keys(tags).length) {
    theme = choose(r, THEMES, (t) => (recent.has(`t:${t.id}`) ? 0 : 1));
    tags = { ...theme.tags };
    if (r.chance(0.45)) { const other = r.pick(THEMES); for (const k in other.tags) tags[k] = Math.max(tags[k] || 0, other.tags[k] * 0.45); }
  }
  const want = [...(vibe.want || []), ...(theme?.want || [])].filter((id) => ARTIFACTS.has(id)), avoid = new Set(vibe.avoid || []);
  const layouts = vibe.layouts?.length ? vibe.layouts : theme?.layouts || LAYOUT_NAMES;
  const layout = choose(r, layouts, (l) => Math.pow(0.03 + dot(tags, LAYOUT_TAGS[l] || {}), 2.2) * (recent.has(`l:${l}`) ? 0.12 : 1));
  const pal = palette(r, tags, { ...theme, ...vibe }, recent), sky = skyFor(r, tags, { ...theme, ...vibe }, pal, layout);
  const energy = vibe.energy ?? r.range(0.25, 0.75);

  const all = [...ARTIFACTS.values()], used = new Set(), elements = [];
  const fits = (a, role) => a.roles.includes(role) && !used.has(a.id) && !avoid.has(a.id) && (!a.layouts || a.layouts.includes(layout)) && !(a.not || []).includes(layout);
  // Similarity counts what an artifact is not about as well, and the landform has a say.
  const place = LAYOUT_TAGS[layout] || {};
  const match = (a) => { let n = 0; for (const k in a.tags) n += a.tags[k] ** 2; n = Math.sqrt(n) || 1; return (dot(tags, a.tags) / n) * (0.55 + Math.min(1, dot(place, a.tags) / n)); };
  const electric = Math.max(0, ...['neon', 'cyber', 'city', 'urban', 'party', 'retro', 'carnival', 'music'].map((t) => tags[t] || 0));
  const misfit = (a) => (a.tags.neon >= 0.6 && electric < 0.4) || a.id === 'paparazzi';
  const score = (a) => Math.pow(match(a), 2.4) * (PROPS.has(a.id) ? 0.6 : 1) * (recent.has(`a:${a.id}`) ? 0.06 : 1) * (a.rare ?? 1);
  const take = (role, count, extra = {}) => {
    const wanted = want.find((id) => fits(ARTIFACTS.get(id), role));
    let pool = all.filter((a) => fits(a, role) && !misfit(a) && !(role === 'near' && WET.has(layout) && a.size[1] > 5 && !a.hang)); if (!wanted && !pool.length) return null;
    const best = Math.max(0, ...pool.map(match)); pool = pool.filter((a) => match(a) >= Math.max(0.1, best * 0.42));
    if (!wanted && !pool.length) return null;
    const a = wanted ? ARTIFACTS.get(wanted) : choose(r, pool, score);
    if (role === 'mid' && !(a.tags.city || a.tags.urban || a.tags.suburban || a.roles.includes('scatter'))) count = Math.min(count, 2);
    used.add(a.id); elements.push({ id: a.id, role, count, ...extra }); return a;
  };
  const hero = take('hero', 1, { scale: r.range(0.95, 1.15) });
  take('hero', 1, { scale: r.range(0.8, 1) }); if (r.chance(0.6)) take('hero', 1, { scale: r.range(0.7, 0.95) });
  const dense = { street: [6, 5, 4, 3], rooftops: [14, 10, 8], forest: [3, 2, 2], mirror: [2, 1], dunes: [2, 2], crater: [2, 2], skyisles: [3, 2, 2, 1], alpine: [2, 2] }[layout] || [3, 2, 2];
  for (const n of dense) take('mid', Math.max(1, n + r.int(-1, 1)));
  if (layout === 'street' || layout === 'rooftops') { take('back', layout === 'street' ? 20 : 26); take('back', 18); }
  const scatter = { forest: [150, 90, 60], swamp: [90, 70, 40], undersea: [110, 90, 60], dunes: [16, 10], crater: [30, 16], street: [16, 12], rooftops: [], mirror: [], alpine: [110, 40], floes: [24, 14], lavafield: [40, 20] }[layout] || [80, 50, 30];
  for (const n of scatter) take('scatter', Math.round(n * r.range(0.7, 1.2)));
  if (r.chance(0.85)) take('near', r.int(2, 4)); if (r.chance(0.5)) take('near', r.int(1, 3));
  if (r.chance(0.45 + 0.5 * energy)) take('mover', 1); if (r.chance(0.2 + 0.4 * energy)) take('mover', 1, { lane: 1 });
  if (r.chance(0.7)) take('sky', r.int(1, 3)); if (r.chance(0.3)) take('sky', 1);
  // Anything explicitly asked for that found no role above still gets in.
  for (const id of want) { const a = ARTIFACTS.get(id); if (used.has(id) || (a.not || []).includes(layout)) continue; used.add(id); const role = a.roles.find((q) => q !== 'near') || a.roles[0]; elements.push({ id, role, count: role === 'scatter' ? 40 : 1 }); }

  const cold = (tags.snow || 0) + 0.7 * (tags.winterholiday || 0) + 0.5 * (tags.ice || 0), under = layout === 'undersea', airless = layout === 'crater';
  let weather = vibe.weather?.map((w) => (typeof w === 'string' ? { type: w, amount: 1 } : w));
  if (!weather) {
    weather = [];
    if (under) weather = [{ type: 'bubbles', amount: 0.8 }, { type: 'plankton', amount: 1 }];
    else {
      const hot = layout === 'lavafield' || layout === 'dunes' || (tags.fire || 0) > 0.5, still = layout === 'skyisles' || layout === 'crater';
      const list = Object.keys(WEATHER_TAGS).filter((w) => !(hot && /snow|blizz|rain|drizz|petal|leaves|fireflies/.test(w)) && !(still && /leaves|dust/.test(w)) && !(w === 'dust' && WET.has(layout) || w === 'dust' && layout === 'swamp') && !(/snow|blizz/.test(w) && !((tags.snow || 0) + (tags.ice || 0) + (tags.winterholiday || 0) > 0.3)) && !(airless && !['stardust', 'spores', 'sparkles'].includes(w)));
      const w = choose(r, [...list, 'none'], (x) => (x === 'none' ? 0.3 : Math.pow(dot(tags, WEATHER_TAGS[x]), 2)));
      if (w !== 'none') weather.push({ type: w, amount: r.range(0.6, 1.2) * (0.7 + 0.6 * energy) });
    }
  }
  const snow = vibe.snow ?? (under || airless ? 0 : cold > 0.5 || layout === 'alpine' && r.chance(0.7) ? r.range(0.7, 1) : 0);
  // A painted skyline on the horizon where the view is open.
  const open = ['coast', 'mirror', 'floes', 'lavafield', 'lake'].includes(layout), far = open && r.chance(0.8) ? choose(r, SKYLINES, (q) => Math.pow(dot(tags, q[1]), 2)) : null;
  const skyline = far && dot(tags, far[1]) > 0.15 ? far[0] * 10 + r.int(0, 9) : -1;
  return {
    skyline,
    v: 1, seed: s, name: vibe.name || title(r, tags, layout, hero), layout, palette: pal, sky, weather, elements, snow, theme: theme?.id,
    wind: 0.35 + 0.6 * energy + (tags.storm ? 0.4 : 0), fog: vibe.fog ?? r.range(0.75, 1.3), light: { tempo: vibe.tempo || 76, energy },
  };
}

// What a recipe used, for the recently-seen list.
export function fingerprint(recipe) {
  return [`l:${recipe.layout}`, `p:${recipe.palette.id}`, `t:${recipe.theme}`, ...recipe.elements.map((e) => `a:${e.id}`)];
}
