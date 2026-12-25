// Everything a vibe may refer to, and where each artifact looks at home.
import { IMPOSSIBLE } from './placement.js';

const words = (text) => new Set(text.trim().split(/\s+/));

export const IDS = words(`
castle lighthouse pagoda temple torii shrine pyramid sphinx greektemple cathedral chapel mosque stavechurch monastery windmill ruins aqueduct colosseum moai stonehenge ziggurat maya observatory clocktower stiltvillage village cottage cabin barn watermill gate palace fort graveyard crypt stonebridge ropebridge igloo yurtcamp tents
pine roundtree palm birch oak willow cherry maple deadtree baobab giantTree bamboo mangrove cypress cactus joshua fern reeds grass flowers sunflowers lavender lotus poppies mushrooms giantmushroom boulders rockarch hoodoo mesa volcano waterfall geyser iceberg iceshards crystals coral kelp anemones vent seagrass vines roots hay pumpkins fallenlog campfire
tower glasstower artdeco cybertower blockhouse tenement brownstone shopfront ramenshop bar arcade diner motel gasstation neonsign billboard streetlamp trafficlight palmstreet tvtower brandenburg irontower suspensionbridge skytrain station factory refinery crane containers powerline watertower radiotower stadium warehouse parkinglot suburb trailer greenhouse penthouse helipad ferriswheel rollercoaster carousel circustent boardwalk hydrant busstop phonebooth
floatingisle portal monolith obelisk giantstatue angelstatue buddha hand giantface skull ribcage worldtree cocoon clockwork hourglass infinitystairs doorfield umbrellas mirrorspire crystalcathedral dysonring spacestation radiodish rocket launchtower biodome moonbase crashedship ufoLanded alienhive tentacles sunkenship atlantis whalefall wizardtower lanterntree balloonhouse giantchess books swing lighthouse_space throne swordstone dragonskeleton cloudwhale neuralcloud cubes spheres origami
train steamtrain subway nighttram sportscar carconvoy bus motorbikes bicycles cruise sailboats fishingboat gondolas submarine ferry balloons airship planes jet helicopter drones ufo spaceship satellite skywhale whales dolphins jellyfish mantas fishschool turtle birds geese owls bats butterflies horses deer wolves elephants camels dragon koi paperlanterns skylanterns fireworks kites comet astronaut ghost angels
paparazzi redcarpet limo stage djbooth discoball speakers guitar piano vinyl cassette boombox jukebox microphone radio headphones drums violin trumpet crowd lasers spotlight neonheart brokenheart roses ring crown diamonds moneystack goldbars champagne cocktail cinema tvwall telephone mirrorball_room boxingring trophy basketball soccerball champion_arch rainwindow umbrella_couple bench swingset lettersign polaroid teddybear candles bed bathtub hospital courthouse prison flag barricade tank angelwings halo cross devil snake butterfly_neon eye clockface matchstick lighter smoke_stack coffee_shop pizza supermarket school rollerink iceRink pool palmsneon beachbar surfboards hearse church_neon ghostship acacia witch gablehouse santa_sleigh christmastree snowman presents gingerbread
`);

export const TAGS = words(`city neon cyber industrial ancient ruins medieval gothic sacred eastern desert tropical forest jungle mountain snow ice ocean underwater harbor sky space alien fantasy magic spooky rural cozy suburban roadtrip retro party carnival luxury urban nature flower animal romance melancholy lonely dreamy epic war danger fire storm water tech music sport travel train vehicle childhood winterholiday crystal abstract light dark gold hope`);
export const LAYOUTS = words('coast lake valley street rooftops canyon dunes alpine forest swamp undersea skyisles crater mirror lavafield floes terraces alley oldtown suburbia highway waterfront docks hilltown beach estate citypark railyard desertroad');
export const PALETTES = words('magenta-dusk moonlit-teal ember polar peach-dawn ultraviolet emerald-deep acid-green ink-and-paper gold-black rose-quartz blood-moon synth-grid abyss coral-lagoon sodium cobalt-rain amethyst-cave harvest mars regolith mint-carnival tokyo-crimson fen silver-gelatin sherbet oxblood-velvet steel-furnace sahara-indigo seraph');
export const WEATHER = words('rain drizzle snow blizzard petals leaves fireflies embers ash dust bubbles plankton spores confetti feathers hearts sparkles notes stardust bills');
export const BODIES = words('moon bigmoon twomoons planet ringed sun eclipse none');
export const SKY_AMOUNTS = words('stars galaxy nebula aurora clouds meteors lightning');

// "layouts: artifacts". The first line an artifact appears on is its home.
// Artifacts that are not listed go anywhere above water.
const HOMES = `
undersea: coral kelp anemones vent seagrass whalefall atlantis
undersea coast mirror: submarine sunkenship mantas fishschool turtle
undersea coast mirror skyisles: jellyfish
undersea coast floes skyisles: whales
coast undersea lake: dolphins tentacles
street rooftops: tower glasstower artdeco cybertower blockhouse penthouse helipad tvtower skytrain crane billboard neonsign subway drones
street: tenement brownstone shopfront ramenshop bar arcade streetlamp trafficlight hydrant busstop phonebooth supermarket coffee_shop pizza courthouse hospital prison barricade limo paparazzi redcarpet nighttram parkinglot rollerink church_neon cinema
street valley: warehouse suburb school stadium basketball soccerball brandenburg bus bicycles swingset factory circustent rollercoaster
street dunes canyon valley: diner motel gasstation trailer powerline motorbikes billboard sportscar carconvoy
street coast: palmstreet palmsneon pool containers refinery irontower
street coast valley lake: suspensionbridge ferriswheel carousel boardwalk
coast: cruise beachbar surfboards boardwalk ghostship
coast lake: lighthouse sailboats fishingboat ferry palm
lake coast swamp: gondolas stiltvillage reeds lotus koi mangrove
swamp forest: vines roots mushrooms giantmushroom fern
forest lake valley alpine: pine birch cabin deer wolves owls bench fallenlog
valley forest lake terraces: oak maple cherry willow roundtree flowers butterflies swing campfire cottage
valley: barn hay sunflowers lavender poppies windmill pumpkins village grass horses watermill greenhouse
valley dunes canyon: baobab acacia elephants cypress
terraces lake forest street mirror: torii pagoda shrine temple buddha bamboo paperlanterns
dunes canyon: cactus joshua mesa hoodoo camels pyramid sphinx ziggurat yurtcamp obelisk mosque rockarch
canyon valley coast: colosseum greektemple aqueduct stonehenge
swamp canyon forest: maya
coast valley: moai
alpine valley coast forest swamp lake: castle stavechurch monastery gate fort
floes alpine: igloo iceberg iceshards
alpine valley forest street: snowman christmastree santa_sleigh presents gingerbread iceRink
lavafield canyon coast: volcano geyser
lavafield street dunes: devil tank
crater: moonbase lighthouse_space
crater mirror skyisles: dysonring spacestation astronaut satellite
crater dunes canyon coast: rocket launchtower biodome ufoLanded crashedship radiodish alienhive
valley swamp alpine: graveyard crypt ghost hearse
swamp alpine forest street: bats
skyisles: floatingisle balloonhouse
skyisles alpine forest valley: wizardtower dragon worldtree airship
canyon alpine valley street: steamtrain train station
alley: tenement brownstone ramenshop bar arcade neonsign shopfront laundromat pizza subway streetlamp phonebooth motorbikes church_neon
estate: blockhouse tenement basketball swingset bench school shopfront streetlamp hydrant bicycles bus busstop nighttram barricade soccerball supermarket parkinglot
oldtown: gablehouse canalhouses clocktower cathedral chapel stonebridge bar coffee_shop bicycles nighttram bench gazebo shopfront carousel christmastree village palace streetlamp cinema gondolas phonebooth umbrella_couple brandenburg irontower
suburbia: suburb swingset school bicycles pool basketball oak roundtree maple christmastree snowman presents greenhouse bus busstop sportscar bench supermarket cinema watertower streetlamp
citypark: bench swingset gazebo willow cherry oak maple roundtree carousel ferriswheel iceRink bicycles streetlamp basketball stonebridge kites geese flowers umbrella_couple
waterfront: suspensionbridge ferriswheel tower glasstower artdeco hotel ferry sailboats bench bar cruise tvtower irontower streetlamp fireworks boardwalk
highway: sportscar carconvoy limo motorbikes gasstation motel diner billboard palmstreet powerline bus tower suspensionbridge planes radiotower
railyard: train steamtrain station subway factory smoke_stack warehouse containers crane watertower powerline tenement refinery radiotower
docks: crane containers lighthouse fishingboat ferry cruise ghostship refinery warehouse smoke_stack bar birds
beach: palm beachbar surfboards campfire boardwalk ferriswheel sailboats dolphins bar pool palmstreet palmsneon kites tents turtle
hilltown: village lighthouse sailboats fishingboat ferry cypress chapel bar hillhouse greektemple stonebridge birds
desertroad: diner motel gasstation trailer powerline motorbikes sportscar carconvoy cactus joshua mesa watertower radiotower bus billboard horses
`;
const homes = new Map();
for (const line of HOMES.trim().split('\n')) {
  const [where, ids] = line.split(': ');
  for (const id of ids.split(' ')) for (const layout of where.split(' ')) {
    if (!homes.has(id)) homes.set(id, new Set());
    homes.get(id).add(layout);
  }
}

const URBAN = words('tower glasstower artdeco cybertower blockhouse tenement brownstone shopfront ramenshop bar arcade diner motel gasstation neonsign billboard streetlamp trafficlight palmstreet tvtower skytrain station subway nighttram suburb supermarket school hospital courthouse bus sportscar limo hydrant busstop phonebooth penthouse helipad parkinglot');
const STREETS = new Set(['street', 'rooftops', 'alley', 'estate', 'oldtown', 'suburbia', 'highway', 'waterfront', 'citypark', 'railyard']);
const STAGELIKE = new Set(['mirror', 'skyisles']);

const impossible = new Map();
for (const line of IMPOSSIBLE.trim().split('\n')) {
  const [where, ids] = line.split(': ');
  for (const id of ids.split(' ')) impossible.set(id, new Set(where.split(' ')));
}

// Whether the artifact can be placed there at all.
export const allowed = (id, layout) => !impossible.get(id)?.has(layout);

// 1 = made for it, .5 = works, 0 = wrong.
export function suits(id, layout) {
  if (!allowed(id, layout)) return 0;
  const home = homes.get(id);
  if (home?.has(layout)) return 1;
  if (layout === 'undersea') return 0;
  if (!home) return layout === 'crater' || layout === 'floes' ? 0.5 : 0.75;
  if (home.size === 1 && (home.has('undersea') || home.has('crater'))) return layout === 'mirror' && home.has('crater') ? 0.5 : 0;
  if (STAGELIKE.has(layout)) return URBAN.has(id) ? 0.25 : 0.5;
  if (STREETS.has(layout)) return URBAN.has(id) ? 0.75 : 0.1;
  return URBAN.has(id) ? 0.1 : 0.4;
}
