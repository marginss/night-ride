import { baseTitle, normalise, sameSong } from './enrich.js';

const API = 'https://lrclib.net/api';
const HEADERS = { 'User-Agent': 'NightRide/1.0 (https://marginss.com/nightride)', Accept: 'application/json' };
const DAY = 86400_000;
const HEDGE = 500; // when to search as well, if the exact answer is slow

// "[01:23.45] text" -> [83.45, 'text']
export function parseLrc(text) {
  const lines = [];
  const offset = Number(/\[offset:\s*([+-]?\d+)\]/i.exec(text || '')?.[1] || 0) / 1000;
  for (const row of String(text || '').split('\n')) {
    const times = [...row.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
    if (!times.length) continue;
    const words = row.replace(/\[[^\]]*\]|<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 240);
    for (const [, m, s] of times) lines.push([Math.max(0, Math.round((m * 60 + Number(s.replace(':', '.')) - offset) * 100) / 100), words]);
  }
  return lines.sort((a, b) => a[0] - b[0]).slice(0, 600);
}

async function ask(path, params) {
  const res = await fetch(`${API}${path}?${new URLSearchParams(params)}`, { headers: HEADERS, signal: AbortSignal.timeout(6000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`lrclib ${res.status}`);
  return res.json();
}

async function find(track) {
  const seconds = track.durationMs / 1000;
  // Trackers do not always know how long a song is.
  const near = (hit, max) => !seconds || Math.abs((hit.duration || 0) - seconds) <= max;
  const search = async (title) => {
    const found = await ask('/search', { track_name: title, artist_name: track.artists[0] });
    return Array.isArray(found) ? found : [];
  };
  // "Song - Remastered 2011" is often listed as plain "Song".
  const plain = baseTitle(track.title), titles = plain !== normalise(track.title) ? [track.title, plain] : [track.title];
  let searching = null, failed = false;
  const tried = (promise, none) => promise.catch(() => { failed = true; return none; });
  const searchAll = () => (searching ||= Promise.all(titles.map((title) => tried(search(title), []))));
  let exact = null;
  if (seconds) {
    const timer = setTimeout(searchAll, HEDGE);
    exact = await tried(ask('/get', { track_name: track.title, artist_name: track.artists[0], album_name: track.album, duration: String(Math.round(seconds)) }), null);
    clearTimeout(timer);
    if (exact?.syncedLyrics) return exact;
  }
  const found = (await searchAll()).flat();
  const hits = found.filter((h) => sameSong(track, h.trackName, h.artistName))
    .sort((a, b) => Math.abs(a.duration - seconds) - Math.abs(b.duration - seconds));
  // Timing only fits a recording of the same length, the words fit any.
  const timed = hits.find((h) => h.syncedLyrics && near(h, 2.5));
  const words = timed || exact || hits.find((h) => h.plainLyrics || h.instrumental);
  // "Nothing found" is only worth remembering when everyone answered.
  if (!words && failed) throw new Error('lrclib');
  return words ? { ...words, syncedLyrics: timed?.syncedLyrics || null } : null;
}

// -> { title, artist, plain, lines, seconds, instrumental } | null. The timing belongs to a recording of that many seconds.
export async function lyricsFor(env, track) {
  const row = await env.DB.prepare('SELECT body FROM lyrics WHERE track_id = ? AND expires_at > ?').bind(track.id, Date.now()).first();
  if (row) return row.body ? JSON.parse(row.body) : null;
  if (!track.artists[0]) return null;
  const hit = await find(track);
  const lyrics = hit && {
    title: String(hit.trackName || '').slice(0, 200),
    artist: String(hit.artistName || '').slice(0, 200),
    plain: String(hit.plainLyrics || '').slice(0, 8000),
    lines: hit.syncedLyrics ? parseLrc(hit.syncedLyrics) : [],
    seconds: Number(hit.duration) || 0,
    instrumental: Boolean(hit.instrumental),
  };
  await env.DB.prepare(
    `INSERT INTO lyrics (track_id, body, expires_at) VALUES (?, ?, ?)
     ON CONFLICT (track_id) DO UPDATE SET body = excluded.body, expires_at = excluded.expires_at`
  ).bind(track.id, lyrics ? JSON.stringify(lyrics) : null, Date.now() + DAY).run();
  return lyrics;
}
