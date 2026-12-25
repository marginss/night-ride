import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PALETTES as REAL_PALETTES } from '../public/world/palettes.js';
import { LAYOUT_NAMES } from '../public/world/layouts.js';
import { THEMES } from '../public/world/themes.js';
import { ARTISTBOOK } from '../src/vibe/artistbook.js';
import { GENRES } from '../src/vibe/genres.js';
import { foldTempo, resolveVibe } from '../src/vibe/index.js';
import { LEXICON } from '../src/vibe/lexicon.js';
import { fold, readEntry } from '../src/vibe/parse.js';
import { CATALOG } from '../src/vibe/placement.js';
import { ANSWERS, HOUSES, NATIVES, PIECES, STAND_INS, STAPLES, pieceFor } from '../src/vibe/pieces.js';
import { REGIONS } from '../src/vibe/regions.js';
import { applyDirection } from '../src/director.js';
import { clean, describe, SCHEMA, SYSTEM } from '../src/script.js';
import { SONGBOOK } from '../src/vibe/songbook.js';
import { BODIES, IDS, LAYOUTS, PALETTES, SKY_AMOUNTS, TAGS, WEATHER, allowed } from '../src/vibe/vocab.js';

const rows = (text) => text.split('\n').filter((l) => l.includes(' | '));
const names = (text) => new Set(rows(text).flatMap((l) => l.split(' | ')[0].split(' / ')).map(fold));
const COLOURS = new Set(['accent', 'accent2', 'low', 'mid', 'top', 'ground', 'window', 'moon']);

function check(v, label) {
  const inside = (set, list, what) => { for (const x of list) assert.ok(set.has(x), `${label}: unknown ${what} "${x}"`); };
  inside(TAGS, Object.keys(v.tags), 'tag');
  for (const x of Object.values(v.tags)) assert.ok(x >= 0 && x <= 1.2, `${label}: tag weight ${x}`);
  assert.ok(Object.keys(v.tags).length, `${label}: no tags`);
  assert.ok(v.want.length >= 1 && v.want.length <= 5, `${label}: ${v.want.length} artifacts`);
  assert.equal(new Set(v.want).size, v.want.length, `${label}: repeated artifact`);
  inside(IDS, v.want, 'artifact');
  assert.ok(v.layouts.length >= 1 && v.layouts.length <= 4, `${label}: layouts ${v.layouts}`);
  inside(LAYOUTS, v.layouts, 'layout');
  if (v.palette) inside(PALETTES, [v.palette], 'palette');
  for (const [k, c] of Object.entries(v.colors || {})) assert.ok(COLOURS.has(k) && Number.isInteger(c) && c >= 0 && c <= 0xffffff, `${label}: colour ${k}`);
  for (const w of v.weather || []) { inside(WEATHER, [w.type], 'weather'); assert.ok(w.amount >= 0 && w.amount <= 1.6); }
  for (const [k, x] of Object.entries(v.sky || {})) k === 'body' ? inside(BODIES, [x], 'sky') : assert.ok(SKY_AMOUNTS.has(k) && x >= 0 && x <= 1, `${label}: sky ${k}`);
  for (const k of ['energy', 'valence']) assert.ok(v[k] >= 0 && v[k] <= 1, `${label}: ${k} ${v[k]}`);
  for (const id of v.want) for (const l of v.layouts) assert.ok(allowed(id, l), `${label}: ${id} cannot stand in ${l}`);
  assert.ok(v.tempo >= 60 && v.tempo <= 150, `${label}: tempo ${v.tempo}`);
  if (v.fog) assert.ok(v.fog >= 0.6 && v.fog <= 1.8);
}

test('the vocabulary matches the world', () => {
  assert.deepEqual([...PALETTES].sort(), REAL_PALETTES.map((p) => p.id).sort());
  assert.deepEqual([...LAYOUTS].sort(), [...LAYOUT_NAMES].sort());
});

test('every line of the books uses known words', () => {
  const problems = [];
  for (const [book, text] of Object.entries({ SONGBOOK, ARTISTBOOK, LEXICON, GENRES })) {
    for (const line of rows(text)) {
      const found = [], e = readEntry(line, found);
      if (book === 'SONGBOOK' && !e.layouts.length) found.push('no layout');
      if (book === 'SONGBOOK' && (!e.name || e.name.split(/\s+/).length > 4)) found.push(`name "${e.name}"`);
      if (!e.want.length || !Object.keys(e.tags).length) found.push('empty');
      if (found.length) problems.push(`${book} ${line.slice(0, 50)}: ${found.join(', ')}`);
    }
  }
  assert.deepEqual(problems, []);
});

test('the books are big enough', () => {
  assert.ok(rows(SONGBOOK).length >= 500);
  assert.ok(names(ARTISTBOOK).size >= 350);
  assert.ok(names(LEXICON).size >= 900);
  assert.ok(names(GENRES).size >= 200);
});

test('ride themes are valid and distinct', () => {
  assert.ok(THEMES.length >= 110);
  assert.equal(new Set(THEMES.map((t) => t.id)).size, THEMES.length);
  assert.equal(new Set(THEMES.map((t) => t.want.join())).size, THEMES.length);
  for (const t of THEMES) {
    check({ energy: 0.5, valence: 0.5, tempo: 90, ...t, weather: t.weather?.map((type) => ({ type, amount: 1 })) }, t.id);
  }
});

test('every song in the book is found and valid', () => {
  let artist = '';
  for (const line of SONGBOOK.split('\n')) {
    if (line.startsWith('# ')) artist = line.slice(2).split(' / ')[0];
    if (!line.includes(' | ')) continue;
    const title = line.split(' | ')[0].split(' / ')[0], v = resolveVibe({ title, artists: [artist] });
    check(v, `${artist} – ${title}`);
    assert.ok(v.name, `${artist} – ${title} fell through`);
  }
});

const has = (v, ...ids) => ids.forEach((id) => assert.ok(v.want.includes(id), `${id} missing in ${v.want}`));

test('well-known songs get their own scene', () => {
  const lights = resolveVibe({ title: 'Flashing Lights (feat. Dwele)', artists: ['Kanye West', 'Dwele'], genres: ['hip-hop/rap'] });
  has(lights, 'paparazzi', 'redcarpet', 'sportscar', 'palmstreet');
  assert.deepEqual(lights.layouts, ['street']);
  has(resolveVibe({ title: 'Sweden', artists: ['C418'] }), 'cubes', 'roundtree');
  has(resolveVibe({ title: 'Blinding Lights - Remastered 2024', artists: ['The Weeknd'] }), 'sportscar', 'neonsign');
  assert.equal(resolveVibe({ title: 'Blinding Lights', artists: ['The Weeknd'] }).sky.body, 'sun');
  assert.notEqual(resolveVibe({ title: 'Hurt', artists: ['Johnny Cash'] }).name, resolveVibe({ title: 'Hurt', artists: ['Nine Inch Nails'] }).name);
  assert.equal(resolveVibe({ title: 'Hurt', artists: ['Somebody Else'] }).name, undefined);
  assert.ok(resolveVibe({ title: 'Schwarz zu Blau', artists: ['Peter Fox'] }).want.includes('tvtower'));
  assert.ok(resolveVibe({ title: 'アイドル', artists: ['YOASOBI'] }).name);
});

test('words in a title are understood', () => {
  const see = (title, ids, extra = {}) => { const v = resolveVibe({ title, artists: ['Nobody Known'], ...extra }); assert.ok(v.want.some((id) => ids.includes(id)), `${title}: ${v.want}`); return v; };
  see('Berlin', ['tvtower', 'brandenburg', 'nighttram', 'blockhouse']);
  see('Paris in the Rain', ['irontower', 'stonebridge', 'cathedral', 'streetlamp', 'rainwindow', 'umbrellas']);
  see('Pyramids of Giza', ['pyramid', 'sphinx', 'obelisk', 'camels']);
  see('Las Vegas', ['lettersign', 'palmsneon', 'goldbars', 'champagne']);
  see('Die Sonne', ['sunflowers', 'beachbar', 'palm', 'windmill']);
  see('東京', ['ramenshop', 'skytrain', 'torii', 'pagoda', 'cherry']);
  see('Лето', ['beachbar', 'surfboards', 'sunflowers', 'pool', 'ferriswheel']);
  assert.ok(see('Sommerregen', ['rainwindow', 'umbrellas', 'streetlamp', 'umbrella_couple']).weather.some((w) => w.type === 'rain'));
  assert.deepEqual(see('Coral Castle Underwater', ['coral', 'jellyfish', 'atlantis', 'fishschool', 'submarine']).layouts, ['undersea']);
  assert.ok(see('Snowfall', ['pine', 'cabin', 'snowman', 'wolves']).snow > 0);
  assert.equal(resolveVibe({ title: 'Red', artists: ['Nobody Known'] }).colors.accent, 0xff2f43);
  // Version notes are not part of the song.
  assert.deepEqual(resolveVibe({ title: 'Wolves', artists: ['X'] }).want.slice(0, 1).every((id) => ['wolves', 'pine', 'cabin'].includes(id)), true);
  assert.ok(!resolveVibe({ title: 'Table - Live in Tokyo 1999', artists: ['X'] }).want.includes('ramenshop'));
});

const ODD = [undefined, null, {}, { title: null, artists: null, album: null, genres: null, features: null, year: null }, { title: 42, artists: 'Someone' }, { title: '', artists: [] }, { title: '   ', artists: [null, 7, ''], genres: [null, 3, ''] },
  { title: '😀🎧', artists: ['🎤'] }, { title: '((([[[', artists: ['---'] }, { title: 'مدينة الليل', artists: ['فنان'] }, { title: 'कभी कभी', artists: ['गायक'] }, { title: 'ไทย', artists: ['นักร้อง'] }, { title: '꽃'.repeat(400), artists: ['가수'] },
  { title: 'a '.repeat(5000), artists: Array(200).fill('b & c') }, { title: 'constructor', artists: ['__proto__'], genres: ['toString'] }, { title: 'x', artists: [{ name: 'Daft Punk' }] },
  { title: 'NaN', artists: ['x'], features: { energy: NaN, valence: 'high', tempo: -4, danceability: Infinity } }, { title: 'fast', artists: ['x'], features: { energy: 1, valence: 0, tempo: 312 } }];

test('odd input still gives a complete vibe', () => {
  ODD.forEach((input, i) => check(resolveVibe(input), `odd ${i}`));
});

test('the same input always gives the same answer', () => {
  for (const input of [...ODD, { title: 'Some Deep Cut', artists: ['Radiohead'], genres: ['alternative'] }]) assert.deepEqual(resolveVibe(input), resolveVibe(input));
});

test('tempo folds into 60-150', () => {
  assert.equal(foldTempo(174), 87);
  assert.equal(foldTempo(42), 84);
  assert.equal(foldTempo(0), null);
  assert.equal(resolveVibe({ title: 'x', artists: ['y'], features: { tempo: 200 } }).tempo, 100);
});

test('audio features shift the mood', () => {
  const song = { title: 'Untitled Thing', artists: ['Nobody Known'], genres: ['pop'] };
  const loud = resolveVibe({ ...song, features: { energy: 0.95, valence: 0.9, danceability: 0.9, acousticness: 0, instrumentalness: 0, tempo: 128 } });
  const quiet = resolveVibe({ ...song, features: { energy: 0.08, valence: 0.1, danceability: 0.2, acousticness: 0.95, instrumentalness: 0.9, tempo: 70 } });
  assert.equal(loud.energy, 0.95);
  assert.ok(loud.tags.party > (quiet.tags.party || 0));
  assert.ok(quiet.tags.melancholy > (loud.tags.melancholy || 0));
});

test('a sleeping sea-floor cast never ends up on land', () => {
  const wet = ['coral', 'kelp', 'anemones', 'vent', 'seagrass', 'whalefall', 'atlantis'];
  for (const word of ['Deep Blue Sea', 'Mermaid', 'Atlantis', 'Kraken', 'Titanic', 'Reef', 'Jellyfish']) for (let i = 0; i < 20; i++) {
    const v = resolveVibe({ title: word, artists: [`band ${i}`], genres: ['pop'] });
    if (v.want.some((id) => wet.includes(id))) assert.deepEqual(v.layouts, ['undersea'], `${word}: ${v.want}`);
  }
});

const TITLES = `Velvet Morning|Concrete Garden|Paper Boats|Static Love|Harbour Lights|Second Hand Smoke|Glass Elevator|Wild Geese|Ten Thousand Miles|Black Swan|Kitchen Floor|Satellite Hearts|Cinnamon|Gravel Road|Lost Weekend|Electric Eel|Halfway Home|Sugar Skull|Marble Halls|Northern Town|Violet Hour|Drunk on the Moon|Empty Pool|Kingfisher|Parking Lot|Ghost Train|Mirage|Tangerine Sky|Broken Radio|Cathedral City|Wolfskin|Neon Prayer|Honeycomb|Saltwater|Old Photographs|Dragonfly|Iron Lung|Telephone Wire|Lullaby for Nobody|Red Desert|Snowblind|Fever|Hotel Lobby|Carousel|Ashes|Midnight Oil|Runaway Horses|Silver Spoon|Bad Weather|Orbit|Emerald|The Long Drive|Stairwell|Matador|Polaroids|Hurricane Season|Little Wars|Cotton|Gasoline Rainbow|Supermarket Flowers of July|Tidal|Crown of Thorns|Dust|Hollow Bones|Butterfly Knife|Lemonade Stand|Sirens|Machine Boy|Copper Wire|Winter Coat|Blackout|Peach Pit|Tunnel Vision|Hummingbird|Mountain Song|Fool's Gold|Paranoia|Lighthouse Keeper|August Rain|Tokyo Story|Ocean Floor|Birthday|Cowboy Hat|Porcelain Doll|Skyscraper|Chandelier|Motorway|Vampire Teeth|Pine Needles|Santa Fe|Blue Room|Jungle Fever Dream|Quiet Riot Act|Strawberry Moon|Pilot|Swimming Lessons|Berlin Wall|Fairground|Anchor|Bonfire|Seville|Clockwork|Aurora|Boxer|Monsoon Wedding|Library Card|Cigarette Ends|Volcano Heart|Trampoline|Golden Teeth|Sleeping Dogs|Freeway|Ice Age|Crystal Ball|Pharaoh|Dandelion|Elevator Music|Prison Break|Temple|Mermaid Parade|Diamond Mine|Astronaut|Barcelona Nights|Whale Song|Casino Royale Flush|Thunderbird|Balcony|Firefly|Letter to Rosa|Cherry Cola|Wolves at the Door|Slow Train|Backstage|Sunflower Field|Hospital Bed|Tornado Alley|Computer Blue Screen|Angel Dust|Monaco|Fishing for Stars|Rooftop|Haunted|Chess|Diary|Icarus|Windmill|Bubblegum|Factory Girl|Cold Coffee|Stadium|Milky Way|Autumn Leaves Falling|Devil in the Mirror|Lagos|Amsterdam|Seoul City|Mexico|Vienna Calling|Havana Moon|Fields of Barley|Circus|Submarine|Rockets|Robot Love|Samurai|Fireworks|Christmas Morning|Halloween Night|Piano Lesson|Guitar Town|Drum Machine|Queen of Hearts|Zombie Walk|Alien|Money Tree|Sandcastle|Honey|Bridge|Eclipse|River Mouth|Zebra|Doorway|Umbrella Man|Nothing Much|Again and Again|Somehow|Okay Then|Untitled 4|Blah|Whatever|Interlude B|Kept|Usually|Track 9|Bones|Lanterns|Oak Hill|Meteor`.split('|');

test('two hundred titles look different', () => {
  assert.ok(TITLES.length >= 195);
  const genres = ['pop', 'rock', 'hip-hop/rap', 'electronic', 'alternative', 'r&b/soul', 'dance', 'singer/songwriter'];
  const vibes = TITLES.map((title, i) => resolveVibe({ title, artists: [`Artist ${i}`], genres: [genres[i % genres.length]] }));
  vibes.forEach((v, i) => check(v, TITLES[i]));
  const count = (list) => list.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
  assert.ok(new Set(vibes.map((v) => v.want.join())).size >= TITLES.length * 0.97, 'casts repeat');
  assert.ok(new Set(vibes.flatMap((v) => v.want)).size >= 160, `only ${new Set(vibes.flatMap((v) => v.want)).size} artifacts used`);
  assert.equal(new Set(vibes.flatMap((v) => v.layouts)).size, LAYOUTS.size, 'some landforms never appear');
  assert.ok(count(vibes.map((v) => v.palette)).size >= 25, 'few palettes');
  for (const [k, n] of count(vibes.map((v) => v.want[0]))) assert.ok(n <= 10, `${k} leads ${n} times`);
  for (const [k, n] of count(vibes.map((v) => v.palette))) assert.ok(n <= 34, `${k} used ${n} times`);
});

test('one artist, many places', () => {
  for (const artist of ['The Weeknd', 'Radiohead', 'Taylor Swift', 'Rammstein', 'Bad Bunny', 'Unknown Person']) {
    const vibes = TITLES.slice(0, 60).map((title) => resolveVibe({ title, artists: [artist] }));
    assert.ok(new Set(vibes.map((v) => v.want.join())).size >= 56, `${artist} repeats`);
  }
});

test('quick enough for every request', () => {
  const start = performance.now();
  for (let i = 0; i < 5; i++) for (const title of TITLES) resolveVibe({ title: `${title} ${i}`, artists: ['Radiohead'], album: 'In the City at Night', genres: ['alternative', 'melodic art rock'] });
  const each = (performance.now() - start) / (5 * TITLES.length);
  assert.ok(each < 2, `${each.toFixed(2)} ms per song`);
});

// ---- what the art director answers ----
const answer = (tags, scenes, more = {}) => ({ world: 'somewhere', tags, palette: 'harvest', energy: 0.5, valence: 0.5, scenes: scenes.map(([layout, want, extra], i) => ({ line: i + 1, name: `part ${i + 1}`, layout, want: want.split(' '), weather: [], sky: 'moon', ...extra })), avoid: [], ...more });
const cast = (direction) => direction.scenes.map((s) => s.want);

test('the art director knows every piece and every place', () => {
  assert.deepEqual([...PIECES, ...HOUSES].sort(), Object.values(CATALOG).join(' ').split(' ').sort());
  assert.equal(new Set(PIECES).size, PIECES.length);
  for (const id of [...Object.values(NATIVES).flat(), ...Object.keys(STAPLES)]) assert.ok(IDS.has(id) || PIECES.includes(id), id);
  for (const [layout, ids] of Object.entries(NATIVES)) { assert.ok(LAYOUTS.has(layout)); for (const id of ids) assert.ok(allowed(id, layout), `${id} cannot stand in ${layout}`); }
  for (const id of LAYOUTS) assert.ok(SYSTEM.includes(`${id} (`), id);
  assert.deepEqual(Object.keys(SCHEMA.properties), ['world', 'region', 'tags', 'palette', 'energy', 'valence', 'scenes', 'avoid']);
});

test('words that are no ids are translated, not guessed', () => {
  assert.deepEqual(['Seagulls', 'tavern', 'ice rink', 'cars', 'motorcycle', 'lighthouse'].map(pieceFor), ['birds', 'bar', 'iceRink', 'carconvoy', 'motorbikes', 'lighthouse']);
  for (const odd of ['quasar', '', null, 7, 'constructor', '__proto__']) assert.equal(pieceFor(odd), undefined);
});

test('pieces that fit every city stay rare unless the song names them', () => {
  const scenes = [['street', 'neonsign billboard diner'], ['alley', 'neonsign trafficlight bar'], ['street', 'carconvoy billboard cinema'], ['railyard', 'smoke_stack train containers']];
  const ids = cast(clean(answer(['urban', 'romance', 'retro', 'city'], scenes))).flat();
  assert.ok(ids.filter((id) => STAPLES[id]).length <= 2, ids.join(' '));
  has({ want: ids }, 'diner', 'bar', 'cinema', 'train');
  assert.equal(cast(clean(answer(['urban', 'romance', 'retro', 'city'], scenes), [{ text: 'Neon lights above the red light' }]))[1].join(), 'neonsign,trafficlight,bar');
});

test('pieces from another world are left out', () => {
  const only = (tags, layout, want, rows, more) => cast(clean(answer(tags, [[layout, want]], more), rows))[0];
  assert.deepEqual(only(['romance', 'city', 'luxury', 'retro'], 'oldtown', 'pagoda cathedral bar'), ['cathedral', 'bar']);
  assert.deepEqual(only(['eastern', 'sacred', 'nature', 'hope'], 'lake', 'pagoda willow'), ['pagoda', 'willow']);
  assert.deepEqual(only(['urban', 'nature', 'lonely', 'city'], 'citypark', 'skywhale bench willow'), ['bench', 'willow']);
  assert.deepEqual(only(['dark', 'gothic', 'snow', 'forest'], 'forest', 'snowman wolves deadtree'), ['wolves', 'deadtree']);
  assert.deepEqual(only(['ocean', 'travel', 'epic', 'water'], 'docks', 'containers fishingboat birds', [], { world: 'whaling station, 19th century' }), ['fishingboat', 'birds']);
  const town = clean(answer(['tropical', 'luxury', 'party', 'ocean'], [['hilltown', 'village sailboats', { weather: ['snow'], sky: 'ringed' }]]));
  assert.deepEqual([town.scenes[0].weather, town.scenes[0].sky], [[], 'moon']);
  assert.deepEqual(clean(answer(['romance', 'cozy', 'retro', 'hope'], [['oldtown', 'cathedral bar', { weather: ['snow'] }]]), [{ text: 'It is snowing on our street' }]).scenes[0].weather, ['snow']);
});

test('a song stays in its world', () => {
  const places = (tags, scenes) => clean(answer(tags, scenes)).scenes.map((s) => s.layout);
  assert.deepEqual(places(['cozy', 'romance', 'retro', 'lonely'], [['oldtown', 'bar gablehouse'], ['crater', 'bar bench']]), ['oldtown', 'oldtown']);
  assert.deepEqual(places(['space', 'lonely', 'tech', 'dreamy'], [['highway', 'motorbikes motel'], ['crater', 'rocket astronaut']]), ['highway', 'crater']);
  const scenes = [['street', 'bus shopfront'], ['alley', 'bar tenement'], ['suburbia', 'suburb swingset'], ['estate', 'tenement shopfront'], ['coast', 'lighthouse fishingboat']];
  assert.deepEqual(places(['urban', 'lonely', 'city', 'harbor'], scenes), ['street', 'alley', 'suburbia', 'estate', 'coast']);
});

test('the same picture never comes twice, and no scene is bare', () => {
  const direction = clean(answer(['ocean', 'travel', 'epic', 'water'], [['coast', 'fishingboat whales'], ['coast', 'whales fishingboat'], ['coast', 'fishingboat whales'], ['forest', 'something unheard']]));
  assert.equal(new Set(cast(direction).map((w) => [...w].sort().join())).size, 4);
  for (const want of cast(direction)) assert.ok(want.length >= 2);
});

test('the first scene does not depend on the ones that follow', () => {
  const titles = [['Baker Street', 'Gerry Rafferty'], ['Nothing Known', 'Nobody']];
  const raw = answer(['urban', 'melancholy', 'retro', 'city'], [['alley', 'neonsign trafficlight seagull', { weather: ['rain'] }], ['alley', 'neonsign trafficlight'], ['valley', 'neonsign windmill horses'], ['crater', 'rocket']], { avoid: ['birds'] });
  for (const [title, artist] of titles) {
    const song = { title, hint: resolveVibe({ title, artists: [artist] }) }, early = { ...raw, scenes: raw.scenes.slice(0, 1), avoid: undefined };
    const a = clean(early, [], 200, song), b = clean(raw, [], 200, song);
    assert.deepEqual(a.scenes[0], b.scenes[0]);
    assert.deepEqual([a.tags, a.palette, a.energy], [b.tags, b.palette, b.energy]);
  }
});

test('a song from the songbook opens with its own scene and colours', () => {
  const hint = resolveVibe({ title: 'Last Christmas', artists: ['Wham!'] });
  const direction = clean(answer(['romance', 'party', 'city', 'neon'], [['street', 'neonsign billboard'], ['oldtown', 'bar crowd']]), [], 200, { title: 'Last Christmas', hint });
  assert.deepEqual([direction.scenes[0].layout, direction.palette, direction.scenes[0].name], [hint.layouts[0], hint.palette, hint.name]);
  has(direction.scenes[0], ...hint.want);
});

test('odd answers do no harm', () => {
  for (const raw of [null, undefined, {}, { scenes: 'x' }, { scenes: [null, 3, { layout: 'nowhere', want: ['bar'] }] }]) assert.equal(clean(raw), null);
  const direction = clean({ scenes: [{ layout: 'oldtown', want: null, sky: 4 }], tags: 'x', energy: 'loud' }, null || [], 0, { hint: { seen: 1 } });
  assert.ok(direction.scenes[0].want.length);
});

test('the notes say how far they can be trusted', () => {
  const ask = (title, artists, genres, words) => describe({ title, artists, durationMs: 200_000 }, { genres }, words ? { plain: words } : null, resolveVibe({ title, artists, genres }));
  assert.match(ask('Last Christmas', ['Wham!'], ['pop'], 'la'), /Curator knows this song: "Chalet/);
  assert.match(ask('Some Deep Cut', ['Radiohead'], ['techno'], 'la'), /artist, not on this song/);
  assert.match(ask('Untitled', ['Nobody Known'], ['black metal']), /genre black metal: layouts alpine, forest/);
  assert.doesNotMatch(ask('Untitled', ['Nobody Known'], ['pop'], 'la'), /Curator/);
});

test('without artist or title words the genre and the sound choose the place', () => {
  const places = (genre, features) => new Set(TITLES.slice(0, 40).flatMap((_, i) => resolveVibe({ title: `Opus ${i}`, artists: ['Nobody Known'], genres: [genre], features }).layouts.slice(0, 1)));
  const quiet = places('singer/songwriter', { energy: 0.2, valence: 0.4, acousticness: 0.9 });
  for (const l of ['street', 'rooftops', 'alley', 'railyard', 'highway']) assert.ok(!quiet.has(l), `quiet song in ${l}`);
  assert.ok(places('drill', { energy: 0.8, valence: 0.3, acousticness: 0.1 }).has('estate'));
});

test('the model may only answer with words that lead to a picture', () => {
  const allowedWords = new Set(SCHEMA.properties.scenes.items.properties.want.items.enum);
  for (const word of ['seagull', 'whiskey', 'rails', 'gun', 'strawberry', 'horizon', 'seagrass']) assert.ok(allowedWords.has(word), word);
  assert.deepEqual(['whiskey', 'rails', 'bars', 'stars', 'horizon'].map(pieceFor), ['bar', 'train', 'prison', undefined, undefined]);
  for (const word of ANSWERS) { assert.match(word, /^[A-Za-z_]+$/); const id = pieceFor(word); assert.ok(id === undefined || PIECES.includes(id), word); }
  assert.ok(ANSWERS.filter((word) => !pieceFor(word)).length < 75);
  for (const [id, others] of Object.entries(STAND_INS)) for (const x of [id, ...others]) assert.ok(PIECES.includes(x), x);
  assert.ok(JSON.stringify(SCHEMA).length < 14_000, 'schema too large');
});

test('every song has a region, and its houses stand there', () => {
  const region = (title, artist, genres = []) => resolveVibe({ title, artists: [artist], genres }).region;
  assert.deepEqual([region('Untitled', 'Nobody', ['afrobeats']), region('Untitled', 'Nobody', ['Schlager']), region('Untitled', 'Nobody', ['balkan brass']), region('Untitled', 'Tarkan'), region('Lisboa Istanbul', 'Nobody'), region('Untitled', 'Nobody', ['pop'])], ['africa', 'northeurope', 'easteurope', 'arabia', 'arabia', undefined]);
  assert.deepEqual(SCHEMA.properties.region.enum, REGIONS);
  const scenes = [['oldtown', 'gablehouse motel chapel crowd'], ['desertroad', 'cactus horses']], tags = ['romance', 'retro', 'travel', 'hope'];
  const italy = clean(answer(tags, scenes, { region: 'mediterranean' }));
  assert.equal(italy.region, 'mediterranean');
  assert.ok(!cast(italy).flat().some((id) => ['gablehouse', 'motel', 'cactus'].includes(id)), cast(italy).join(' '));
  assert.notEqual(italy.scenes[1].layout, 'desertroad');
  assert.ok(cast(clean(answer(tags, scenes, { region: 'america' })))[1].includes('cactus'));
  // The words, or the world the model describes, may name what is foreign.
  assert.ok(cast(clean(answer(tags, scenes, { region: 'mediterranean' }), [{ text: 'in a motel by the sea' }]))[0].includes('motel'));
  assert.equal(clean(answer(tags, scenes, { region: 'nowhere', world: 'A yard in Kingston, 1974' })).region, 'caribbean');
  assert.equal(clean(answer(tags, scenes), [{ text: 'Und ich bin nicht allein und du bist bei mir und der Mond ist da' }]).region, 'northeurope');
  assert.equal(clean(answer(tags, scenes)).region, 'anywhere');
  assert.equal(applyDirection({ tempo: 90 }, italy).region, 'mediterranean');
});

test('one thing does not stand in every scene, and a skyline not either', () => {
  const direction = clean(answer(['music', 'romance', 'party', 'luxury'], [['street', 'trumpet cinema roses'], ['rooftops', 'trumpet artdeco birds'], ['alley', 'trumpet bar roses'], ['street', 'trumpet bus coffee_shop'], ['street', 'trumpet cinema roses']]));
  assert.ok(cast(direction).filter((want) => want.includes('trumpet')).length <= 2);
  assert.ok(direction.scenes.filter((s) => ['street', 'alley', 'rooftops'].includes(s.layout)).length <= 2, direction.scenes.map((s) => s.layout).join(' '));
  const motif = clean(answer(['music', 'romance', 'party', 'luxury'], Array(5).fill(['mirror', 'trumpet stage crowd']), { world: 'a jazz hall; home: mirror; motif: trumpet' }));
  assert.equal(cast(motif).filter((want) => want.includes('trumpet')).length, 3);
});

test('a house-high telephone needs a song about telephones', () => {
  const first = (words) => cast(clean(answer(['lonely', 'urban', 'city', 'retro'], [['street', 'telephone bus cinema']]), [{ text: words }]))[0];
  assert.deepEqual(first('I walk alone'), ['bus', 'cinema']);
  assert.ok(first('Pick up the phone, the phone, oh the phone').includes('telephone'));
});

test('a gap is filled with something of the song', () => {
  const at = (name, rows, song) => cast(clean(answer(['ocean', 'travel', 'harbor', 'animal'], [['coast', 'horizon ghostship', { name }]]), rows, 200, song))[0];
  assert.ok(at('The Lighthouse Keeper', []).includes('lighthouse'));
  assert.ok(at('Onward', [{ text: 'We followed the whales' }]).includes('whales'));
  assert.ok(at('Onward', []).length >= 2);
  // Different songs do not all get the same neighbour.
  const others = new Set(TITLES.slice(0, 40).map((title) => at('Onward', [], { title })[1]));
  assert.ok(others.size >= 4, [...others].join(' '));
});

test('a song from the songbook stays in its world to the end', () => {
  const song = { title: 'Tennessee Whiskey', artists: ['Chris Stapleton'], genres: ['country'] }, hint = resolveVibe(song);
  assert.equal(hint.layouts[0], 'valley');
  const direction = clean(answer(['rural', 'romance', 'cozy', 'music'], [['alley', 'bar cocktail'], ['valley', 'oak horses'], ['docks', 'crane'], ['valley', 'horizon'], ['valley', 'stars']]), [], 200, { ...song, hint });
  assert.ok(direction.scenes.filter((s) => s.layout === 'valley').length >= 4, direction.scenes.map((s) => s.layout).join(' '));
  assert.ok(cast(direction).filter((want) => want.some((id) => ['guitar', 'cabin', 'bar'].includes(id))).length >= 3);
  assert.equal(resolveVibe({ title: 'Hotel California', artists: ['Eagles'] }).layouts[0], 'desertroad');
});

test('missing tags come from what is known about the song', () => {
  const hint = resolveVibe({ title: 'Untitled', artists: ['Nobody'], genres: ['reggae'] });
  const { tags } = clean(answer(['hope'], [['beach', 'palm speakers']]), [], 200, { title: 'Untitled', hint });
  assert.equal(tags[0], 'hope');
  assert.ok(tags.length >= 4 && tags.includes('tropical'), tags.join(' '));
});
