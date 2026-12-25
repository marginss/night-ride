// Every piece a scene can ask for, grouped by what it tells. The ordinary and the green come first and the city last,
// because a model tends to take what it reads first. Words in brackets only where the id alone misleads.
export const GROUPS = {
  'Farm, meadow, village': 'barn hay windmill watermill village cottage greenhouse stonebridge grass reeds flowers sunflowers lavender poppies pumpkins oak willow cypress horses geese birds butterflies',
  'Woods': 'cabin campfire tents treehouse pine birch maple roundtree deadtree giantTree fallenlog mushrooms fern roots vines boulders waterfall ropebridge deer wolves owls bats pinebranch maplebranch',
  'Mountains, ice, winter': 'cablecars igloo iceberg iceshards penguins hotspring yurtcamp iceRink snowman christmastree presents gingerbread santa_sleigh',
  'Sea and harbour': 'lighthouse sailboats fishingboat ferry cruise(ocean liner) ghostship whales dolphins tentacles(kraken) gondolas stiltvillage canalhouses hillhouse boardwalk beachbar surfboards pool crane containers',
  'Tropics and savanna': 'palm mangrove bamboo lotus volcano moai baobab acacia elephants',
  'Desert and lonely road': 'cactus joshua mesa hoodoo rockarch camels kasbah pyramid sphinx petra ziggurat diner motel gasstation trailer powerline watertower motorbikes carconvoy(night traffic)',
  'Under water, only undersea': 'coral kelp anemones clam seagrass tubeworms vent(black smoker) fishschool jellyfish mantas turtle submarine sunkenship atlantis whalefall',
  'Old Europe, legend, history': 'gablehouse clocktower gazebo castle fort gate(stone lions) palace longhouse stavechurch stonehenge ruins aqueduct colosseum greektemple oniondomes(Russian) irontower(Paris) brandenburg(Berlin) tvtower(Berlin) swordstone throne crown dragon wizardtower burrow(hobbit home) witch maya',
  'Faith and death': 'chapel cathedral monastery mosque church_neon cross candles angels angelstatue angelwings halo graveyard crypt mausoleum hearse ghost risinghands(zombies) skull ribcage dragonskeleton devil snake',
  'Far East, only for songs from there': 'pagoda torii temple shrine thousandgates bathhouse heroncastle paifang stupa angkor buddha stonelantern lanternrow paperlanterns(on a river) skylanterns koi cherry cherrybranch lanterntree ramenshop',
  'Home, youth, small town': 'suburb(one family house) school swingset(playground) bicycles kites teddybear bed bathtub books piano radio telephone polaroid coffee_shop pizza supermarket laundromat cinema rollerink bench basketball soccerball(football)',
  'Love and parting': 'roses ring brokenheart neonheart rainwindow umbrella_couple phonebooth station train steamtrain nighttram bus busstop planes suspensionbridge matchstick clockface(fallen clock) hourglass',
  'Fairground and feast': 'ferriswheel carousel rollercoaster circustent balloons fireworks lettersign champion_arch flag trophy stadium',
  'Dance, bar, concert': 'bar crowd stage jukebox cocktail champagne discoball mirrorball_room(dance floor) djbooth lasers speakers warehouse(rave) palmsneon palmstreet spotlight guitar violin trumpet saxophone drums microphone vinyl cassette boombox headphones',
  'Money and fame': 'diamonds moneystack goldbars limo sportscar(street race) jet hotel(grand hotel) redcarpet paparazzi sunglasses highheel dice lighter',
  'Trouble, war, work': 'prison courthouse hospital barricade tank boxingring helicopter factory refinery smoke_stack(factory chimneys)',
  'City': 'tenement brownstone blockhouse(concrete tower block) shopfront arcade subway skytrain hydrant parkinglot tower artdeco glasstower cybertower penthouse helipad cityblock billboard neonsign trafficlight streetlamp lamptower(stadium floodlight) radiotower tvwall',
  'Space': 'rocket launchtower astronaut satellite spacestation moonbase observatory radiodish comet biodome spaceship crashedship ufo ufoLanded alienhive dysonring lighthouse_space hovercars drones',
  'Dreams, only for dreamlike songs': 'floatingisle balloonhouse cloudwhale skywhale airship umbrellas doorfield infinitystairs mirrorspire crystalcathedral crystals basalt glowtree starflowers giantmushroom geyser worldtree swing(hanging from a star) origami(paper crane) giantchess giantface giantstatue gatekeepers hand eye portal monolith obelisk cubes spheres clockwork cocoon neuralcloud butterfly_neon',
};
export const PIECES = Object.values(GROUPS).join(' ').replace(/\([^)]*\)/g, '').split(' ');

// Pieces that fit any night in any city and so say nothing about a song, with the words that earn them a place.
const LAMPS = /street ?(lamp|light)|lamp ?post|latern|farola/, CITY = /\bcity|\bcities|\bstadt|ciudad|\bville\b/;
export const STAPLES = {
  neonsign: /neon|leuchtreklame/, billboard: /billboard|plakat/, trafficlight: /(traffic|red|green) light|ampel/, streetlamp: LAMPS, lamptower: /stadium|floodlight|flutlicht/,
  smoke_stack: /smoke ?stack|chimney|factor(y|ies)|fabrik|schornstein|\busine/, carconvoy: /traffic|\bcars\b|highway|freeway|motorway|autobahn/, radiotower: /radio|antenna|antenne/, cityblock: CITY, tower: /skyscraper|skyline|hochh/,
  penthouse: /penthouse/, helipad: /helicopter|chopper|helipad/, cybertower: /cyber|robot/, containers: /container|harbou?r|\bdocks?\b|hafen|puerto/, skywhale: /whale/, gasstation: /gas station|petrol|gasoline|tankstelle/, crowd: /crowd|everybody|people/,
};

// What a writer calls things that have another name here. Whatever is not known at all is left out.
const OTHER_NAMES = `
birds: seagull gull bird sparrow swallow crow raven dove pigeon nightingale swan
bar: tavern pub inn taverna saloon cantina biergarten nightclub club
chapel: church bell
cottage: house farmhouse hut home farm
cabin: chalet lodge
village: hamlet houses town whitehouse whitehouses
suburb: bungalow
gablehouse: townhouse timberhouse
sailboats: sailboat ship boat yacht sail schooner
fishingboat: rowboat trawler whaler whalingship
ghostship: galleon pirateship
cruise: steamer
whales: whale
sportscar: car convertible racecar
motorbikes: motorcycle scooter moped vespa
carconvoy: cars
train: locomotive
nighttram: tram streetcar
planes: airplane plane aeroplane
bicycles: bike
bench: parkbench
roundtree: tree trees
pine: fir spruce evergreen
palm: palmtree coconut
deadtree: baretree thorn
flowers: flower wildflowers herbs thyme rosemary meadow
roses: rose bouquet heart hearts
oak: vineyard orchard
barn: stable tractor
hay: haystack wheat cornfield
waterfall: river stream creek brook
boulders: rock rocks stone cliff
rockarch: canyon
campfire: bonfire fire fireplace
candles: candle lantern lamp
lanternrow: lanterns
streetlamp: lamppost streetlight
rainwindow: window
phonebooth: phonebox payphone
telephone: phone
bed: cradle crib pillow bedroom
teddybear: toy doll
books: book library diary
polaroid: photo photograph picture camera letter
coffee_shop: cafe coffeehouse
shopfront: shop store boutique bakery market
tenement: apartment apartments building
blockhouse: towerblock projects highrise
tower: skyscraper skyline
speakers: speaker soundsystem amplifier bass
lasers: laser strobe
guitar: guitars
piano: grandpiano
mirrorball_room: dancefloor
crowd: people dancers audience dancer
stonebridge: bridge bridges well wall
swordstone: sword knight armor
fort: fortress
graveyard: grave tombstone cemetery coffin
wolves: wolf dog
horses: horse carriage
deer: stag
owls: owl
bats: bat vampire vampires
ghost: spirit phantom
crown: king queen
snowman: snowmen
presents: gift gifts present
christmastree: xmastree
santa_sleigh: santa sleigh reindeer
beachbar: beachhut tikibar
surfboards: surfboard surfer umbrella parasol
boardwalk: pier jetty
crane: cranes
containers: container cargo barrels
prison: jail cell
rocket: spacecraft
greektemple: marble column columns pillar statue
irontower: eiffeltower eiffel
brokenheart: heartbreak
clockface: clock watch
cocktail: wine drink drinks martini
champagne: wineglass
hotel: resort
billboard: roadsign sign
comet: star stars shootingstar
umbrella_couple: couple lovers
flag: soldier soldiers army
starflowers: starflower starlight
greenhouse: garden
skylanterns: skylantern
steamtrain: railway
`;
const PIECE = new Set(PIECES), OTHER = new Map(OTHER_NAMES.trim().split('\n').flatMap((row) => { const [id, names] = row.split(': '); return names.split(' ').map((name) => [name, id]); }));
const PLAIN = new Map(PIECES.map((id) => [id.replace(/_/g, '').toLowerCase(), id]));
export function pieceFor(name) {
  if (PIECE.has(name)) return name;
  const key = String(name ?? '').toLowerCase().replace(/[^a-z]/g, '');
  for (const k of [key, key.replace(/s$/, ''), key.replace(/es$/, ''), `${key}s`]) { const id = PLAIN.get(k) || OTHER.get(k); if (id) return id; }
}

// What simply lives in a place, for a scene that is nearly empty or a second visit that would look like the first.
const NATIVE = `
valley: oak stonebridge horses grass windmill birds
forest: deer pine fern owls fallenlog cabin
lake: willow reeds cabin birds birch
alpine: pine cabin deer boulders
hilltown: cypress village sailboats chapel birds
beach: palm sailboats campfire boardwalk surfboards
coast: birds sailboats boulders dolphins lighthouse
oldtown: gablehouse clocktower stonebridge chapel birds
suburbia: suburb oak bicycles swingset
citypark: bench willow oak bicycles geese
desertroad: motel powerline joshua trailer horses
canyon: rockarch mesa cactus horses
dunes: camels palm rockarch
terraces: bamboo lotus lanterntree maple
swamp: roots willow reeds owls fern
floes: iceberg iceshards penguins
undersea: fishschool kelp coral jellyfish turtle
railyard: train station warehouse powerline
docks: crane fishingboat warehouse birds
waterfront: suspensionbridge ferry bench sailboats
highway: motel bus gasstation diner
estate: blockhouse swingset basketball bicycles
street: shopfront bus bench coffee_shop bicycles
alley: tenement bar laundromat shopfront
rooftops: artdeco skytrain birds glasstower
skyisles: floatingisle balloons birds skylanterns
crater: observatory boulders comet
`;
export const NATIVES = Object.fromEntries(NATIVE.trim().split('\n').map((row) => { const [layout, ids] = row.split(': '); return [layout, ids.split(' ')]; }));

const set = (text) => new Set(text.split(' '));
export const EASTERN = set('pagoda torii temple shrine thousandgates bathhouse heroncastle paifang stupa angkor buddha stonelantern ramenshop koi lanterntree lanternrow paperlanterns');
export const WINTRY = set('igloo iceberg iceshards penguins iceRink snow blizzard');
export const FESTIVE = set('snowman christmastree presents gingerbread santa_sleigh');
// Nothing for a song that happens before there was electric light.
export const MODERN = set(`${GROUPS.City} ${GROUPS['Money and fame']} crane containers diner motel gasstation trailer powerline motorbikes carconvoy bus busstop planes phonebooth telephone polaroid radio supermarket laundromat cinema rollerink pizza basketball lasers speakers djbooth discoball warehouse palmsneon neonheart cassette boombox jukebox helicopter tank ferry cruise`.replace(/\([^)]*\)/g, ''));
export const DREAMY = set(GROUPS['Dreams, only for dreamlike songs'].replace(/\([^)]*\)/g, '') + ' ufo ufoLanded alienhive dysonring lighthouse_space spacestation moonbase astronaut spaceship crashedship tentacles hovercars');
for (const id of ['basalt', 'geyser', 'swing', 'giantstatue', 'airship']) DREAMY.delete(id);
