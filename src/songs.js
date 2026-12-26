// Which song a video is, and what to show for it. The browser only sends the id of the video, everything else is found here.
import { applyDirection, direct, directionOf, directionQuery, roomAhead } from './director.js';
import { baseTitle, factsOf, factsQuery, lookupFacts, normalise, refreshFacts, vibeFor } from './enrich.js';
import { lyricsFor } from './lyrics.js';
import { lookUp, songId } from './shops.js';
import { guess } from './titles.js';

const TIMEOUT = 4000;
const DAY = 86400_000;
// How long an answer is kept: a proven song, a name nobody knows, no answer from the shops, no such video.
const KEEP = { song: 365 * DAY, unknown: 14 * DAY, unsure: 10 * 60_000, gone: DAY };
const SAME = 3; // seconds two recordings may differ and still share the timing of the words
const WATCH = 1500; // a request waits this long for the first scene to be written
const DONE = 60; // seconds until the next question, which also tells the page that everything is said

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const page = (id) => `https://www.youtube.com/watch?v=${id}`;

// What YouTube calls the video. -> null when there is no such video. Throws when there was no answer.
async function nameOf(id) {
  const res = await fetch(`https://www.youtube.com/oembed?${new URLSearchParams({ format: 'json', url: page(id) })}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT) });
  if ([400, 401, 403, 404].includes(res.status)) return null;
  if (!res.ok) throw new Error(`youtube ${res.status}`);
  const { title, author_name: author } = await res.json();
  return { title: String(title || ''), author: String(author || '') };
}

// -> { song, keep }. A song that is not proven has no length and never reaches the language model.
async function identify(id) {
  const video = await nameOf(id);
  if (!video) return { song: null, keep: KEEP.gone };
  const guesses = guess(video.title, video.author), hit = guesses.length ? await lookUp(guesses) : null;
  if (!hit) {
    const { artist, title } = guesses[0] || { artist: video.author, title: video.title };
    return { song: { id: `video-${id}`, title: title.slice(0, 200), artists: [artist.slice(0, 200)], durationMs: 0, proven: false }, keep: hit === null ? KEEP.unknown : KEEP.unsure };
  }
  // Every word of these names is one the shop lists too, whatever the uploader wrote.
  const ours = hit.guess.title, title = normalise(ours) === baseTitle(hit.title) && normalise(ours) !== normalise(hit.title) ? ours : hit.title;
  return {
    song: { id: await songId(hit.artist, title), title, artists: [hit.artist], durationMs: Math.round(hit.seconds * 1000), lengths: hit.lengths, deezer: Number(hit.deezer) || null, proven: true },
    keep: KEEP.song,
  };
}

// Without this table a video is only looked up again, so its trouble is not the listener's.
const stored = (env, id) => env.DB.prepare('SELECT song FROM songs WHERE source = ? AND expires_at > ?').bind(`youtube:${id}`, Date.now()).first().catch(() => null);

// -> { song }, or { busy } when this visitor or the other side needs a break
export async function findSong(env, id, mayRead) {
  const row = await stored(env, id);
  if (row) return { song: row.song && JSON.parse(row.song) };
  if (!(await mayRead())) return { busy: 'visitor' };
  let found;
  try {
    found = await identify(id);
  } catch {
    console.warn('songs: no answer about a video');
    return { busy: 'service' };
  }
  await env.DB.prepare(
    `INSERT INTO songs (source, song, expires_at) VALUES (?, ?, ?)
     ON CONFLICT (source) DO UPDATE SET song = excluded.song, expires_at = excluded.expires_at`
  ).bind(`youtube:${id}`, found.song && JSON.stringify(found.song), Date.now() + found.keep).run().catch(() => console.warn('songs: could not store a song'));
  return { song: found.song };
}

// Everything stored about a song in one trip.
async function known(env, id) {
  const [facts, direction] = (await env.DB.batch([factsQuery(env, id), directionQuery(env, id)])).map((r) => r.results[0] || null);
  return { ...factsOf(facts), state: directionOf(direction) };
}

// Starts whatever is still missing about a song: its scenes, or genre and sound.
async function study(env, ctx, song, { facts, stale, state }, read) {
  try {
    if (!state.known && env.AI && read) state = await direct(env, ctx, song, stale ? null : facts);
    else if (stale) {
      // Known scenes need no facts, and old facts beat waiting. Otherwise genre and sound have to pick the scenes.
      if (facts || state.direction) ctx.waitUntil(refreshFacts(env, ctx, song).catch(() => console.warn('songs: could not refresh facts')));
      else if (!state.pending) facts = await lookupFacts(env, ctx, song);
    }
  } catch {
    console.warn('songs: lookup failed');
  }
  return { facts, state };
}

// What the page needs to know about a song.
// ahead: it comes next, so it must not use up what is kept for songs that are playing. first: the page only waits for the title. mayRead: has this visitor any new songs left?
export async function describeSong(env, ctx, id, song, { ahead, first, mayRead }) {
  const reply = ({ facts, state } = {}, retryAfter = DONE) => ({
    track: { id: song.id, title: song.title, artists: song.artists, url: page(id), durationMs: song.durationMs },
    vibe: applyDirection(vibeFor(song, facts), state?.direction),
    ...(state?.pending ? { pending: true } : {}), ...(state?.more ? { more: true } : {}),
    retryAfter: state?.pending || state?.more ? 1 : retryAfter,
  });
  if (!song.proven) return reply();
  let seen = await known(env, song.id);
  const unread = env.AI && !seen.state.known;
  const read = !unread || ((!ahead || await roomAhead(env)) && await mayRead());
  seen = await study(env, ctx, song, seen, read);
  if (!read) return reply(seen, ahead ? DONE : 20);
  // The first scene is often written within a moment.
  for (const until = Date.now() + WATCH; !ahead && !first && seen.state.pending && Date.now() + 250 < until;) {
    await pause(250);
    seen = await known(env, song.id);
  }
  return reply(seen);
}

// The timed words, if the video is as long as the recording they were timed for. Many videos have a longer beginning.
export async function lyricsAt(env, id, seconds) {
  const row = await stored(env, id), song = row?.song && JSON.parse(row.song);
  if (!song?.proven || !(seconds > 0)) return null;
  const near = (length) => Math.abs(length - seconds) <= SAME;
  const at = song.durationMs / 1000;
  let words = near(at) ? await lyricsFor(env, song) : null;
  if (!words?.lines.length || !near(words.seconds || at)) {
    // Another edition of the song may fit, its words are kept apart.
    const length = song.lengths.find((l) => near(l) && Math.abs(l - at) > 1);
    words = length ? await lyricsFor(env, { ...song, id: `${song.id}:${length}`, durationMs: length * 1000 }) : null;
  }
  return words?.lines.length && near(words.seconds || seconds) ? words.lines : null;
}

export async function purgeExpired(env) {
  const now = Date.now();
  await env.DB.batch(['track_vibes', 'lyrics', 'directions', 'songs'].map((table) => env.DB.prepare(`DELETE FROM ${table} WHERE expires_at <= ?`).bind(now)));
}
