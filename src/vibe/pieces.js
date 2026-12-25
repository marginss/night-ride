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

// Rows of houses that the world itself chooses by the region of a song. The model is not asked for them.
export const HOUSES = 'terracerow pub parishouse stuccohouse plasterhouse colonialhouse ottomanhouse medinahouse townshop bazaarhouse balkanhouse izba machiya mainstreet'.split(' ');

// Pieces that fit any night in any city and so say nothing about a song, with the words that earn them a place.
const LAMPS = /street ?(lamp|light)|lamp ?post|latern|farola/, CITY = /\bcity|\bcities|\bstadt|ciudad|\bville\b/;
export const STAPLES = {
  neonsign: /neon|leuchtreklame/, billboard: /billboard|plakat/, trafficlight: /(traffic|red|green) light|ampel/, streetlamp: LAMPS, lamptower: /stadium|floodlight|flutlicht/,
  smoke_stack: /smoke ?stack|chimney|factor(y|ies)|fabrik|schornstein|\busine/, carconvoy: /traffic|\bcars\b|highway|freeway|motorway|autobahn/, radiotower: /radio|antenna|antenne/, cityblock: CITY, tower: /skyscraper|skyline|hochh/,
  penthouse: /penthouse/, helipad: /helicopter|chopper|helipad/, cybertower: /cyber|robot/, containers: /container|harbou?r|\bdocks?\b|hafen|puerto/, skywhale: /whale/, gasstation: /gas station|petrol|gasoline|tankstelle/,
};

// What a writer calls things that have another name here. These words are part of the list the model may answer with:
// if "seagull" were not allowed, the answer would slide into the "seagrass" that begins alike.
const OTHER_NAMES = `
birds: seagull seagulls gull bird sparrow swallow crow raven dove doves pigeon nightingale swan eagle feather feathers
bar: wine drink drinks whiskey whisky beer rum bottle bottles bourbon tequila liquor tavern pub inn taverna saloon cantina biergarten beerhall beertent nightclub club izakaya bistro
chapel: church bell bells steeple missionbell altar pew
cottage: house farmhouse hut home farm porch
cabin: chalet lodge shack
village: hamlet houses town whitehouse whitehouses township
hillhouse: villa mansion
suburb: bungalow driveway garage neighborhood
gablehouse: townhouse timberhouse
sailboats: sailboat ship boat yacht sail schooner harbor sea ocean waves
fishingboat: rowboat trawler whaler whalingship canoe raft net anchor
ghostship: galleon pirateship pirate shipwreck
cruise: steamer oceanliner
whales: whale
fishschool: fish
tentacles: kraken octopus
sportscar: car convertible racecar lowrider taxi
motorbikes: motorcycle scooter moped vespa
carconvoy: cars traffic headlights truck
train: locomotive rails track tracks traintracks boxcar freighttrain
steamtrain: railway railroad
nighttram: tram streetcar
planes: airplane plane aeroplane airport
bicycles: bike bicycle rickshaw
bench: parkbench chair
roundtree: tree trees
pine: fir spruce evergreen
palm: palmtree palmtrees coconut
deadtree: baretree thorn thorns
flowers: flower wildflowers herbs thyme rosemary meadow garden rainbow
grass: field fields prairie
roses: rose bouquet petals heart hearts love
roots: root mud
oak: vineyard orchard oaktree
hay: haystack wheat cornfield corn
barn: stable tractor cow
sunflowers: sunflower
waterfall: rapids cascade
fallenlog: log wood stump
boulders: rock rocks stone stones cliff hill hills
rockarch: canyon arch
campfire: bonfire fire fireplace flames flame
candles: candle lantern lamp altarcandles
lanternrow: lanterns
lanterntree: incense
streetlamp: lamppost streetlight streetlights
rainwindow: window windows curtain
umbrella_couple: couple lovers umbrella embrace
brokenheart: heartbreak tear tears
phonebooth: phonebox payphone
telephone: phone smartphone cellphone
bed: cradle crib pillow bedroom
teddybear: toy toys doll puppet
books: book library diary newspaper map
polaroid: photo photograph picture camera letter
coffee_shop: cafe coffeehouse coffee
pizza: food burger
shopfront: shop store boutique bakery market bazaar marketstall
supermarket: mall
tenement: apartment apartments building fireescape graffiti
blockhouse: towerblock projects highrise concrete balcony
tower: skyscraper skyscrapers skyline
parkinglot: carpark
speakers: speaker soundsystem amplifier bass sound
lasers: laser strobe strobelight strobelights
djbooth: turntable turntables dj
guitar: guitars banjo ukulele mandolin sitar
violin: fiddle cello harp
trumpet: brass horn trombone flute
saxophone: sax
drums: drum percussion drumkit tabla
piano: grandpiano keyboard organ
mirrorball_room: dancefloor ballroom
crowd: people dancers audience dancer dancing choir partisans
stage: theatre theater concert
redcarpet: premiere gala
stonebridge: bridge bridges well wall canal fountain
swordstone: sword swords knight armor
fort: fortress citadel
palace: opera tajmahal
gate: gates fence
graveyard: grave tombstone cemetery coffin tomb
wolves: wolf dog dogs
snake: serpent
horses: horse carriage cowboy
deer: stag cat rabbit
elephants: elephant tiger lion
owls: owl
bats: bat vampire vampires
ghost: spirit phantom ghosts
devil: demon
skull: bones skeleton
crown: king queen
eye: eyes
giantface: face mask masks
hand: hands
snowman: snowmen
presents: gifts gift present
christmastree: xmastree
santa_sleigh: santa sleigh reindeer
gingerbread: cookies
beachbar: beachhut tikibar
surfboards: surfboard surfer parasol
boardwalk: pier jetty
crane: cranes
containers: container cargo
prison: jail cell bars handcuffs
barricade: riot barbedwire
tank: panzer artillery
hospital: ambulance
courthouse: courtroom
rocket: spacecraft
greektemple: marble column columns pillar
giantstatue: statue
irontower: eiffeltower eiffel
clockface: clock watch clocks
cocktail: martini
champagne: wineglass
cinema: movietheater movie screen
tvwall: television tv
hotel: resort
billboard: roadsign sign signs
circustent: circus clown fairground
comet: shootingstar meteor
flag: soldier soldiers army flags banner
starflowers: starflower starlight
greenhouse: conservatory
skylanterns: skylantern
moneystack: money cash
goldbars: gold treasure
diamonds: diamond jewels jewelry
glasstower: office offices
smoke_stack: smoke chimney chimneys
mosque: minaret
palmstreet: boulevard
spotlight: searchlight
mirrorspire: mirror mirrors
portal: door doorway
crystals: crystal
spheres: bubbles
butterflies: butterfly
fireworks: firework sparkler
balloons: balloon
angelwings: wings
angels: angel
cactus: cacti tumbleweed scorpion
camels: camel caravan
`;
// Words a writer reaches for that no piece can show. They may be answered and are then left out.
const UNSEEN = 'blanket sun moon star stars mountain mountains rain sky night snow ice horizon clouds cloud fog mist wind storm lightning sand beach coast desert forest lake road highway street city island travel blood shadow shadows darkness light silence woman man girl boy child strawberry cake sugar river stream creek brook gun guns weapon spider shark accordion glass glasses barrel barrels runway'.split(' ');
const PIECE = new Set(PIECES), OTHER = new Map(OTHER_NAMES.trim().split('\n').flatMap((row) => { const [id, names] = row.split(': '); return names.split(' ').map((name) => [name, id]); }));
const PLAIN = new Map(PIECES.map((id) => [id.replace(/_/g, '').toLowerCase(), id]));
export const ANSWERS = [...new Set([...PIECES, ...OTHER.keys(), ...UNSEEN])];
const blank = new Set(UNSEEN);
export function pieceFor(name) {
  if (PIECE.has(name)) return name;
  const key = String(name ?? '').toLowerCase().replace(/[^a-z]/g, '');
  if (blank.has(key)) return undefined;
  for (const k of [key, key.replace(/s$/, ''), key.replace(/es$/, ''), `${key}s`]) { const id = PLAIN.get(k) || OTHER.get(k); if (id) return id; }
}

// Is this piece, by any of its names, mentioned in a folded text? How often?
const spoken = new Map();
export function mentions(id, text) {
  if (!spoken.has(id)) {
    const own = id.replace(/_/g, ' ').toLowerCase().replace(/s$/, '');
    const all = [own, ...[...OTHER].filter(([, of]) => of === id).map(([name]) => name.replace(/s$/, ''))];
    spoken.set(id, new RegExp(`\\b(${[...new Set(all)].join('|')})(s|es)?\\b`, 'g'));
  }
  return text.match(spoken.get(id))?.length || 0;
}

// What simply lives in a place, for a scene that is nearly empty or a second visit that would look like the first.
const NATIVE = `
valley: oak stonebridge horses grass windmill birds cottage willow poppies fern
forest: deer pine fern owls fallenlog cabin birch mushrooms campfire
lake: willow reeds cabin birds birch pine boulders fishingboat
alpine: pine cabin deer boulders wolves chapel birch
hilltown: cypress village sailboats chapel birds fishingboat hillhouse
beach: palm sailboats campfire boardwalk surfboards birds dolphins
coast: birds sailboats boulders dolphins lighthouse fishingboat rockarch
oldtown: stonebridge gablehouse clocktower chapel birds bench bicycles
suburbia: suburb oak bicycles swingset roundtree bench
citypark: bench willow oak bicycles geese gazebo birds
desertroad: motel powerline joshua trailer horses mesa cactus
canyon: rockarch mesa cactus horses boulders
dunes: camels palm rockarch ruins
terraces: bamboo lotus lanterntree maple cherry birds
swamp: roots willow reeds owls fern birds deadtree
floes: iceberg iceshards penguins
undersea: fishschool kelp coral jellyfish turtle
railyard: train station warehouse powerline watertower
docks: crane fishingboat warehouse birds lighthouse
waterfront: suspensionbridge ferry bench sailboats birds
highway: bus motorbikes motel diner gasstation
estate: blockhouse swingset bicycles bus bench
street: bus bicycles brownstone coffee_shop shopfront cinema nighttram
alley: bar tenement laundromat motorbikes bicycles
rooftops: skytrain birds glasstower artdeco watertower
skyisles: balloons birds floatingisle
crater: observatory boulders comet
mirror: birds candles piano spotlight
lavafield: volcano boulders ruins
`;
export const NATIVES = Object.fromEntries(NATIVE.trim().split('\n').map((row) => { const [layout, ids] = row.split(': '); return [layout, ids.split(' ')]; }));

// What takes the place of a piece that cannot stand somewhere.
export const STAND_INS = {
  flowers: ['roses'], bar: ['beachbar'], beachbar: ['bar'], cocktail: ['champagne'], train: ['steamtrain', 'skytrain', 'nighttram'], steamtrain: ['train'], motel: ['hotel'], hotel: ['motel'], cabin: ['cottage'], cottage: ['suburb', 'gablehouse'], suburb: ['cottage'], barn: ['cottage'],
  tenement: ['brownstone', 'gablehouse'], brownstone: ['tenement'], gablehouse: ['cottage'], blockhouse: ['tenement'], basketball: ['bench', 'bicycles'], fishingboat: ['sailboats'], bus: ['nighttram'], sportscar: ['motorbikes'], roundtree: ['oak', 'willow'], cathedral: ['chapel'], chapel: ['cathedral'],
};

const set = (text) => new Set(text.split(' '));
export const EASTERN = set('pagoda torii temple shrine thousandgates bathhouse heroncastle paifang stupa angkor buddha stonelantern ramenshop koi lanterntree lanternrow paperlanterns');
// Things one holds in a hand. Drawn as tall as a house they only make sense in a song about them.
export const OBJECTS = set('telephone polaroid basketball soccerball sunglasses highheel dice lighter teddybear pizza clockface matchstick hourglass radio cassette bathtub headphones trophy books');
export const WINTRY = set('igloo iceberg iceshards penguins iceRink snow blizzard');
// Skating and presents: cheerful winters only.
export const FESTIVE = set('iceRink snowman christmastree presents gingerbread santa_sleigh');
// Nothing for a song that happens before there was electric light.
export const MODERN = set(`${GROUPS.City} ${GROUPS['Money and fame']} crane containers diner motel gasstation trailer powerline motorbikes carconvoy bus busstop planes phonebooth telephone polaroid radio supermarket laundromat cinema rollerink pizza basketball lasers speakers djbooth discoball warehouse palmsneon neonheart cassette boombox jukebox helicopter tank ferry cruise`.replace(/\([^)]*\)/g, ''));
export const DREAMY = set(GROUPS['Dreams, only for dreamlike songs'].replace(/\([^)]*\)/g, '') + ' ufo ufoLanded alienhive dysonring lighthouse_space spacestation moonbase astronaut spaceship crashedship tentacles hovercars');
for (const id of ['basalt', 'geyser', 'swing', 'giantstatue', 'airship']) DREAMY.delete(id);
