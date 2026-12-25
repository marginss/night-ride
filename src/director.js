// Reads the words of a song and decides which scenes tell its story, and when each one begins.
import { deadline, factsFor, vibeFor } from './enrich.js';
import { lyricsFor } from './lyrics.js';
import { clean, describe, MODEL, numbered, SCHEMA, SYSTEM, VERSION } from './script.js';

const DAY = 86400_000;
const KEEP = 180 * DAY;
const PATIENCE = 12_000; // how long a listener may wait for the first scene of a new song
const WHOLE = 30_000; // and for the other scenes
const WORDS = 3000; // how long the words may keep the model waiting
const ANSWER = 14_000; // how long one answer may take
const STUCK = 4000; // a scene takes about a second. After three of them, do not wait longer than this for the next.
const TOTAL = 26_000; // and everything together. The worker may go on for 30 seconds after its reply.
const PER_DAY = 170; // stays inside the free daily allowance
const AHEAD_PER_DAY = 110; // the rest is for songs that are really playing

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };

// Follows JSON as it is being written and knows what is complete so far: the head and every finished scene.
export function reader() {
  const open = [];
  let text = '', at = 0, quoted = false, scenes = 0, cut = 0, done = null;
  return {
    get scenes() { return scenes; },
    get done() { return done; },
    // The answer up to the last finished scene.
    get soFar() { return done || (cut ? parse(`${text.slice(0, cut)}]}`) : null); },
    push(more) {
      text += more;
      if (!open.length && !done) { const from = text.indexOf('{'); if (from < 0) text = ''; else if (!at) text = text.slice(from); }
      for (; at < text.length && !done; at++) {
        const c = text[at];
        if (quoted) {
          if (c === '\\') { if (at + 1 >= text.length) return; at++; } else if (c === '"') quoted = false;
        } else if (c === '"') quoted = true;
        else if (c === '{' || c === '[') open.push(c);
        else if (c === '}' || c === ']') {
          open.pop();
          if (c === '}' && open.length === 2 && open[1] === '[') { scenes++; cut = at + 1; }
          if (!open.length) { done = parse(text.slice(0, at + 1)); if (!done) return; }
        }
      }
    },
  };
}

// The text of a streamed answer, piece by piece.
async function* pieces(stream) {
  const decoder = new TextDecoder();
  let rest = '';
  for await (const bytes of stream) {
    const lines = (rest + decoder.decode(bytes, { stream: true })).split('\n');
    rest = lines.pop();
    for (const line of lines) {
      const event = line.startsWith('data:') ? parse(line.slice(5)) : null;
      if (event?.error || event?.errors?.length) return;
      const text = event?.choices?.[0]?.delta?.content ?? event?.response;
      if (typeof text === 'string') yield text;
    }
  }
}

// Asks the model once. Whatever was complete when the answer broke off is still worth something.
// -> { raw, whole }
async function ask(env, input, time, onScene) {
  const end = Date.now() + time;
  let until = end;
  const result = await deadline(env.AI.run(MODEL, { ...input, stream: true }), time);
  const json = reader();
  if (typeof result?.getReader !== 'function') {
    const text = result?.choices?.[0]?.message?.content ?? result?.response;
    if (typeof text !== 'string') return { raw: text || null, whole: true };
    json.push(text);
    return { raw: json.soFar, whole: Boolean(json.done) };
  }
  const parts = pieces(result);
  try {
    for (let seen = 0; !json.done;) {
      const { value, done } = await deadline(parts.next(), Math.max(1, until - Date.now()));
      if (done) break;
      json.push(value);
      if (json.scenes > seen) { seen = json.scenes; if (seen >= 3) until = Math.min(end, Date.now() + STUCK); if (!json.done) onScene(json.soFar); }
    }
  } catch { /* too slow or cut off */ }
  parts.return().catch(() => {});
  return { raw: json.soFar, whole: Boolean(json.done) };
}

async function withinBudget(env) {
  const day = Math.floor(Date.now() / DAY);
  const row = await env.DB.prepare(
    `INSERT INTO app_state (key, value) VALUES ('songs_read', ?1 * 10000 + 1)
     ON CONFLICT (key) DO UPDATE SET value = CASE WHEN app_state.value / 10000 = ?1 THEN app_state.value + 1 ELSE ?1 * 10000 + 1 END
     RETURNING value`
  ).bind(day).first();
  return row.value % 10000 <= PER_DAY;
}

// Is there enough left today to read a song before it plays?
export async function roomAhead(env) {
  const row = await env.DB.prepare("SELECT value FROM app_state WHERE key = 'songs_read'").first();
  return !row || Math.floor(row.value / 10000) !== Math.floor(Date.now() / DAY) || row.value % 10000 < AHEAD_PER_DAY;
}

// Without a ttl the song still counts as being read, and the row runs out soon.
function save(env, id, direction, ttl) {
  const text = direction ? JSON.stringify(direction) : null;
  if (!ttl) return env.DB.prepare('UPDATE directions SET direction = ? WHERE track_id = ? AND started_at > 0').bind(text, id).run();
  return env.DB.prepare('UPDATE directions SET direction = ?, started_at = 0, expires_at = ? WHERE track_id = ?').bind(text, Date.now() + ttl, id).run();
}

async function read(env, ctx, track, facts) {
  const until = Date.now() + TOTAL;
  let late = false; // the words exist but did not arrive in time
  const words = lyricsFor(env, track);
  ctx.waitUntil(words.catch(() => {}));
  const [known, lyrics, allowed] = await Promise.all([
    facts || factsFor(env, ctx, track).catch(() => null),
    deadline(words, WORDS).catch(() => { late = true; return null; }),
    withinBudget(env),
  ]);
  if (!allowed) return save(env, track.id, null, 3600_000);

  const rows = numbered(lyrics), seconds = track.durationMs / 1000;
  const hint = vibeFor(track, known), song = { title: track.title, artists: track.artists, genres: known?.genres || [], hint };
  const input = {
    messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: describe(track, known, lyrics, hint) }],
    chat_template_kwargs: { enable_thinking: false },
    max_tokens: 1300,
    temperature: 0.5,
  };
  // The first scene goes out as soon as it is written.
  let shown = null, sent = null;
  const show = (raw) => {
    if (shown || !raw?.palette || !raw.tags) return;
    const direction = clean(raw, rows, seconds, song);
    if (!direction) return;
    shown = { raw, direction };
    sent = save(env, track.id, { ...direction, more: true }).catch(() => {});
  };
  // Someone may already be looking at the first scene, so it stays whatever comes after it.
  const finish = (raw) => {
    const direction = clean(raw, rows, seconds, song);
    if (direction && shown) direction.scenes[0] = shown.direction.scenes[0];
    return direction;
  };

  const nothing = { raw: null, whole: false };
  const guided = { ...input, response_format: { type: 'json_schema', json_schema: SCHEMA } };
  const { raw: answered, whole } = await ask(env, guided, ANSWER, show).catch(() => nothing);
  let direction = finish(answered);
  const left = Math.min(ANSWER, until - Date.now());
  if ((!direction || (!whole && direction.scenes.length < 3)) && left > 5000) {
    // The guided answer now and then runs into the length limit, the free one hardly ever does.
    let { raw } = await ask(env, input, left, show).catch(() => nothing);
    if (raw && shown) raw = { ...raw, ...shown.raw, avoid: raw.avoid, scenes: [...shown.raw.scenes, ...(Array.isArray(raw.scenes) ? raw.scenes.slice(shown.raw.scenes.length) : [])] };
    const second = finish(raw);
    if ((second?.scenes.length || 0) > (direction?.scenes.length || 0)) direction = second;
  }
  direction ||= shown?.direction || null;
  if (!direction) console.warn('director: could not read the song');
  await sent;
  return save(env, track.id, direction, !direction ? 600_000 : direction.scenes.length < 2 ? 3600_000 : late ? DAY : KEEP);
}

export const directionQuery = (env, id) => env.DB.prepare('SELECT direction, started_at FROM directions WHERE track_id = ? AND expires_at > ?').bind(id, Date.now());

// -> { known, direction, pending, more }. With "more" only the first scene is there yet.
export function directionOf(row) {
  const { more, ...direction } = (row?.direction && JSON.parse(row.direction)) || {};
  if (!direction.scenes) return { known: Boolean(row), direction: null, pending: Boolean(row && Date.now() - row.started_at < PATIENCE) };
  if (direction.v !== VERSION) return { known: false, direction };
  return { known: true, direction, more: Boolean(more && Date.now() - row.started_at < WHOLE) };
}

// Starts reading a song nobody has played before and lets it finish in the background.
export async function direct(env, ctx, track, facts) {
  const mine = await env.DB.prepare(
    `INSERT INTO directions (track_id, direction, started_at, expires_at) VALUES (?1, NULL, ?2, ?2 + 60000)
     ON CONFLICT (track_id) DO UPDATE SET direction = NULL, started_at = ?2, expires_at = ?2 + 60000
     WHERE directions.expires_at <= ?2 OR json_extract(directions.direction, '$.v') <> ?3 RETURNING track_id`
  ).bind(track.id, Date.now(), VERSION).first();
  if (mine) {
    ctx.waitUntil(read(env, ctx, track, facts).catch(() => {
      console.warn('director: could not read the song');
      return save(env, track.id, null, 600_000);
    }));
  }
  return { known: true, direction: null, pending: true };
}

// Lays the direction over the vibe that genre, title and sound suggest.
export function applyDirection(vibe, direction) {
  if (!direction) return vibe;
  const tags = Object.fromEntries(direction.tags.map((tag, i) => [tag, Math.round((1.15 - i * 0.12) * 100) / 100]));
  const scenes = direction.scenes.map((s) => ({
    at: s.at, name: s.name, layouts: [s.layout], want: s.want, sky: { body: s.sky }, ...(s.layout === 'undersea' || s.layout === 'crater' ? {} : { weather: s.weather }),
  }));
  const { tempo } = vibe || {};
  return { ...(tempo ? { tempo } : {}), region: direction.region || vibe?.region || 'anywhere', tags, palette: direction.palette, avoid: direction.avoid, energy: direction.energy ?? vibe?.energy, valence: direction.valence ?? vibe?.valence, focus: true, scenes, ...scenes[0] };
}
