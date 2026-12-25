# Night Ride

**[marginss.com/nightride](https://marginss.com/nightride/)**

A night ride shaped by the song you are listening to.

Connect your music and press play. Night Ride listens for what the song is about and how it feels, then builds a pixel-art world around it: the place, the light, the weather, and everything that drifts past. A lonely ballad and a summer anthem lead to very different nights.

> **How to connect:** [ListenBrainz](https://listenbrainz.org) is open to everyone and free. The direct Spotify login is currently restricted to the developer and a few invited testers, because Spotify limits apps like this one to five users.

- **Made for the song.** Title, artist, genre, mood and tempo set the vibe of the whole ride. There is no fixed list of scenes to run through. Every world is composed when the song starts.
- **Follows the story.** The lyrics from [LRCLIB](https://lrclib.net) are read by a language model on Workers AI, which finds the turns in the story and the line where each one begins. The world changes when the song does.
- **Moves with your music.** When the song stops, so does the ride. With the direct Spotify login you can also skip, pause and resume from the ride.
- **Works with many players.** Link your player to ListenBrainz, and whatever it reports there leads the ride.
- **Sing along.** Turn on Lyrics in the settings to see the words in time with the music.

Songs without lyrics are matched by their sound, genre and title. While an account is connected but nothing has been played yet, the ride wanders through random worlds.

## Controls

| Key | Action |
| --- | --- |
| `F` / `F11` | Toggle fullscreen |
| `Esc` | Open or close menu |
| `→` / `←` | Next or previous song (Spotify login only) |
| `Space` | Pause or resume the song. With ListenBrainz, only the ride |
| `+` / `-` / `0` | Adjust travel speed / reset to `1×` |

On a touch screen, swipe to change the song and tap for the menu.

## Connecting with ListenBrainz

1. Create a free account at [listenbrainz.org](https://listenbrainz.org/login/).
2. Install [Web Scrobbler](https://github.com/web-scrobbler/web-scrobbler#installation) in your browser or [Pano Scrobbler](https://play.google.com/store/apps/details?id=com.arn.scrobble) on Android and connect it to ListenBrainz. [Other players](https://listenbrainz.org/add-data/) work too. ListenBrainz's own Spotify connection is too slow: it looks at an account about once an hour or less.
3. Choose "Use ListenBrainz" on the start page, enter your username and play a song.

ListenBrainz only reports the name of the song, so a few things differ from the direct Spotify login:

- Skipping and pausing music happens in your player. `Space` only stops the ride.
- A new song can arrive late. Lyrics timing in the settings moves the words.
- Album covers are not shown.

## Running locally

```bash
node server.mjs
```

Then open `http://localhost:8080/nightride/`. The server only listens on this computer. Set `HOST=0.0.0.0` to reach it from other devices, and `PORT` to change the port.

This serves the start page and its worlds only. The ride itself needs a connected account, which needs the worker below.

## Local development with Spotify

The worker keeps the login, so the browser never sees a Spotify token.

1. Create an app in the [Spotify dashboard](https://developer.spotify.com/dashboard) and add `http://127.0.0.1:8787/nightride/api/spotify/callback` as a redirect URI. Spotify does not accept `localhost`. The app owner needs Premium, and every listener has to be added under User Management.
2. Copy `.dev.vars.example` to `.dev.vars` and fill in the client ID and a session key.
3. Create the local database and start the worker. You need Node 22.15 or newer and Wrangler (`npm install -g wrangler`).

```bash
npm run db:local
npm run dev
```

Open `http://127.0.0.1:8787/nightride/`. Without a client ID the start page runs, but the ride stays locked.

`npm test` runs the worker against a pretend Spotify and an in-memory database, so it needs no account and no network. Workers AI stays off locally, where songs are matched by title, genre and sound.

## How it works

1. The browser asks `/nightride/api/now` what is playing. The worker answers from Spotify or ListenBrainz and shares one short-lived result between open tabs.
2. For a new song, `src/enrich.js` collects genre, tempo and mood, and `src/vibe/` turns them into weighted tags. `src/director.js` adds the scenes found in the lyrics.
3. `public/world/compose.js` picks a landscape, palette, weather and pieces that match, and returns a small recipe. It avoids what the last few worlds have shown.
4. `public/world/builder.js` turns the recipe into geometry inside a web worker, and `renderer.js` draws it with WebGL2 at a low resolution.

| Path | Contents |
| --- | --- |
| `worker.js` | Entry point: static files, response headers, API routing |
| `src/` | Login, sessions, Spotify and ListenBrainz calls, song facts, lyrics, scene direction |
| `src/vibe/` | Songs, artists, genres and words mapped to tags and pieces |
| `public/` | Page, menu, song display, Spotify client |
| `public/world/` | Landscapes, palettes, composer, builder and renderer |
| `public/world/packs/` | The pieces, grouped by subject |
| `migrations/` | D1 schema |
| `dev/` | Scene viewer and checks |
| `test/` | Worker, song matching and asset tests |

## Adding a piece

Write a build function in one of the packs and list it in the exported array:

```js
{ id: 'hydrant', name: 'Fire Hydrant', size: [1, 1, 1], roles: ['scatter', 'near'],
  tags: { urban: 1, city: 0.6, suburban: 0.6, retro: 0.2 }, layouts: ['street'], build: hydrant }
```

`size` is width, height and depth in metres. `roles` says where a piece may stand, from `hero` and `mid` to `near`, `scatter`, `sky` and `mover`. `layouts` and `not` limit the landscapes. After changing either of them, run `node dev/placement.mjs` to refresh `src/vibe/placement.js`.

To look at a piece, start `node server.mjs` and open `/nightride/dev/view.html?seed=1&want=hydrant&layout=street`.

## Checks

| Command | Checks |
| --- | --- |
| `npm test` | Login, sessions, playback control, song matching, assets |
| `npm run check` | Builds random worlds and looks for errors and loose cable ends |
| `node dev/audit.mjs 3 lighthouse` | Looks for floating parts and wrong pivots in single pieces |
| `node dev/staging.mjs directions.json` | Measures how much of the ride shows the pieces a song asked for |
| `python3 dev/shot.py out.png "seed=1"` | Screenshots a scene. Needs Playwright, Pillow and `PORT=8931 node server.mjs` |

## Deployment

The site runs as a Cloudflare Worker with static assets, a D1 database and Workers AI. For your own copy, change the route, redirect URI and database ID in `wrangler.jsonc`, then:

```bash
wrangler secret put SPOTIFY_CLIENT_ID
wrangler secret put SPOTIFY_CLIENT_SECRET   # optional
wrangler secret put SESSION_KEY             # openssl rand -base64 48
npm run db:remote
npm run deploy
```

Changing `SESSION_KEY` signs everyone out.

## Security and privacy

- Login uses the authorization code flow with PKCE and a single-use state bound to the browser. The app asks for three permissions: reading the current song, controlling playback, and reading the player state, which tells it the next song in the queue so that its scenes are ready in time.
- Spotify tokens, the display name and the current song stay in the worker and are stored encrypted with AES-GCM. The browser gets a random session ID in an `HttpOnly`, `Secure` cookie, and the database only holds its hash.
- With ListenBrainz only the public username is stored, also encrypted. While the page is visible, the browser asks ListenBrainz directly every two seconds whether the song has changed. The server then checks the song itself.
- Sessions end after 30 days without use and after 90 days at the latest. Disconnecting deletes the session at once.
- Requests that change something must come from the site itself, and the API is rate limited.
- Song facts, lyrics and scene choices are cached per song without any link to a listener.
- LRCLIB, ReccoBeats, iTunes, Deezer and MusicBrainz receive song details such as title, artist or track ID, never who is listening.

Secrets belong in `.dev.vars` locally and in Wrangler secrets in production. Neither is part of this repository.
