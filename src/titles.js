// Works out artist and title from the name of a YouTube video. These are only guesses: a shop has to know the song.
import { normalise } from './enrich.js';

// Words that describe the video or the edition, not the song.
const ABOUT = String.raw`official|officiel(?:le)?|oficial|ufficiale|offizielle[sr]?|videoclip|video ?clip|music videos?|musikvideo|clip|video|vídeo|audio|m\/?v|lyrics?|letras?|paroles|testo|songtext|visuali[sz]er|visual|color coded|hd|hq|uhd|4k|8k|(?:240|360|480|720|1080|1440|2160)p|\d\dfps|re-?master(?:ed)?|re-?upload(?:ed)?|live|acoustic|session|performance|concert|tour|explicit|clean|uncensored|radio edit|single version|album version|full (?:song|album|version)|full|new song|premiere|with subtitles|eng(?:lish)? subs?|subtitulado|sub español|karaoke|ost|soundtrack|from (?:the|")|prod\.?|out now|teaser|trailer|公式|歌詞|中字|高清|完整版|官方|ミュージックビデオ|オフィシャル|뮤직비디오|가사|공식`;
const NOISE = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${ABOUT})(?![\p{L}\p{N}])|公式|歌詞|官方|ミュージックビデオ|オフィシャル|뮤직비디오|가사`, 'iu');
// A whole part of the name that says nothing else, like "Official Video" or "Live at Wembley 1986".
const FILLER = new RegExp(String.raw`^(?:(?:${ABOUT}|the|with|in|and|&|music|song|original|\d{4})[\s:,.\-/]*)+$|^live\b.*\b(?:at|in|on|from|session|\d{4})\b|^(?:at|from) .*\b\d{4}\b|公式|歌詞|官方|ミュージックビデオ|オフィシャル|뮤직비디오`, 'iu');
// The same at the end of a title without any brackets.
const TAIL = new RegExp(String.raw`(?<=\S)\s+(?:(?:the )?official(?: (?:music|lyrics?|hd|4k|live))*(?: (?:video|audio|visuali[sz]er|clip|mv|m\/v))?|(?:music|lyrics?|video) (?:video|clip)|(?:official )?m\/?v|visuali[sz]er|with lyrics|lyrics|video ?clip|clip officiel|video oficial|videoclip(?: oficial)?|video ufficiale|offizielles (?:musik)?video|hd|hq|uhd|4k|8k|(?:720|1080|2160)p|\d\dfps|re-?mastered(?: \d{4})?|\d{4} re-?master(?:ed)?)\s*$`, 'iu');
// Guests can also stand before the title: "Artist feat. Guest - Title"
const FEAT = /\s*[([]?\s*(?<![\p{L}\p{N}])(?:feat|ft|featuring)(?:\.|(?=\s))\s*(?:(?! - )[^()[\]|"])*[)\]]?/iu;
const GROUP = /\s*(?:\(([^()]*)\)|\[([^[\]]*)\]|\{([^{}]*)\})/gu;
const TOPIC = /^(.+?) - (?:topic|thema|tema|sujet|topik|トピック|主題|主题|주제)$/iu;

const tidy = (text) => text.replace(/\s+/g, ' ').replace(/^[\s\-|:,.·•~/]+(?=\S)|[\s\-|:,·•~/]+$/gu, '').replace(/^(["'])([^"']+)\1$/, '$2').trim();

// Wide brackets, dashes and quotes all become the plain ones.
function plain(text) {
  return String(text || '').normalize('NFC').slice(0, 300)
    .replace(/[\u200b-\u200f\u2060\ufe0f]|\p{Extended_Pictographic}/gu, (c) => (/[©®™\d#*]/.test(c) ? '' : ' '))
    .replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/[［【〔〖]/g, '[').replace(/[］】〕〗]/g, ']')
    .replace(/[“”„‟«»＂]/g, '"').replace(/[‘’‚‛`´]/g, "'").replace(/[｜￨│]/g, '|').replace(/／/g, '/')
    .replace(/(^|\s)'([^']{2,})'(?=\s|$)/g, '$1"$2"').replace(/\s+(?:[‐‑‒–—―−－ー~～_]|--)\s+/g, ' - ').replace(/\s*[–—―]\s*/g, ' - ')
    .replace(/(?:\s+#[\p{L}\p{N}_]+)+\s*$/u, '').replace(/\s+/g, ' ').trim();
}

// Takes away brackets that talk about the video, guests, and the same words at the end.
function strip(text) {
  let t = text;
  for (let before = ''; before !== t;) {
    before = t;
    t = t.replace(GROUP, (all, a, b, c) => { const inside = (a ?? b ?? c).trim(); return !inside || NOISE.test(inside) || /^(?:feat|ft|featuring|with)\b/i.test(inside) || /^\d{4}$/.test(inside) ? ' ' : all; });
    t = t.replace(FEAT, ' ').replace(TAIL, '');
    t = tidy(t);
  }
  return t;
}

const bare = (text) => tidy(text.replace(GROUP, ' '));

// "TheKillersVEVO" -> "The Killers"
function channel(author) {
  let name = plain(author);
  if (/VEVO$/i.test(name)) name = name.replace(/\s*VEVO$/i, '').replace(/(?<=\p{Ll})(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})/gu, ' ');
  return tidy(name.replace(/\s*(?:\(|\[)?\b(?:official(?: (?:artist )?(?:channel|youtube|music))?|officiel|oficial|music|tv|channel|band)\b(?:\)|\])?$/iu, '').replace(/\s*(?:オフィシャル|公式|official).*$/iu, '')) || name;
}

// -> up to six { artist, title }, the likeliest first
export function guess(name, author) {
  const list = [], seen = new Set();
  const add = (artist, title) => {
    [artist, title] = [tidy(artist || ''), tidy(title || '')];
    const key = `${normalise(artist)}|${normalise(title)}`;
    if (!normalise(artist) || !normalise(title) || seen.has(key)) return;
    seen.add(key);
    list.push({ artist: artist.slice(0, 200), title: title.slice(0, 200) });
  };
  const raw = plain(name);
  // Channels made by YouTube for an artist carry the plain title.
  const topic = TOPIC.exec(plain(author));
  if (topic) {
    const title = tidy(raw.replace(FEAT, ' '));
    add(topic[1], title);
    add(topic[1], strip(raw));
    add(topic[1].split(/\s*(?:,|&| x )\s*/i)[0], strip(raw));
    return list;
  }
  const by = channel(author);

  // Japanese and Korean names often put the title into corner brackets: YOASOBI「夜に駆ける」
  const corner = /[「『]([^」』]+)[」』]/u.exec(raw);
  if (corner) {
    const outside = strip(raw.replace(/[「『][^」』]*[」』]/gu, ' - ')).split(' - ').map(tidy).filter((p) => p && !FILLER.test(p));
    add(outside[0] || by, strip(corner[1]));
    add(by, strip(corner[1]));
  }
  // "Title | Artist | Official Video"
  const pieces = strip(raw.replace(/[「」『』]/gu, ' ')).split(/\s*(?:\||\/\/|•)\s*|\s+\/\s+/u).map(strip).filter((p) => p && !FILLER.test(p));
  const main = pieces.find((p) => p.includes(' - ')) || pieces[0] || strip(raw);
  let parts = main.split(' - ').map(strip).filter((p) => p && !FILLER.test(p));
  if (parts.length < 2) parts = (/^(.{2,60}?)(?:\s-|-\s|:\s)(.+)$/u.exec(main)?.slice(1) || [main]).map(strip).filter((p) => p && !FILLER.test(p));
  const quoted = /^(.*?)\s*"([^"]+)"/u.exec(main);
  const first = (artist) => artist.split(/\s*(?:,|&|\+|\/)\s*|\s+(?:x|and|vs\.?|with|y|et|und)\s+/iu)[0];

  if (parts.length >= 2) {
    const [a, b] = parts, title = b.replace(/^"([^"]+)".*$/, '$1');
    add(a, title);
    add(bare(a), bare(title));
    if (first(a) !== a) add(first(a), bare(title));
    add(b, a);
    if (parts[2]) add(by, b);
    if (normalise(by) !== normalise(a)) add(by, a);
  } else if (quoted) {
    add(quoted[1] || by, strip(quoted[2]));
    add(bare(quoted[1]), strip(quoted[2]));
    add(by, strip(quoted[2]));
  } else if (parts.length) {
    add(by, parts[0]);
    if (pieces.length >= 2) { add(pieces[1], pieces[0]); add(pieces[0], pieces[1]); }
    const said = /^(.+) by (.+)$/iu.exec(parts[0]);
    if (said) add(said[2], said[1]);
    const [title, artist] = parts[0].split(/,\s+/);
    if (artist) add(artist, title);
    add(by, bare(parts[0]));
    add(first(by), parts[0]);
  }
  return list.slice(0, 6);
}
