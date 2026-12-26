// Shops and libraries that can prove a song exists and know its length.
import { baseTitle, normalise, sameSong, USER_AGENT } from './enrich.js';

const TIMEOUT = 2500; // the song has to wait for this
const HEADERS = { 'User-Agent': USER_AGENT, Accept: 'application/json' };

const search = (url, query) => fetch(`${url}?${new URLSearchParams(query)}`, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT) }).then((res) => (res.ok ? res.json() : null)).catch(() => null);
const quoted = (text) => `"${String(text).replace(/["\\]/g, ' ')}"`;
const fromDeezer = (data) => (Array.isArray(data?.data) ? data.data.map((hit) => ({ title: hit.title, artist: hit.artist?.name, seconds: hit.duration, deezer: hit.id, art: hit.album?.cover_big })) : undefined);
const SHOPS = {
  strict: async (artist, title) => fromDeezer(await search('https://api.deezer.com/search', { q: `artist:${quoted(artist)} track:${quoted(title)}`, limit: '5' })),
  loose: async (artist, title) => fromDeezer(await search('https://api.deezer.com/search', { q: `${artist} ${title}`, limit: '10' })),
  itunes: async (artist, title) => (await search('https://itunes.apple.com/search', { term: `${artist} ${title}`, entity: 'song', limit: '10' }))?.results?.map((hit) => ({ title: hit.trackName, artist: hit.artistName, seconds: hit.trackTimeMillis / 1000, art: hit.artworkUrl100?.replace('100x100', '500x500') })),
  words: async (artist, title) => (await search('https://lrclib.net/api/search', { track_name: title, artist_name: artist }))?.map?.((hit) => ({ title: hit.trackName, artist: hit.artistName, seconds: hit.duration })),
};

// Looks for a song by several guesses of its names, the likeliest first.
// -> the hit with its guess and all lengths it is listed with, null if nobody lists it, undefined if there was no answer
export async function lookUp(guesses) {
  const ask = ({ artist, title }, shop) => SHOPS[shop](artist, title);
  const best = (guess, hits) => {
    const same = (hits || []).filter((hit) => sameSong({ title: guess.title, artists: [guess.artist] }, hit.title, hit.artist) && hit.seconds > 0);
    return same[0] && { ...same[0], guess, lengths: [...new Set(same.map((hit) => Math.round(hit.seconds)))] };
  };
  let silent = false;
  // The strict search comes first for every guess. Open libraries also list songs with title and artist mixed up.
  for (const guess of guesses) {
    const hits = await ask(guess, 'strict'), hit = best(guess, hits);
    if (hit) return hit;
    silent ||= !hits;
  }
  // Small artists are often missing in one place and listed in another.
  for (const guess of guesses) {
    const others = await Promise.all(['loose', 'itunes', 'words'].map((shop) => ask(guess, shop)));
    for (const hits of others) { const hit = best(guess, hits); if (hit) return hit; }
    silent ||= !others.every(Boolean);
  }
  return silent ? undefined : null;
}

// The id comes from the names alone, so nobody can file words under another song.
export async function songId(artist, title) {
  const names = new TextEncoder().encode(`${normalise(artist)}|${baseTitle(title)}|${normalise(title)}`);
  const hash = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', names))));
  return `song-${hash.slice(0, 24).replace(/[+/]/g, '-')}`;
}
