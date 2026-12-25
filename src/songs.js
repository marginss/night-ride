// Songs that play in the browser's own YouTube or Spotify player. It only sends an id, the names are found here.
import { lookUp, lookUpTitle, songId } from './bridges.js';
import { baseTitle, normalise } from './enrich.js';
import { lyricsFor } from './lyrics.js';
import { backoffUntil, setBackoff, toTrack } from './now.js';
import { apiGet, appToken, retryAfterMs } from './spotify.js';
import { guess } from './titles.js';

const TIMEOUT = 4000;
const DAY = 86400_000;
// How long an answer is kept: a proven song, a name nobody knows, no answer from the shops, no such video.
const KEEP = { song: 365 * DAY, unknown: 14 * DAY, unsure: 10 * 60_000, gone: DAY };
const SAME = 3; // seconds two recordings may differ and still share the timing of the words

const PLAYERS = {
  youtube: { id: /^[\w-]{11}$/, find: fromYouTube, url: (id) => `https://www.youtube.com/watch?v=${id}` },
  spotify: { id: /^[A-Za-z0-9]{22}$/, find: fromSpotify, url: (id) => `https://open.spotify.com/track/${id}` },
};

// -> { from, id } | null
export function pickOf(params) {
  const from = params.get('from') || '', id = params.get('id') || '';
  return Object.hasOwn(PLAYERS, from) && PLAYERS[from].id.test(id) ? { from, id } : null;
}

// -> the data, null when there is no such thing. Throws when there was no answer.
async function ask(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT) });
  if ([400, 401, 403, 404].includes(res.status)) return null;
  if (!res.ok) throw new Error(`songs ${res.status}`);
  return res.json();
}

const oembed = (site, url) => ask(`${site}/oembed?${new URLSearchParams({ format: 'json', url })}`);

const track = (id, title, artist, hit) => ({
  id, title, artists: [artist], album: '', art: null, isrc: null, year: null,
  durationMs: hit ? Math.round(hit.seconds * 1000) : 0,
  lengths: hit?.lengths || [],
  local: !hit,
  deezer: Number(hit?.album) || null,
});

// -> { track, keep }
async function fromYouTube(env, id) {
  const page = await oembed('https://www.youtube.com', PLAYERS.youtube.url(id));
  if (!page) return { track: null, keep: KEEP.gone };
  const guesses = guess(page.title, page.author_name);
  const hit = guesses.length ? await lookUp(...guesses.map(({ artist, title }) => ({ artists: [artist], title, durationMs: 0 }))) : null;
  if (!hit) {
    const { artist, title } = guesses[0] || { artist: String(page.author_name || ''), title: String(page.title || '') };
    return { track: track(`video-${id}`, title.slice(0, 200), artist.slice(0, 200), null), keep: hit === null ? KEEP.unknown : KEEP.unsure };
  }
  // Every word of these names is one the shop lists too. The plain title is the one other players report.
  const ours = hit.song.title, plain = normalise(ours) === baseTitle(hit.title) && normalise(ours) !== normalise(hit.title);
  const title = plain ? ours : hit.title;
  return { track: track(await songId(hit.artist, title), title, hit.artist, hit), keep: KEEP.song };
}

async function fromSpotify(env, id) {
  const access = await backoffUntil(env) > Date.now() ? null : await appToken(env);
  if (access) {
    const res = await apiGet(`/tracks/${id}`, access).catch(() => null);
    if (res?.status === 429) await setBackoff(env, Date.now() + retryAfterMs(res, 30_000));
    const found = res?.ok ? await toTrack(await res.json()) : null;
    if (found && !found.local) return { track: { ...found, id }, keep: KEEP.song };
  }
  // Without the Spotify API: ReccoBeats knows most Spotify ids, artist included.
  const listed = (await ask(`https://api.reccobeats.com/v1/track?${new URLSearchParams({ ids: id })}`).catch(() => null))?.content?.find((t) => String(t?.href).endsWith(`/${id}`));
  const artists = (listed?.artists || []).map((a) => String(a?.name || '').slice(0, 200)).filter(Boolean).slice(0, 10);
  if (listed?.trackTitle && artists.length) {
    const isrc = /^[A-Za-z0-9]{12}$/.test(listed.isrc || '') ? listed.isrc.toUpperCase() : null;
    return { track: { ...track(id, String(listed.trackTitle).slice(0, 300), '', { seconds: Number(listed.durationMs) / 1000 || 0 }), artists, isrc }, keep: KEEP.song };
  }
  // Spotify's public page names the title only.
  const page = await oembed('https://open.spotify.com', PLAYERS.spotify.url(id));
  if (!page?.title) return { track: null, keep: KEEP.gone };
  const title = String(page.title).slice(0, 200), hit = await lookUpTitle(title);
  if (hit) return { track: track(id, hit.title, hit.artist, hit), keep: KEEP.song };
  return { track: { ...track(id, title, '', null), artists: [] }, keep: hit === null ? KEEP.gone : KEEP.unsure }; // new songs get listed soon
}

const stored = (env, { from, id }) => env.DB.prepare('SELECT song FROM songs WHERE source = ? AND expires_at > ?').bind(`${from}:${id}`, Date.now()).first();
const parse = (row, { from, id }) => (row?.song ? { ...JSON.parse(row.song), url: PLAYERS[from].url(id) } : null);

// -> { track }, or { busy } when this visitor or the other side needs a break
export async function findSong(env, pick, mayRead) {
  const row = await stored(env, pick);
  if (row) return { track: parse(row, pick) };
  if (!(await mayRead())) return { busy: 'visitor' };
  let found;
  try {
    found = await PLAYERS[pick.from].find(env, pick.id);
  } catch {
    console.warn(`songs: no answer about a ${pick.from} song`);
    return { busy: 'service' };
  }
  const song = found.track && JSON.stringify(found.track);
  await env.DB.prepare(
    `INSERT INTO songs (source, song, expires_at) VALUES (?, ?, ?)
     ON CONFLICT (source) DO UPDATE SET song = excluded.song, expires_at = excluded.expires_at`
  ).bind(`${pick.from}:${pick.id}`, song, Date.now() + found.keep).run();
  return { track: parse({ song }, pick) };
}

// The timed words, if what plays is as long as the recording they were timed for. Videos often have a longer beginning.
export async function lyricsAt(env, pick, seconds) {
  const track = parse(await stored(env, pick), pick);
  if (!track || track.local || !(seconds > 0)) return null;
  const near = (length) => Math.abs(length - seconds) <= SAME;
  const at = track.durationMs / 1000;
  let words = near(at) ? await lyricsFor(env, track) : null;
  if (!words?.lines.length || !near(words.seconds || at)) {
    // Another edition of the song may fit, its words are kept apart.
    const length = (track.lengths || []).find((l) => near(l) && Math.abs(l - at) > 1);
    words = length ? await lyricsFor(env, { ...track, id: `${track.id}:${length}`, durationMs: length * 1000 }) : null;
  }
  return words?.lines.length && near(words.seconds || seconds) ? words.lines : null;
}
