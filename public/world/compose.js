// Picks a layout, palette, sky, weather and artifacts that belong together and returns a recipe.
import { rng, hashString } from './kit.js';
import { ARTIFACTS, ICONS, PROPS, SURREAL } from './artifacts.js';
import { LAYOUT_NAMES, PLACES, allowed } from './layouts.js';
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
  waterfront: { city: 1.1, romance: 0.7, water: 0.6, dreamy: 0.5, melancholy: 0.5, luxury: 0.5, travel: 0.3, urban: 0.5, hope: 0.3 },
  docks: { harbor: 1, industrial: 1, water: 0.4, danger: 0.5, lonely: 0.4, travel: 0.4, urban: 0.3, dark: 0.3 },
  hilltown: { harbor: 0.7, cozy: 0.8, romance: 0.7, travel: 0.7, tropical: 0.4, ancient: 0.3, hope: 0.4, water: 0.4 },
  beach: { tropical: 1.1, ocean: 0.9, party: 0.5, romance: 0.5, childhood: 0.4, hope: 0.4, water: 0.6, lonely: 0.3 },
  estate: { urban: 1.1, suburban: 0.6, lonely: 0.5, childhood: 0.6, melancholy: 0.5, danger: 0.4, city: 0.4, sport: 0.4 },
  citypark: { urban: 0.5, nature: 0.7, romance: 0.7, lonely: 0.6, melancholy: 0.5, city: 0.5, childhood: 0.4, cozy: 0.4, hope: 0.4 },
  railyard: { train: 1.3, industrial: 0.9, urban: 0.6, lonely: 0.6, travel: 0.7, danger: 0.4, melancholy: 0.3 },
  highway: { vehicle: 1.2, roadtrip: 1, travel: 0.8, city: 0.5, urban: 0.5, danger: 0.4, lonely: 0.4, retro: 0.3, tech: 0.3 },
  alley: { urban: 1.1, neon: 1, cyber: 0.7, eastern: 0.6, danger: 0.6, city: 0.5, dark: 0.5, spooky: 0.3, lonely: 0.3, party: 0.3 },
  oldtown: { cozy: 1, romance: 0.7, medieval: 0.6, city: 0.4, winterholiday: 0.8, gothic: 0.5, melancholy: 0.4, travel: 0.4, music: 0.3 },
  suburbia: { suburban: 1.4, childhood: 0.8, melancholy: 0.5, lonely: 0.5, cozy: 0.6, rural: 0.3, winterholiday: 0.4, retro: 0.3 },
  desertroad: { roadtrip: 1.3, desert: 1, lonely: 0.8, vehicle: 0.7, travel: 0.7, retro: 0.4, dark: 0.2 },
  terraces: { eastern: 1.1, nature: 0.6, rural: 0.7, sacred: 0.6, flower: 0.5, mountain: 0.3 },
};

const COUSINS = { street: ['alley', 'estate', 'waterfront', 'highway', 'oldtown', 'railyard'], rooftops: ['waterfront', 'highway'], valley: ['suburbia', 'citypark', 'estate'], coast: ['beach', 'hilltown', 'docks', 'waterfront'], dunes: ['desertroad'], lake: ['citypark'] };

// Song pieces that are ordinary houses and street life.
const STREETWISE = new Set(['cinema', 'coffee_shop', 'pizza', 'supermarket', 'school', 'hospital', 'courthouse', 'bench', 'swingset', 'basketball', 'beachbar', 'pool', 'surfboards', 'church_neon', 'smoke_stack', 'rollerink', 'prison', 'barricade', 'christmastree', 'snowman', 'iceRink']);
const WET = new Set(['coast', 'lake', 'mirror', 'floes', 'canyon', 'lavafield', 'waterfront', 'docks', 'hilltown']);

// --- Songs that were read -------------------------------------------------
const ids = (text) => new Set(text.split(' '));
// What grows, lies or falls in a scene follows from its climate, so nothing turns up where it cannot be.
const PLANTS = {
  winter: 'pine deadtree fallenlog boulders iceshards pinebranch', autumn: 'maple oak birch fallenlog grass pumpkins maplebranch', spring: 'cherry birch willow flowers lavender grass reeds cherrybranch',
  summer: 'roundtree oak birch pine willow grass fern flowers reeds', tropical: 'palm palmstreet bamboo fern mangrove flowers lotus vines', dry: 'cactus joshua acacia boulders hoodoo', grim: 'deadtree pine roots reeds fallenlog boulders',
  sea: 'kelp coral anemones seagrass tubeworms', barren: 'boulders basalt iceshards',
};
const WARM_ONLY = ids('palm palmstreet cactus joshua acacia baobab mangrove bamboo surfboards beachbar pool hay sunflowers lavender poppies flowers lotus butterflies camels elephants cherry cherrybranch');
const COLD_ONLY = ids('igloo snowman iceberg iceshards penguins');
const COOL = ids('britain northeurope france easteurope'); // no palms by the North Sea
const GREY = ids('silver-gelatin ink-and-paper'); // no red leaves in a black and white film
const DRY = ids('dunes canyon desertroad');
// The same in one part of the world: what grows there instead.
const NATIVE = {
  africa: { tropical: 'acacia palm baobab grass fern', dry: 'acacia baobab palm boulders grass', summer: 'acacia palm baobab grass' }, arabia: { tropical: 'palm acacia flowers', dry: 'palm acacia boulders', summer: 'cypress palm roundtree grass' },
  india: { tropical: 'palm roundtree bamboo fern lotus flowers', dry: 'acacia palm boulders grass' }, mediterranean: { summer: 'cypress pine roundtree grass lavender', dry: 'cypress roundtree boulders grass', tropical: 'palm cypress flowers grass' },
  france: { summer: 'cypress roundtree lavender oak grass poppies' }, eastasia: { summer: 'pine bamboo maple grass flowers', tropical: 'bamboo palm fern lotus' }, britain: { summer: 'oak roundtree willow grass flowers', dry: 'grass boulders roundtree' },
  latin: { summer: 'palm roundtree grass flowers cactus', tropical: 'palm fern roundtree flowers bamboo' }, northeurope: { dry: 'grass boulders pine' }, easteurope: { dry: 'grass boulders birch', summer: 'birch pine oak grass sunflowers' },
};
// Houses that may stand between the pieces of a song without being looked at.
// town: along a street, old: in the narrow old town and by the harbour, quiet: with a garden, lively: only where the song is awake, low: no towers, so the camera over the roofs flies lower.
const HOMES = {
  america: { town: 'brownstone tenement mainstreet hotel shopfront', old: 'mainstreet', quiet: 'suburb', lively: 'bar arcade neonsign diner coffee_shop' },
  britain: { town: 'terracerow pub', quiet: 'terracerow', lively: 'pub', low: true }, northeurope: { town: 'stuccohouse gablehouse', old: 'gablehouse', quiet: 'suburb', lively: 'bar coffee_shop neonsign', low: true },
  france: { town: 'parishouse', quiet: 'suburb', lively: 'coffee_shop', low: true }, mediterranean: { town: 'plasterhouse', lively: 'coffee_shop', low: true }, easteurope: { town: 'balkanhouse', quiet: 'izba', lively: '', low: true },
  latin: { town: 'colonialhouse', lively: '', low: true }, caribbean: { town: 'colonialhouse', lively: '', low: true }, africa: { town: 'townshop', lively: '', low: true }, arabia: { town: 'ottomanhouse medinahouse', quiet: 'medinahouse', lively: '', low: true },
  india: { town: 'bazaarhouse', lively: '', low: true }, eastasia: { town: 'ramenshop machiya arcade blockhouse', old: 'machiya', quiet: 'machiya suburb', lively: 'ramenshop arcade neonsign bar' },
  anywhere: { town: 'tenement shopfront stuccohouse hotel', old: 'gablehouse balkanhouse', quiet: 'suburb', lively: 'bar neonsign coffee_shop' },
};
export const REGIONS = Object.keys(HOMES);
const ROWS = new Set(['street', 'alley', 'waterfront', 'rooftops', 'oldtown', 'suburbia', 'estate', 'docks', 'railyard', 'hilltown']);
const TOWERS = 'tower glasstower artdeco cybertower tenement blockhouse hotel', URBAN = ['city', 'urban', 'neon', 'cyber', 'industrial', 'tech', 'luxury'];
const lowRoofs = (region, tags) => HOMES[region]?.low && !(tags.cyber > 0.5);
function housesOf(layout, region, tags) {
  const H = HOMES[region], old = H.old || H.town, low = lowRoofs(region, tags);
  if (region === 'arabia' && tags.desert > 0.4 && !['estate', 'docks', 'railyard'].includes(layout)) return 'medinahouse';
  return { street: H.town, alley: H.town, waterfront: H.town, rooftops: low ? H.town : TOWERS, oldtown: old, suburbia: H.quiet || H.town, estate: 'blockhouse', docks: 'containers warehouse', railyard: 'warehouse containers', hilltown: old }[layout] || '';
}
const ROOM = { street: 15, alley: 15, waterfront: 16, rooftops: 30, oldtown: 26, suburbia: 10, estate: 12, docks: 7, railyard: 5, hilltown: 9 };
// Quiet company in open country: what belongs to the place, and what stands there when the song is dark.
const DARK = { valley: 'deadtree graveyard', lake: 'deadtree', forest: 'roots fallenlog deadtree', citypark: 'deadtree', coast: 'deadtree boulders', swamp: 'roots deadtree', canyon: 'boulders', highway: 'warehouse', desertroad: 'boulders', alpine: 'boulders', terraces: 'deadtree' };
const COMPANY = { valley: 'hay cottage gazebo campfire', lake: 'cabin campfire gazebo', forest: 'cabin campfire roots', citypark: 'gazebo', highway: 'warehouse gasstation', desertroad: 'gasstation billboard', terraces: 'cottage', alpine: 'cabin', swamp: 'roots', canyon: 'boulders', coast: 'lighthouse cottage' };
const VISITS = {
  america: { valley: 'barn hay watertower campfire', highway: 'motel gasstation billboard', desertroad: 'trailer billboard motel' }, britain: { valley: 'cottage hay stonebridge' }, northeurope: { valley: 'cottage hay windmill' }, france: { valley: 'cottage hay gazebo' },
  mediterranean: { valley: 'plasterhouse chapel ruins', coast: 'plasterhouse ruins chapel', lake: 'plasterhouse chapel', desertroad: 'plasterhouse gasstation' }, easteurope: { valley: 'izba hay', lake: 'izba', forest: 'izba campfire', alpine: 'izba' },
  latin: { valley: 'colonialhouse chapel', coast: 'colonialhouse chapel', lake: 'colonialhouse', desertroad: 'chapel gasstation' }, caribbean: { valley: 'colonialhouse', coast: 'colonialhouse', lake: 'colonialhouse', desertroad: 'gasstation' },
  africa: { valley: 'townshop campfire', coast: 'townshop', lake: 'townshop campfire', desertroad: 'townshop', highway: 'gasstation', terraces: '' }, arabia: { valley: 'medinahouse campfire', coast: 'medinahouse lighthouse', lake: 'campfire', desertroad: 'medinahouse yurtcamp' },
  india: { valley: 'campfire', coast: 'lighthouse', lake: 'stupa', terraces: '', desertroad: 'gasstation' }, eastasia: { valley: 'machiya shrine', coast: 'torii lighthouse', lake: 'machiya torii', forest: 'shrine', terraces: 'machiya shrine', citypark: 'gazebo', highway: 'warehouse gasstation' }, anywhere: {},
};
const isDark = (tags) => Math.max(tags.dark || 0, tags.spooky || 0, tags.danger || 0, tags.gothic || 0) > 0.45;
const companyOf = (layout, region, tags) => (isDark(tags) ? DARK : { ...COMPANY, ...VISITS[region] })[layout] || '';
// Things from a table or a pocket. As big as a house they look clumsy, so they become a sculpture on a square.
const STATUES = ids('telephone clockface trumpet drums cocktail guitar radio basketball microphone saxophone violin headphones boombox cassette vinyl jukebox lighter matchstick dice highheel sunglasses polaroid hourglass books trophy champagne teddybear');
// People and what they sit on stay the size of people.
const LIFESIZE = { bench: 0.6, phonebooth: 1.1, umbrella_couple: 0.7, rainwindow: 0.55, swingset: 0.8 };
function statue(id, rows) {
  const [w, h] = ARTIFACTS.get(id).size;
  if (id === 'basketball') return { scale: 0.45, opts: { plinth: 0.2 } };
  return { scale: Math.min((rows ? 7.5 : 11) / h, (rows ? 10 : 15) / w), opts: { plinth: rows ? 1.6 : 2 } };
}
const SKYLINE = ids('street alley waterfront rooftops highway citypark railyard estate docks');
// Second and third lane for things that pass, where the first one is not alone on the road or the water.
const LANES = { street: [0, -0.55], alley: [0, -0.5], oldtown: [0, -0.55], suburbia: [0, -0.5], highway: [0, -0.41], desertroad: [0, 0.49], railyard: [0], undersea: [0, 1], coast: [0, 1], lake: [0, 1], mirror: [0, 1], waterfront: [0, 1] };

// How full and awake a scene is: 0 one light in the dark, 1 everybody is out.
function lifeOf(tags, energy, valence) {
  const t = (k) => tags[k] || 0;
  return Math.min(1, Math.max(0, 0.12 + 0.5 * energy + 0.42 * valence + 0.12 * (t('party') + t('carnival')) - 0.22 * Math.max(t('lonely'), t('melancholy'))));
}

function climateOf(tags, vibe, layout) {
  if (layout === 'undersea') return 'sea';
  if (layout === 'crater' || layout === 'lavafield') return 'barren';
  if (DRY.has(layout)) return 'dry';
  const hotland = ['africa', 'caribbean', 'india', 'arabia'].includes(vibe.region);
  const t = (k) => tags[k] || 0, scenes = vibe.scenes?.length ? vibe.scenes : [vibe], asked = new Set(scenes.flatMap((s) => s.want || []));
  const falls = (list, what) => (list || []).some((w) => what.test(w.type || w)), often = (what) => scenes.filter((s) => falls(s.weather, what)).length / scenes.length;
  const cold = t('snow') + t('ice') + t('winterholiday'), hot = t('tropical') + t('desert');
  // Leaves, blossoms or lavender in the scene itself say more than a faint hint of winter among the tags.
  const mild = cold < 0.9 && layout !== 'alpine' && !falls(vibe.weather, /snow|blizz/) && (falls(vibe.weather, /leaves|petals|fireflies/) || (vibe.want || []).some((id) => WARM_ONLY.has(id)));
  if (!mild && cold >= hot && (cold > 0.5 || falls(vibe.weather, /snow|blizz/) || often(/snow|blizz/) >= 0.5 || layout === 'alpine' || layout === 'floes')) return 'winter';
  if (hotland) return vibe.region === 'arabia' || t('desert') > 0.4 ? 'dry' : 'tropical';
  if (t('tropical') > 0.3 || cold < 0.3 && !COOL.has(vibe.region) && ['palm', 'palmstreet', 'palmsneon', 'beachbar', 'surfboards'].some((id) => asked.has(id))) return 'tropical';
  if (t('desert') > 0.5 && (ROWS.has(layout) || layout === 'highway')) return 'dry';
  if (often(/leaves/) > 0 || asked.has('maple') || asked.has('pumpkins') || vibe.palette === 'harvest' && (t('rural') > 0 && t('nature') > 0 || t('melancholy') > 0.6)) return GREY.has(vibe.palette) ? 'grim' : 'autumn';
  if (t('dark') + t('spooky') + t('gothic') > 0.8) return 'grim';
  if (often(/petals/) > 0 || asked.has('cherry') || t('flower') > 0.4) return 'spring';
  return 'summer';
}

// Puts what the song asked for in front: three landmarks along the ride, so that one of them is always in view, the rest between them.
// Everything else is background and gets less the quieter the song is.
const FAST = new Set(['sportscar', 'motorbikes']); // small and quick, so they get the lane in front
function cast(r, { want, avoid, layout, tags, life, climate, rain, score, region }) {
  const out = [], used = new Set(want), wet = WET.has(layout), rows = ROWS.has(layout), houses = housesOf(layout, region, tags), company = companyOf(layout, region, tags), green = NATIVE[region]?.[climate] || PLANTS[climate];
  const can = (id, role) => { const a = ARTIFACTS.get(id); return a.roles.includes(role) && allowed(a, layout, role); };
  const add = (id, role, count = 1, more = {}) => out.push({ id, role, count, ...more });
  const plant = (id) => ARTIFACTS.get(id).roles.includes('scatter') && !can(id, 'hero');
  const stands = want.filter((id) => can(id, 'hero') || can(id, 'mid')), first = stands[0], rank = (id) => (id === first ? 0 : can(id, 'hero') ? 1 : plant(id) ? 3 : 2);
  const order = stands.map((id, i) => [rank(id), i, id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[2]);
  // The same landmark twice in one picture looks like a mistake, so something else stands between the two if the song has more to show.
  const calm = `${houses} ${company} ${climate === 'barren' ? '' : green}`.split(' ').find((id) => ARTIFACTS.has(id) && !used.has(id) && !avoid.has(id) && (houses.includes(id) || can(id, 'mid'))), alone = !calm || want.length === 1 && layout !== 'mirror';
  const lead = order.length > 2 ? order.slice(0, 3) : order.length === 2 ? [order[0], order[1], order[0]] : order.length ? [order[0], alone ? order[0] : calm, order[0]] : [];
  if (lead.length && ['lake', 'alpine', 'desertroad'].includes(layout)) lead.push(lead.splice(1, 1)[0]); // there the middle is the last to be filled
  for (const id of lead) {
    if (id === calm) { add(id, 'hero'); continue; }
    if (STATUES.has(id)) { add(id, 'hero', 1, statue(id, rows)); continue; }
    if (LIFESIZE[id]) { add(id, 'hero', 1, { scale: LIFESIZE[id] }); continue; }
    const [w, h] = ARTIFACTS.get(id).size;
    // Small things are built larger than life, or nobody would notice them. Between houses there is a limit to that.
    add(id, 'hero', 1, { scale: Math.min(id === 'stonebridge' ? 0.85 : h < 11 ? 1.8 : rows ? 1.3 : 1.55, Math.max(id === 'stonebridge' ? 0.8 : 0.92, 23 / Math.max(h, w * 0.7))) * r.range(0.97, 1.05) });
  }
  for (const id of order.slice(3)) if (STATUES.has(id)) { if (can(id, 'mid')) add(id, 'mid', 1, statue(id, rows)); } else add(id, 'mid', rows ? 3 : 2);
  for (const id of order) if (order.length < 4 && can(id, 'mid') && !(rows && LIFESIZE[id]) && (plant(id) || ARTIFACTS.get(id).size[1] < 11)) add(id, 'mid', 3);
  const lanes = LANES[layout] || [0, -1], passing = want.filter((id) => !stands.includes(id) && can(id, 'mover')), first0 = want[0];
  passing.forEach((id, i) => { const lead = i === 0 && !stands.length || id === first0; add(id, 'mover', 1, { lane: FAST.has(id) && lanes[1] < 0 ? lanes[1] : lanes[i % lanes.length], opts: { lead } }); if (passing.length === 1 && !FAST.has(id) && lanes[1] !== undefined && ARTIFACTS.get(id).size[0] < 40) add(id, 'mover', 1, { lane: lanes[1] }); });
  for (const id of want) {
    if (can(id, 'scatter')) add(id, 'scatter', { forest: 90, alpine: 60, street: 12 }[layout] || 34);
    if (can(id, 'near') && ARTIFACTS.get(id).size[1] <= 7) add(id, 'near', !stands.includes(id) ? 4 : rows ? 3 : 1);
    if (!stands.includes(id) && !passing.includes(id) && can(id, 'sky')) add(id, 'sky', 3);
    if (!stands.includes(id) && can(id, 'back')) { add(id, 'mid', 4); add(id, 'back', 18); }
  }

  const free = (list, role) => list.split(' ').filter((id) => !used.has(id) && !avoid.has(id) && ARTIFACTS.get(id) && (role === 'any' || can(id, role)));
  const fill = (list, role, count) => { const pool = free(list, role); if (!pool.length || count < 1) return; const id = choose(r, pool, (x) => 0.02 + score(ARTIFACTS.get(x))); used.add(id); add(id, role, Math.round(count)); };
  const dreamt = ['dreamy', 'magic', 'fantasy', 'abstract', 'space', 'alien', 'crystal'].some((t) => tags[t]);
  if (rows) {
    const room = (layout === 'rooftops' && lowRoofs(region, tags) ? 15 : ROOM[layout]) * (layout === 'oldtown' || layout === 'rooftops' || layout === 'hilltown' ? 1 : 0.55 + 0.5 * life), kinds = Math.min(free(houses, 'any').length || 1, 3), loud = life > 0.6 && (layout === 'street' || layout === 'alley' || layout === 'waterfront');
    if (!free(houses, 'any').length) add(houses.split(' ')[0], 'mid', Math.round(room));
    else for (let i = 0; i < kinds; i++) { const pool = free(houses, 'any'), id = choose(r, pool, (x) => 0.02 + score(ARTIFACTS.get(x))); used.add(id); add(id, 'mid', Math.ceil(room / kinds)); }
    if (loud) for (let i = 0; i < 2; i++) fill(HOMES[region].lively, 'mid', 1);
  } else {
    if (climate !== 'winter' && (life > 0.4 || isDark(tags) || layout === 'mirror')) fill(company, 'mid', 1 + life);
    if (life > 0.72) fill(company, 'mid', 1);
  }
  if (layout === 'hilltown') add('hillhouse', 'back', 78);
  else if (layout === 'oldtown') add('roofscape', 'back', 28);
  else if (SKYLINE.has(layout) && (!['docks', 'railyard', 'highway'].includes(layout) || URBAN.some((t) => tags[t]))) {
    // Skyscrapers close the view in America and the Far East, and wherever the song wants tomorrow. Elsewhere it is roofs and what rises above them.
    const small = layout === 'estate' || layout === 'railyard' || layout === 'docks', far = small ? 9 : 13, big = Math.max(...['city', 'neon', 'cyber', 'luxury', 'tech'].map((t) => tags[t] || 0)), high = region === 'america' ? Math.max(big, tags.urban || 0) > 0.3 : region === 'eastasia' ? layout !== 'suburbia' : tags.cyber > 0.5;
    if (high) { fill(TOWERS.split(' ').slice(0, 4).concat('cityblock').join(' '), 'back', far + 9 * life); if (layout !== 'estate') fill('cityblock tower artdeco glasstower cybertower', 'back', 5 + 13 * life); }
    else { if (region === 'anywhere' && big > 0.4) fill('cityblock tower', 'back', 6); add('roofscape', 'back', layout === 'rooftops' && lowRoofs(region, tags) ? 120 : small ? 22 : 30); }
  }
  if (layout === 'forest') add('thicket', 'back', isDark(tags) ? 40 : 26);
  const land = layout === 'crater' || layout === 'mirror' || layout === 'floes' || layout === 'lavafield' ? PLANTS.barren + (dreamt ? ' crystals' : '') : layout === 'forest' && isDark(tags) ? 'pine deadtree fallenlog roots' : green;
  if (!rows || layout === 'hilltown' || layout === 'suburbia') {
    const cover = { forest: isDark(tags) ? [104, 50, 24] : [96, 48, 26], swamp: [70, 50], undersea: [90, 70, 40], dunes: [14], crater: [20], alpine: [70, 20], suburbia: [16], hilltown: [40], citypark: [30, 18], desertroad: [30, 12], canyon: [40, 16], floes: [20], highway: [16], beach: [10], coast: [44, 20], lavafield: [30] }[layout] || [46, 24, 14];
    const thin = layout === 'forest' || layout === 'swamp' || layout === 'undersea' ? (isDark(tags) ? 1 : 0.75 + 0.25 * life) : 0.4 + 0.65 * life;
    for (const n of cover) fill(land, 'scatter', n * thin * r.range(0.85, 1.15));
    if (life > 0.25 && !out.some((e) => e.role === 'mid')) fill(land, 'mid', 2);
  }
  if (layout === 'forest' && isDark(tags) && !avoid.has('pine')) add('pine', 'near', 5);
  if (!wet && !out.some((e) => e.role === 'near') && r.chance(0.3 + 0.5 * life)) { const low = land.split(' ').filter((id) => { const a = ARTIFACTS.get(id); return a.hang || a.size[1] <= 6; }).join(' '); fill(low, 'near', 1 + life); }
  // Company on the way, only if the song did not bring its own.
  if (!passing.length && !rows && !rain && r.chance(0.7 * life)) fill(({ autumn: 'geese', grim: 'bats owls', summer: 'birds', spring: 'birds', tropical: 'birds', sea: 'fishschool' })[climate] || '', 'mover', 1);
  if (!passing.includes('fireworks') && !rain && life > 0.9 && (tags.party || tags.carnival) && r.chance(0.5)) fill('fireworks', 'mover', 1);
  return out;
}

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

function palette(r, tags, vibe, recent, life) {
  const base = (vibe.palette && PALETTES.find((p) => p.id === vibe.palette)) || choose(r, PALETTES, (p) => Math.pow(0.12 + dot(tags, p.tags), 2.4) * (recent.has(`p:${p.id}`) ? 0.08 : 1));
  // Sad songs lose colour and light, happy ones gain both.
  const joy = vibe.valence ?? 0.5, song = life !== undefined, dh = r.range(-0.028, 0.028), ds = song ? r.range(0.96, 1.04) * (0.62 + 0.3 * joy + 0.28 * life) : r.range(0.88, 1.1), bright = song ? 0.7 + 0.28 * joy + 0.16 * life : 0.9 + 0.2 * joy, out = { id: base.id };
  for (const key of ['top', 'mid', 'low', 'ground', 'accent', 'accent2', 'window', 'moon']) out[key] = vary(base[key], key === 'window' || key === 'moon' ? dh * 0.4 : dh, ds, key === 'mid' || key === 'low' ? bright : song && (key === 'ground' || key === 'window') ? 0.4 + 0.6 * bright : 1);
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
const PLACE = { coast: ['Shore', 'Isles', 'Bay'], lake: ['Lake', 'Shallows'], valley: ['Fields', 'Meadow', 'Hills'], street: ['Avenue', 'Boulevard', 'Mile'], rooftops: ['Skyline', 'Heights', 'Rooftops'], canyon: ['Canyon', 'Gorge'], dunes: ['Dunes', 'Sands'], alpine: ['Peaks', 'Pass', 'Summit'], forest: ['Woods', 'Hollow', 'Glade'], swamp: ['Marsh', 'Bayou'], undersea: ['Reef', 'Depths', 'Trench'], skyisles: ['Isles', 'Archipelago'], crater: ['Crater', 'Mare', 'Basin'], mirror: ['Mirror', 'Stillness', 'Salt Sea'], lavafield: ['Caldera', 'Forge', 'Cinders'], floes: ['Floes', 'Pack Ice'], terraces: ['Terraces', 'Steps'], waterfront: ['Riverside', 'Quay', 'Promenade'], docks: ['Docks', 'Pier Nine', 'Cargo Yard'], hilltown: ['Harbour Town', 'Hillside'], beach: ['Beach', 'Shoreline'], estate: ['Estate', 'Courtyard', 'Blocks'], citypark: ['Park', 'Gardens'], railyard: ['Rail Yard', 'Sidings'], highway: ['Motorway', 'Ring Road', 'Exit'], alley: ['Alley', 'Backstreet', 'Passage'], oldtown: ['Old Town', 'Market Square'], suburbia: ['Suburb', 'Cul-de-Sac', 'Avenue'], desertroad: ['Highway', 'Long Road'] };

function title(r, tags, layout, hero) {
  const words = Object.entries(tags).filter(([k]) => ADJ[k]).sort((a, b) => b[1] - a[1]).slice(0, 4).flatMap(([k]) => ADJ[k]);
  const adj = words.length ? r.pick(words) : r.pick(['Midnight', 'Silver', 'Silent']), place = r.pick(PLACE[layout]);
  const n = hero?.name;
  const forms = n ? [`${adj} ${n}`, `${n} of the ${adj} ${place}`, `The ${adj} ${place}`, `${place} of the ${n}`, `${n}, ${adj} ${place}`] : [`The ${adj} ${place}`];
  const short = forms.filter((f) => f.length <= 30);
  return r.pick(short.length ? short : [`The ${adj} ${place}`]);
}

// recent: Set of 'a:<artifact>', 'l:<layout>', 'p:<palette>', 't:<theme>' used lately.
export function compose(seed, vibe = {}, recent = new Set()) {
  const r = rng(typeof seed === 'string' ? hashString(seed) : seed), s = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
  let tags = { ...(vibe.tags || {}) }, theme = null;
  const focus = !!(vibe.focus || vibe.want?.length), region = focus ? (HOMES[vibe.region] ? vibe.region : 'anywhere') : undefined;
  // A song without tags stays neutral, a theme would bring pieces nobody asked for.
  if (focus && !Object.keys(tags).length) tags = { nature: 0.2, city: 0.2, travel: 0.2 };
  if (!Object.keys(tags).length) {
    theme = choose(r, THEMES, (t) => (recent.has(`t:${t.id}`) ? 0 : 1));
    tags = { ...theme.tags };
    if (r.chance(0.45)) { const other = r.pick(THEMES); for (const k in other.tags) tags[k] = Math.max(tags[k] || 0, other.tags[k] * 0.45); }
  }
  const want = [...(vibe.want || []), ...(theme?.want || [])].filter((id) => ARTIFACTS.has(id)), avoid = new Set(vibe.avoid || []);
  // A street can just as well be the lane behind it, as long as everything asked for fits there.
  const asked = vibe.layouts?.length ? vibe.layouts : theme?.layouts || LAYOUT_NAMES;
  const layouts = vibe.focus ? asked : [...new Set(asked.flatMap((l) => [l, ...(COUSINS[l] || []).filter((c) => want.every((id) => allowed(ARTIFACTS.get(id), c, ARTIFACTS.get(id).roles[0])))]))];
  const layout = choose(r, layouts, (l) => Math.pow(0.03 + dot(tags, LAYOUT_TAGS[l] || {}), 2.2) * (recent.has(`l:${l}`) ? 0.12 : 1));
  // A song with wishes of its own is staged, the endless ride is left to chance.
  const life = focus ? lifeOf(tags, vibe.energy ?? 0.5, vibe.valence ?? 0.5) : undefined, climate = focus ? climateOf(tags, { ...vibe, region }, layout) : null;
  // All scenes of a song share one set of colours.
  const pal = palette(focus ? rng(hashString(JSON.stringify([vibe.tags, vibe.palette, vibe.energy, vibe.valence]))) : r, tags, { ...theme, ...vibe }, recent, life), sky = skyFor(r, tags, { ...theme, ...vibe }, pal, layout);
  // Real places have a real sky.
  if (focus && !['dreamy', 'magic', 'fantasy', 'abstract', 'space', 'alien'].some((t) => tags[t])) { sky.nebula *= 0.25; if (!tags.ice && !tags.snow) sky.aurora = 0; }
  if (focus && !tags.storm) sky.clouds *= 1.25 - 0.8 * (vibe.valence ?? 0.5);
  if (focus && layout !== 'crater') { sky.stars *= 0.35 + 0.65 * life; sky.galaxy *= 0.3 + 0.7 * life; if (life < 0.45) sky.meteors = 0; }
  // Snow mirrors the sky. Under a red one it would look like candy, so the light over it turns to dusk and only the horizon stays warm.
  if (focus && (layout === 'alpine' || climate === 'winter') && ((pal.mid >> 16) & 255) > (pal.mid & 255) * 0.9 && !vibe.colors) { const mix = (a, b, t) => [16, 8, 0].reduce((s, q) => s | Math.round(((a >> q) & 255) * (1 - t) + ((b >> q) & 255) * t) << q, 0); pal.mid = mix(pal.mid, 0x34406c, 0.75); pal.low = mix(pal.low, 0xc8a8a0, 0.45); pal.ground = mix(pal.ground, 0x4a5670, 0.6); pal.moon = mix(pal.moon, 0xe4ecff, 0.8); }
  const energy = vibe.energy ?? r.range(0.25, 0.75);

  const all = [...ARTIFACTS.values()], used = new Set(), elements = [];
  const fits = (a, role) => a.roles.includes(role) && !used.has(a.id) && !avoid.has(a.id) && allowed(a, layout, role);
  // Similarity counts what an artifact is not about as well, and the landform has a say.
  const place = LAYOUT_TAGS[layout] || {};
  const match = (a) => { let n = 0; for (const k in a.tags) n += a.tags[k] ** 2; n = Math.sqrt(n) || 1; return (dot(tags, a.tags) / n) * (0.55 + Math.min(1, dot(place, a.tags) / n)); };
  const score = (a) => Math.pow(match(a), 2.4) * (PROPS.has(a.id) ? 0.6 : 1) * (recent.has(`a:${a.id}`) ? 0.06 : 1) * (a.rare ?? 1);
  let hero;
  if (focus) {
    const wrong = climate === 'winter' ? WARM_ONLY : climate === 'tropical' || climate === 'dry' ? COLD_ONLY : new Set();
    const fitting = want.filter((id) => ARTIFACTS.get(id).roles.some((role) => allowed(ARTIFACTS.get(id), layout, role))), kept = fitting.filter((id) => !wrong.has(id));
    if (!fitting.length) fitting.push(choose(r, all.filter((a) => fits(a, 'hero') && !PROPS.has(a.id) && !ICONS.has(a.id) && !SURREAL.has(a.id) && !wrong.has(a.id)), score).id);
    elements.push(...cast(r, { want: [...new Set(kept.length ? kept : fitting)], avoid, layout, tags, life, climate, region, rain: (vibe.weather || []).some((w) => /rain|drizzle|blizz/.test(w.type || w)), score })); hero = ARTIFACTS.get(elements[0]?.id);
  } else {
    // A few places have houses that make them what they are.
    const locals = { estate: 'blockhouse', suburbia: 'suburb', oldtown: 'gablehouse', docks: 'containers', railyard: 'warehouse', desertroad: 'powerline' };
    const electric = Math.max(0, ...['neon', 'cyber', 'city', 'urban', 'party', 'retro', 'carnival', 'music'].map((t) => tags[t] || 0));
    // Towns bring their own traffic, and giant props would dwarf them.
    const town = !!PLACES[layout], ownTraffic = (a) => a.roles.includes('mover') && (layout === 'beach' && !a.roles.includes('sky')) || a.roles.includes('mover') && !a.roles.includes('sky') && (a.tags.train || a.tags.vehicle || a.tags.travel) && !(a.tags.harbor || a.tags.ocean || a.tags.water);
    const misfit = (a) => (town && (PROPS.has(a.id) && !STREETWISE.has(a.id) || ownTraffic(a))) || (a.tags.neon >= 0.6 && electric < 0.4) || a.id === 'paparazzi';
    const take = (role, count, extra = {}) => {
      const wanted = want.find((id) => fits(ARTIFACTS.get(id), role));
      let pool = all.filter((a) => fits(a, role) && !misfit(a) && !(role === 'near' && WET.has(layout) && a.size[1] > 5 && !a.hang)); if (!wanted && !pool.length) return null;
      const best = Math.max(0, ...pool.map(match)); pool = pool.filter((a) => match(a) >= Math.max(0.1, best * 0.42));
      if (!wanted && !pool.length) return null;
      const a = wanted ? ARTIFACTS.get(wanted) : choose(r, pool, score);
      if (role === 'mid' && !(a.tags.city || a.tags.urban || a.tags.suburban || a.roles.includes('scatter'))) count = Math.min(count, 2);
      used.add(a.id); elements.push({ id: a.id, role, count, ...extra }); return a;
    };
    hero = take('hero', 1, { scale: r.range(0.95, 1.15) });
    take('hero', 1, { scale: r.range(0.8, 1) }); if (r.chance(0.6) && !['lake', 'alpine', 'desertroad'].includes(layout)) take('hero', 1, { scale: r.range(0.7, 0.95) });
    const dense = { street: [6, 5, 4, 3], rooftops: [14, 10, 8], alley: [7, 6, 5, 4], oldtown: [8, 8, 7, 6], suburbia: [6, 4, 3], highway: [3, 2, 2], waterfront: [6, 5, 4, 4], docks: [5, 4, 3], hilltown: [4, 4, 3], beach: [2, 1], estate: [7, 5, 3], citypark: [2, 2, 1], railyard: [3, 3, 2], desertroad: [1, 1], forest: [3, 2, 2], mirror: [2, 1], dunes: [2, 2], crater: [2, 2], skyisles: [3, 2, 2, 1], alpine: [2, 2] }[layout] || [3, 2, 2];
    if (locals[layout] && !used.has(locals[layout])) { used.add(locals[layout]); elements.push({ id: locals[layout], role: 'mid', count: { estate: 9, suburbia: 7, oldtown: 14 }[layout] || 3 }); }
    for (const n of dense) take('mid', Math.max(1, n + r.int(-1, 1)));
    if (['street', 'rooftops', 'alley', 'waterfront', 'highway', 'citypark', 'railyard', 'estate', 'docks'].includes(layout)) { take('back', layout === 'rooftops' || layout === 'waterfront' ? 26 : 20); take('back', 18); }
    if (layout === 'hilltown') elements.push({ id: 'hillhouse', role: 'back', count: 78 });
    if (layout === 'oldtown') elements.push({ id: 'gablehouse', role: 'back', count: 30 });
    const scatter = { forest: [150, 90, 60], swamp: [90, 70, 40], undersea: [110, 90, 60], dunes: [16, 10], crater: [30, 16], street: [16, 12], alley: [], oldtown: [], suburbia: [46, 24], highway: [40, 20], waterfront: [], docks: [], hilltown: [70, 40], beach: [16, 10], estate: [22, 14], citypark: [54, 34, 20], railyard: [14], desertroad: [44, 24], rooftops: [], mirror: [], alpine: [110, 40], floes: [24, 14], lavafield: [40, 20] }[layout] || [80, 50, 30];
    for (const n of scatter) take('scatter', Math.round(n * r.range(0.7, 1.2)));
    if (r.chance(0.85)) take('near', r.int(2, 4)); if (r.chance(0.5)) take('near', r.int(1, 3));
    if (r.chance(0.45 + 0.5 * energy)) take('mover', 1); if (r.chance(0.2 + 0.4 * energy)) take('mover', 1, { lane: 1 });
    if (r.chance(0.7)) take('sky', r.int(1, 3)); if (r.chance(0.3)) take('sky', 1);
    // Anything explicitly asked for that found no role above still gets in.
    for (const id of want) { const a = ARTIFACTS.get(id); if (used.has(id) || !allowed(a, layout, a.roles[0])) continue; used.add(id); const role = a.roles.find((q) => q !== 'near') || a.roles[0]; elements.push({ id, role, count: role === 'scatter' ? 40 : 1 }); }
  }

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
  const falls = (what) => weather.some((w) => what.test(w.type));
  if (focus) {
    weather = weather.filter((w) => !(climate === 'winter' ? /petals|leaves|fireflies|spores/ : /snow|blizz/).test(w.type)).map((w) => ({ ...w, amount: w.amount * (0.6 + 0.65 * energy) }));
  }
  // Rain and snow come out of clouds, not out of a starry sky.
  if (falls(/^(rain|drizzle|snow|blizzard)$/)) { const heavy = falls(/rain|blizz/); sky.clouds = vibe.sky?.body && vibe.sky.body !== 'none' ? 0.6 : Math.max(sky.clouds, heavy ? 0.85 : 0.65); sky.stars *= heavy ? 0.12 : 0.35; sky.galaxy *= heavy ? 0 : 0.3; sky.meteors = 0; sky.nebula *= 0.3; }
  const snow = vibe.snow ?? (focus ? (climate === 'winter' && !falls(/rain|drizzle/) ? 0.9 : 0) : under || airless ? 0 : cold > 0.5 || layout === 'alpine' && r.chance(0.7) ? r.range(0.7, 1) : 0);
  // The dressing of a town reads the season and the life of a scene from the tags.
  if (focus) tags = { ...tags, [climate]: 1, life };
  const lift = focus && layout === 'rooftops' && lowRoofs(region, tags) ? 12 : 0;
  return {
    v: 1, ...(region && { region }), ...(lift && { lift }), tags, seed: s, name: vibe.name || title(r, tags, layout, hero), layout, palette: pal, sky, weather, elements, snow, theme: theme?.id,
    wind: 0.35 + 0.6 * energy + (tags.storm ? 0.4 : 0), fog: vibe.fog ?? (focus ? 1.5 - 0.7 * life + (tags.storm || tags.spooky ? 0.15 : 0) : r.range(0.75, 1.3)), light: { tempo: vibe.tempo || 76, energy },
  };
}

// What a recipe used, for the recently-seen list.
export function fingerprint(recipe) {
  return [`l:${recipe.layout}`, `p:${recipe.palette.id}`, `t:${recipe.theme}`, ...recipe.elements.map((e) => `a:${e.id}`)];
}
