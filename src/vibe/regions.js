// Which part of the world a song lives in: from artist, genre, place names and the language it is sung in.
import { fold } from './parse.js';

export const REGIONS = ['america', 'britain', 'northeurope', 'france', 'mediterranean', 'easteurope', 'latin', 'caribbean', 'africa', 'arabia', 'india', 'eastasia', 'anywhere'];

const table = (text) => text.trim().split('\n').map((row) => { const at = row.indexOf(': '); return [row.slice(0, at), row.slice(at + 2)]; });

// Only artists whose songs mostly live where they come from. A band that sings about everywhere is left to the words.
const ARTISTS = new Map(table(`
america: kendrick lamar/jay z/nas/2pac/tupac/the notorious b i g/notorious b i g/dr dre/snoop dogg/ice cube/n w a/mobb deep/wu tang clan/outkast/a tribe called quest/public enemy/run dmc/beastie boys/cypress hill/dmx/50 cent/eminem/pop smoke/21 savage/migos/lil baby/future/bruce springsteen/johnny cash/dolly parton/willie nelson/hank williams/john denver/chris stapleton/luke combs/morgan wallen/zach bryan/kacey musgraves/tyler childers/creedence clearwater revival/eagles/tom petty/lynyrd skynyrd/aretha franklin/otis redding/al green/sam cooke/ray charles/etta james/marvin gaye/bill withers/billie holiday/robert johnson/muddy waters/bb king/b b king/the beach boys/elvis presley/chuck berry/lana del rey/the strokes/ramones/the doors/red hot chili peppers/bob dylan/simon and garfunkel
britain: the beatles/the kinks/oasis/blur/pulp/suede/the smiths/morrissey/joy division/new order/the clash/arctic monkeys/the streets/stormzy/skepta/dave/central cee/slowthai/little simz/loyle carner/dizzee rascal/wiley/big shaq/amy winehouse/adele/burial/the pogues/the dubliners/the cranberries/madness/the specials/the jam/sex pistols/kate bush/the libertines
northeurope: rammstein/kraftwerk/peter fox/seeed/marteria/materia/marsimoto/casper/cro/apache 207/capital bra/samra/bonez mc/gzuz/haftbefehl/celo and abdi/ssio/xatar/sido/bushido/kool savas/fler/samy deluxe/k i z/kraftklub/deichkind/antilopen gang/shirin david/nina chuba/paula hartmann/ikkimel/ski aggu/domiziana/tokio hotel/die arzte/die toten hosen/feine sahne fischfilet/beatsteaks/herbert gronemeyer/udo lindenberg/rio reiser/ton steine scherben/element of crime/annenmaykantereit/bosse/clueso/philipp poisel/tim bendzko/max giesinger/mark forster/wir sind helden/silbermond/juli/nena/falco/trio/ideal/helene fischer/andrea berg/roland kaiser/udo jurgens/marianne rosenberg/howard carpendale/wolfgang petry/reinhard mey/hannes wader/bohse onkelz/wanda/bilderbuch/tocotronic/die fantastischen vier/paul kalkbrenner/mayhem/burzum/darkthrone/emperor/immortal/wardruna/heilung/amon amarth/bjork/sigur ros/of monsters and men/aurora/edvard grieg
france: edith piaf/charles aznavour/jacques brel/yves montand/charles trenet/serge gainsbourg/francoise hardy/jane birkin/brigitte bardot/stromae/angele/clara luciani/christine and the queens/pnl/booba/nekfeu/sch/ninho/jul/damso/orelsan/aya nakamura/gims/dadju/indochine/mylene farmer/telephone/yann tiersen/zaz/erik satie/claude debussy
mediterranean: lucio battisti/adriano celentano/mina/domenico modugno/maneskin/eros ramazzotti/laura pausini/andrea bocelli/zucchero/toto cutugno/umberto tozzi/al bano/paolo conte/fabrizio de andre/amalia rodrigues/mariza/madredeus/paco de lucia/camaron de la isla/rosalia/ennio morricone/antonio vivaldi/mikis theodorakis
easteurope: molchat doma/кино/kino/молчат дома/buerak/t a t u/little big/ic3peak/goran bregovic/emir kusturica/fanfare ciocarlia/shantel/boban markovic/pyotr ilyich tchaikovsky/igor stravinsky/dmitri shostakovich/sergei prokofiev/sergei rachmaninoff
latin: peso pluma/natanael cano/junior h/fuerza regida/vicente fernandez/jose alfredo jimenez/chavela vargas/luis miguel/juan gabriel/natalia lafourcade/mon laferte/soda stereo/gustavo cerati/los fabulosos cadillacs/anitta/ludmilla/caetano veloso/gilberto gil/gal costa/os mutantes/joao gilberto/antonio carlos jobim/astrud gilberto/astor piazzolla/carlos gardel/karol g/j balvin/maluma/feid/shakira/selena/los tigres del norte/grupo frontera/mana/mercedes sosa
caribbean: bob marley/bob marley and the wailers/peter tosh/burning spear/toots and the maytals/jimmy cliff/sean paul/shaggy/vybz kartel/popcaan/lee scratch perry/king tubby/sister nancy/bad bunny/daddy yankee/don omar/ozuna/anuel aa/rauw alejandro/celia cruz/hector lavoe/buena vista social club/compay segundo/ibrahim ferrer/harry belafonte/chronixx/koffee/desmond dekker/juan luis guerra/aventura/romeo santos
africa: burna boy/wizkid/davido/rema/asake/ayra starr/tems/fela kuti/tony allen/black coffee/kabza de small/dj maphorisa/uncle waffles/tyla/ali farka toure/tinariwen/bombino/mulatu astatke/hailu mergia/miriam makeba/hugh masekela/ladysmith black mambazo/youssou ndour/salif keita/amadou and mariam/angelique kidjo/brenda fassie/ckay/mr eazi/tiwa savage/master kg/diamond platnumz
arabia: umm kulthum/fairuz/abdel halim hafez/أم كلثوم/فيروز/عبد الحليم حافظ/amr diab/nancy ajram/khaled/cheb mami/cheb khaled/rachid taha/tarkan/sezen aksu/baris manco/altin gun/elissa/saad lamjarred/ibrahim tatlises/googoosh/omar souleyman
india: a r rahman/shreya ghoshal/arijit singh/lata mangeshkar/ravi shankar/nusrat fateh ali khan/anoushka shankar/diljit dosanjh/ap dhillon/sidhu moose wala/sukhwinder singh/kishore kumar/asha bhosle/panjabi mc/udit narayan/sonu nigam/mohammed rafi
eastasia: bts/jung kook/jimin/blackpink/jennie/rose/lisa/jisoo/twice/red velvet/itzy/ive/g i dle/le sserafim/newjeans/aespa/stray kids/ateez/seventeen/exo/nct 127/enhypen/bigbang/g dragon/2ne1/psy/iu/taeyeon/bibi/yoasobi/ado/zutomayo/vaundy/kenshi yonezu/米津玄師/fujii kaze/藤井風/radwimps/bump of chicken/one ok rock/asian kung fu generation/joe hisaishi/久石譲/utada hikaru/宇多田ヒカル/hikaru utada/mariya takeuchi/竹内まりや/tatsuro yamashita/山下達郎/anri/taeko onuki/yellow magic orchestra/ryuichi sakamoto/坂本龍一/x japan/babymetal/dir en grey/perfume/kyary pamyu pamyu/hatsune miku/初音ミク/ichiko aoba/青葉市子/lisa japan/teresa teng/鄧麗君/faye wong/王菲/jay chou/周杰倫/周杰伦/jj lin/林俊傑/eason chan/陳奕迅/nujabes
`).flatMap(([region, names]) => names.split('/').map((name) => [name, region])));

// Read in this order, so that "latin" does not swallow salsa and "pop" is never asked.
const GENRES = table(`
caribbean: reggae|dancehall|ska jamaica|rocksteady|soca|calypso|\\bdub\\b|lovers rock|salsa|merengue|bachata|son cubano|mambo|reggaeton|dembow|cuban|urbano latino
africa: afro|african|afrik|amapiano|gqom|highlife|soukous|mbalax|ethio|kizomba|kwaito|desert blues|tuareg
arabia: arab|\\brai\\b|khaliji|dabke|gnawa|maghreb|turk|anatolian|persian|iranian|hebrew|israeli
india: bollywood|indian|indisch|desi\\b|filmi|hindi|tamil|telugu|kollywood|punjabi|bhangra|hindustani|carnatic|\\braga\\b|qawwali|sufi
easteurope: balkan|klezmer|romani|gypsy|russ|slavic|ukrain|polish|polnisch|serb|bulgar|roman(ian|ia)\\b|czech
mediterranean: ital|canzone|napolet|cantautori|flamenco|rumba flamenca|fado|greek|griech|laiko|laika|rebetiko|spanish pop|pop espanol
france: french|chanson|franz|francais|variete
northeurope: german|deutsch|schlager|volksmusik|austropop|austria|wienerlied|\\bndw\\b|neue deutsche|swedish|scandinav|norweg|danish|nordic|finnish|iceland|dutch|viking|berlin|ballermann|kinderlieder
latin: latin|mexic|corrido|mariachi|ranchera|banda\\b|norteno|cumbia|tejano|tango|bossa|samba|\\bmpb\\b|brazil|brasil|sertanejo|forro|\\baxe\\b|funk carioca|vallenato|raices|andin|en espanol
eastasia: j pop|jpop|j rock|k pop|kpop|korean|japan|anime|enka|c pop|mandopop|cantopop|chinese|asiat|taiwan|thai|vietnam|v pop|opm|pinoy|vocaloid|city pop
britain: uk drill|uk rap|uk hip hop|grime|britpop|brit pop|british|uk garage|2 step|celtic|irish|scottish|shanty|shanties|two tone|2 tone
america: country|americana|bluegrass|southern|delta blues|chicago|west coast|east coast|g funk|gangsta|boom bap|motown|new orleans|dixieland|honky|appalach|outlaw|memphis|detroit|atlanta
`).map(([region, test]) => [region, new RegExp(test)]);

const PLACES = table(`
america: america|american|\\busa\\b|new york|brooklyn|manhattan|harlem|bronx|los angeles|hollywood|california|compton|san francisco|vegas|nevada|texas|chicago|detroit|memphis|nashville|tennessee|kentucky|virginia|carolina|georgia|alabama|mississippi|louisiana|new orleans|arizona|miami|florida|atlanta|seattle|new jersey|philadelphia|boston|appalachia\\w*|ohio|kansas|wyoming|montana|colorado
britain: britain|british|england|english|london|manchester|liverpool|glasgow|scotland|scottish|ireland|irish|dublin|belfast|sheffield|bristol|birmingham|salford|wales|soho|brixton
northeurope: german|germany|berlin|hamburg|frankfurt|munich|cologne|koln|bavaria\\w*|austria\\w*|vienna|wien|swiss|switzerland|zurich|netherlands|dutch|amsterdam|sweden|swedish|stockholm|norway|norwegian|oslo|nordic|scandinavia\\w*|denmark|copenhagen|finland|helsinki|iceland\\w*|reykjavik|north sea|baltic|sylt
france: france|french|paris|parisian|marseille|provence|riviera|normandy|brittany|belgi\\w+|brussels
mediterranean: mediterranean|italy|italian|rome|naples|venice|sicily|tuscany|milan|spain|spanish|barcelona|madrid|seville|andalusia\\w*|mallorca|ibiza|greece|greek|athens|portugal|portuguese|lisbon
easteurope: russia\\w*|moscow|soviet|st petersburg|ukrain\\w+|poland|polish|warsaw|balkan\\w*|serbia\\w*|belgrade|bosnia\\w*|romania\\w*|bulgaria\\w*|hungar\\w+|prague|budapest|transylvania
caribbean: caribbean|jamaica\\w*|kingston|trenchtown|cuba|cuban|havana|puerto ric\\w+|san juan|haiti|trinidad|barbados|bahamas|dominican
latin: mexic\\w+|brazil\\w*|\\brio\\b|sao paulo|argentin\\w+|buenos aires|colombia\\w*|medellin|bogota|chile\\w*|peru\\w*|andes|andean|venezuela\\w*|latin america
africa: africa\\w*|nigeria\\w*|lagos|ghana\\w*|accra|kenya\\w*|nairobi|johannesburg|soweto|cape town|senegal\\w*|dakar|mali|ethiopia\\w*|congo\\w*|kinshasa|serengeti|kilimanjaro|savanna\\w*|township
arabia: arab\\w*|egypt\\w*|cairo|morocc\\w+|marrakesh|marrakech|algeria\\w*|tunisia\\w*|lebanon|beirut|persia\\w*|iran\\w*|turkey|turkish|istanbul|bosphorus|ottoman|sahara|dubai|syria\\w*|kasbah|casbah
india: india|indian|mumbai|bombay|delhi|punjab\\w*|kashmir\\w*|rajasthan\\w*|bollywood|goa|calcutta|kolkata|pakistan\\w*|bengal\\w*
eastasia: japan\\w*|tokyo|kyoto|osaka|shibuya|okinawa|korea\\w*|seoul|gangnam|china|chinese|shanghai|hong kong|beijing|taiwan\\w*|taipei|vietnam\\w*|thailand|bangkok|indonesia\\w*|java|manila
`).map(([region, test]) => [region, new RegExp(`\\b(${test})\\b`)]);

const SCRIPT = [[/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/g, 'eastasia'], [/[\u0600-\u06ff\u0590-\u05ff]/g, 'arabia'], [/[\u0400-\u04ff]/g, 'easteurope'], [/[\u0900-\u0dff]/g, 'india'], [/[\u0370-\u03ff]/g, 'mediterranean']];
// Small words that carry a language, as fold() leaves them. English words that look the same are not in here.
const SPEECH = Object.entries({
  northeurope: 'der das ich und nicht ein eine mein dein wir ist mit auf den dem bin bist sie kein aber wenn noch jag och inte det som ikke jeg niet een het',
  france: 'le les des du une et mon ma tu est dans pour sur pas que qui moi toi je suis vous nous avec cest jai',
  mediterranean: 'il che di non sono per una mio mia sei ma con della nel questo piu perche ti lo ciao amore',
  latin: 'el los las que te yo con una es como pero mi tu esta quiero porque voce nao eu meu minha pra muy cuando',
  arabia: 'bir ve bu ben sen icin gibi ne cok beni seni degil habibi ya albi inta ana wala',
  india: 'hai mein tere mere tera mera dil hain ke ki se nahi tu main jaan piya chal',
}).map(([region, words]) => [region, new Set(words.split(' '))]);

// The language alone says little about a borrowed word, so a good part of the text has to agree.
export function regionOfWords(text) {
  const plain = String(text ?? '');
  for (const [script, region] of SCRIPT) if ((plain.match(script)?.length || 0) > 0.15 * plain.replace(/\s/g, '').length) return region;
  const tokens = fold(plain).split(' ').slice(0, 400);
  if (tokens.length < 12) return undefined;
  let best, most = 0.14;
  for (const [region, set] of SPEECH) { const share = tokens.filter((t) => set.has(t)).length / tokens.length; if (share > most) { most = share; best = region; } }
  return best;
}
// The first place that is named wins: "Lagos beach party, London later" lives in Lagos.
export function regionOfPlaces(text) {
  const plain = fold(text);
  let best, first = Infinity;
  for (const [region, test] of PLACES) { const at = plain.search(test); if (at >= 0 && at < first) { first = at; best = region; } }
  return best;
}
export const regionOfArtist = (names) => { for (const name of names) if (ARTISTS.has(name)) return ARTISTS.get(name); };
export function regionOfGenres(genres) {
  for (const raw of genres) { const g = fold(raw); for (const [region, test] of GENRES) if (test.test(g)) return region; }
}

// What stands in one part of the world only, with the parts it belongs to. "anywhere" allows all of them.
const BOUND = new Map(table(`
america: brownstone hydrant artdeco
america latin: motel diner trailer watertower cactus joshua mesa hoodoo
northeurope britain france easteurope: gablehouse
northeurope: canalhouses brandenburg tvtower stavechurch longhouse
france: irontower
britain: stonehenge
mediterranean: colosseum gondolas
mediterranean britain france: aqueduct
easteurope: oniondomes
latin: maya
arabia africa: camels pyramid sphinx petra ziggurat kasbah
arabia africa india easteurope: mosque
africa: baobab acacia
africa india eastasia: elephants
eastasia india: pagoda torii temple shrine thousandgates bathhouse heroncastle paifang stupa angkor buddha stonelantern ramenshop koi lanterntree lanternrow paperlanterns skylanterns terraces lotus
america britain northeurope france eastasia: suburbia
america latin arabia africa: desertroad
america latin arabia africa india: dunes
america latin arabia africa mediterranean: canyon
`).flatMap(([regions, ids]) => ids.split(' ').map((id) => [id, new Set(regions.split(' '))])));
// For pieces and layouts alike.
export const atHome = (id, region) => !region || region === 'anywhere' || !BOUND.has(id) || BOUND.get(id).has(region);
export const bound = (id) => BOUND.has(id);
