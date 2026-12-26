// Names of real videos. The likeliest guess has to come first, or at least be among the few that get looked up.
import assert from 'node:assert/strict';
import test from 'node:test';
import './helpers.mjs';

const { guess } = await import('../src/titles.js');

const FIRST = [
  ['The Killers - Mr. Brightside (Official Music Video)', 'TheKillersVEVO', 'The Killers', 'Mr. Brightside'],
  ['Mr. Brightside', 'The Killers - Topic', 'The Killers', 'Mr. Brightside'],
  ['Queen – Bohemian Rhapsody (Official Video Remastered)', 'Queen Official', 'Queen', 'Bohemian Rhapsody'],
  ['Bohemian Rhapsody (2011 Mix)', 'Queen - Topic', 'Queen', 'Bohemian Rhapsody (2011 Mix)'],
  ['Live Forever', 'Oasis - Topic', 'Oasis', 'Live Forever'],
  ['Video Killed The Radio Star', 'The Buggles - Topic', 'The Buggles', 'Video Killed The Radio Star'],
  ['The Buggles - Video Killed The Radio Star (Official Music Video)', 'TheBugglesVEVO', 'The Buggles', 'Video Killed The Radio Star'],
  ['a-ha - Take On Me (Official Video) [4K]', 'a-ha', 'a-ha', 'Take On Me'],
  ['Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)', 'Rick Astley', 'Rick Astley', 'Never Gonna Give You Up'],
  ['HeXer feat. Raportagen - ignoRANT (Official Video)', 'HeXer', 'HeXer', 'ignoRANT'],
  ['Artist ft. Guest "Some Song" (Official Video)', 'Label', 'Artist', 'Some Song'],
  ['Artist - Some Song feat. Guest | Official Video', 'Label', 'Artist', 'Some Song'],
  ['Luis Fonsi - Despacito ft. Daddy Yankee', 'LuisFonsiVEVO', 'Luis Fonsi', 'Despacito'],
  ['Mark Ronson - Uptown Funk (Official Video) ft. Bruno Mars', 'MarkRonsonVEVO', 'Mark Ronson', 'Uptown Funk'],
  ['Daft Punk - Get Lucky (Official Audio) ft. Pharrell Williams, Nile Rodgers', 'DaftPunkVEVO', 'Daft Punk', 'Get Lucky'],
  ['Coldplay - Yellow (Live in São Paulo 2017) | HD', 'Coldplay', 'Coldplay', 'Yellow'],
  ['Tyler, The Creator - SEE YOU AGAIN (Visualizer) ft. Kali Uchis', 'TylerTheCreatorVEVO', 'Tyler, The Creator', 'SEE YOU AGAIN'],
  ['Toto - Africa (Official HD Video)', 'TotoVEVO', 'Toto', 'Africa'],
  ['Stromae - Papaoutai (Clip Officiel)', 'StromaeVEVO', 'Stromae', 'Papaoutai'],
  ['Pink Floyd - "Wish You Were Here" (Official Audio)', 'Pink Floyd', 'Pink Floyd', 'Wish You Were Here'],
  ['Eminem - Lose Yourself [HD]', 'msvogue23', 'Eminem', 'Lose Yourself'],
  ['Kendrick Lamar - HUMBLE.', 'KendrickLamarVEVO', 'Kendrick Lamar', 'HUMBLE.'],
  ['AC/DC - Back In Black (Official 4K Video)', 'AC/DC', 'AC/DC', 'Back In Black'],
  ['Wham! - Last Christmas (Official Video)', 'WhamVEVO', 'Wham!', 'Last Christmas'],
  ['Rammstein - Du Hast (Official 4K Video)', 'Rammstein Official', 'Rammstein', 'Du Hast'],
  ['Linkin Park - Numb (Official Music Video) [4K UPGRADE]', 'Linkin Park', 'Linkin Park', 'Numb'],
  ['Lil Nas X - Old Town Road (Official Movie) ft. Billy Ray Cyrus', 'LilNasXVEVO', 'Lil Nas X', 'Old Town Road'],
  ['Adele - Someone Like You Official Music Video HD', 'AdeleVEVO', 'Adele', 'Someone Like You'],
  ['YOASOBI「夜に駆ける」 Official Music Video', 'Ayase / YOASOBI', 'YOASOBI', '夜に駆ける'],
  ['米津玄師 - Lemon / Kenshi Yonezu', 'Kenshi Yonezu  米津玄師', '米津玄師', 'Lemon'],
  ['【MV】ヨルシカ - ただ君に晴れ (MUSIC VIDEO)', 'ヨルシカ / n-buna Official', 'ヨルシカ', 'ただ君に晴れ'],
  ['宇多田ヒカル「First Love」Music Video(4K UPGRADE)', 'Hikaru Utada', '宇多田ヒカル', 'First Love'],
];
const AMONG = [
  ['Hallelujah by Jeff Buckley (lyrics)', 'some lyrics guy', 'Jeff Buckley', 'Hallelujah'],
  ['Creep - Radiohead | Lyrics', 'Lyric Land', 'Radiohead', 'Creep'],
  ['Stand By Me, Ben E King, 1961', 'jonnyfavorite', 'Ben E King', 'Stand By Me'],
  ["BTS (방탄소년단) 'Dynamite' Official MV", 'HYBE LABELS', 'BTS', 'Dynamite'],
  ['IU(아이유) _ Blueming(블루밍) MV', '1theK (원더케이)', 'IU', 'Blueming'],
  ['PSY - GANGNAM STYLE(강남스타일) M/V', 'officialpsy', 'PSY', 'GANGNAM STYLE'],
  ['Ado - 新時代 (ウタ from ONE PIECE FILM RED)', 'Ado', 'Ado', '新時代'],
  ['Lady Gaga, Bruno Mars - Die With A Smile (Official Music Video)', 'LadyGagaVEVO', 'Lady Gaga', 'Die With A Smile'],
  ['Simon & Garfunkel - The Sound of Silence (Audio)', 'SimonGarfunkelVEVO', 'Simon & Garfunkel', 'The Sound of Silence'],
];

test('reads artist and title from the names of videos', () => {
  for (const [name, author, artist, title] of FIRST) assert.deepEqual(guess(name, author)[0], { artist, title }, name);
  for (const [name, author, artist, title] of AMONG) assert.ok(guess(name, author).some((g) => g.artist === artist && g.title === title), `${name}: ${JSON.stringify(guess(name, author))}`);
});

test('odd names give few or no guesses and never fail', () => {
  for (const name of ['', '   ', '-', '((((', '【】', '🎵🎵🎵', 'a'.repeat(5000), '- - - -', '"', '「」', null, undefined, '(official video)']) {
    const list = guess(name, name);
    assert.ok(list.length <= 6);
    for (const g of list) assert.ok(g.artist && g.title && g.title.length <= 200);
  }
  const start = performance.now();
  guess(`${'( '.repeat(150)}`, 'x'); guess(`${' official'.repeat(33)}`, 'x'); guess(`${'- "'.repeat(100)}`, 'x');
  assert.ok(performance.now() - start < 200, 'no name takes long');
});
