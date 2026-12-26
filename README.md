# Night Ride

**[marginss.com/nightride](https://marginss.com/nightride/)**

A night ride shaped by the song you are listening to.

Paste a YouTube playlist and press play. Night Ride finds out what each song is about and how it feels, then builds a pixel-art world around it: the place, the light, the weather, and everything that drifts past. A lonely ballad and a summer anthem lead to very different nights.

It runs in the browser on a computer. No account needed.

- **Made for the song.** Title, artist, genre, mood and tempo set the vibe of the whole ride. There is no fixed list of scenes to run through. Every world is composed when the song starts.
- **Follows the story.** The lyrics from [LRCLIB](https://lrclib.net) are read by a language model on Workers AI, which finds the turns in the story and the line where each one begins. The world changes when the song does.
- **Moves with your music.** When the song stops, so does the ride. Skip, pause and resume with the keyboard.
- **Plays what you like.** Playlists, albums and single videos from YouTube and YouTube Music play in a small YouTube player beside the ride.
- **Sing along.** The words appear in time with the music. The settings can turn them off.

Songs without lyrics are matched by their genre, tempo and title.

## Controls

| Key | Action |
| --- | --- |
| `F` / `F11` | Toggle fullscreen |
| `Esc` | Open or close menu |
| `→` / `←` | Next or previous song |
| `Space` | Pause or resume the song |
| `+` / `-` / `0` | Adjust travel speed / reset to `1×` |

## Playing a playlist

1. Copy the link of a playlist, an album or a video on YouTube or YouTube Music.
2. Choose "Paste a playlist", paste it and press Play.

"Change playlist" in the menu plays another link. The last link is remembered in the browser. At its end a list starts over.

| Works | Does not work |
| --- | --- |
| Public and unlisted playlists | Private lists such as "Watch later" and "Liked videos" |
| Albums and playlists from YouTube Music | Personal mixes and radios. Save them as a playlist first |
| Single videos | Videos that may not play on other sites. In a list they are skipped |
| Computers with a mouse and a window of at least 900 by 500 pixels | Phones and tablets |

Night Ride carries no audio. The music comes from YouTube's own player, which stays visible above the title of the song while it plays and may show advertisements. The menu pauses the song and puts the player away. It measures 200 by 200 pixels, the smallest size YouTube permits. YouTube shows its title and buttons on it for a few seconds when a song begins and while it is paused.

Songs are recognised by the title of the video and checked with Deezer, iTunes and LRCLIB. If nobody lists the song, the words of the title pick the scenes. Lyrics appear when the video is as long as the song, give or take three seconds, so music videos with an intro usually show none.

## Running locally

```bash
node server.mjs
```

Then open `http://localhost:8080/nightride/`. The server only listens on this computer. Set `HOST=0.0.0.0` to reach it from other devices, and `PORT` to change the port.

This serves the page alone. Songs play, but every one gets a random world, because looking them up needs the worker.

## Local development

Create the local database and start the worker. You need Node 22.15 or newer and Wrangler (`npm install -g wrangler`). There are no accounts, keys or secrets to set up.

```bash
npm run db:local
npm run dev
```

Open `http://localhost:8787/nightride/`. Many music videos refuse to play when the address is `127.0.0.1`.

`npm test` runs the worker with an in-memory database and without network. Workers AI is off in local development, where songs are matched by title, genre and tempo.

## How it works

1. `public/player.js` runs YouTube's player and knows which video plays, where it is and what comes next. `public/source.js` asks `/nightride/api/song` about the video, and about the next one while the current one plays.
2. For a new video, `src/songs.js` asks YouTube for its title, `src/titles.js` guesses artist and song, and `src/shops.js` checks that the song exists. `src/enrich.js` collects genre, tempo and year, and `src/vibe/` turns them into weighted tags. `src/director.js` adds the scenes found in the lyrics.
3. `public/world/compose.js` picks a landscape, palette, weather and pieces that match, and returns a small recipe. It avoids what the last few worlds have shown.
4. `public/world/builder.js` turns the recipe into geometry inside a web worker, and `renderer.js` draws it with WebGL2 at a low resolution.

| Path | Contents |
| --- | --- |
| `worker.js` | Entry point: static files, response headers, API routing |
| `src/` | Finding the song of a video, song facts, lyrics, scene direction |
| `src/vibe/` | Songs, artists, genres and words mapped to tags and pieces |
| `public/` | Page, menu, song display, YouTube player |
| `public/world/` | Landscapes, palettes, composer, builder and renderer |
| `public/world/packs/` | The pieces, grouped by subject |
| `migrations/` | D1 schema |
| `dev/` | Scene viewer, checks, and the font made from the pixel letters |
| `test/` | Worker, song matching, player and asset tests |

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
| `npm test` | Song API and its limits, titles, links, player, song matching, assets |
| `npm run check` | Builds random worlds and looks for errors and loose cable ends |
| `node dev/audit.mjs 3 lighthouse` | Looks for floating parts and wrong pivots in single pieces |
| `node dev/staging.mjs directions.json` | Measures how much of the ride shows the pieces a song asked for |
| `python3 dev/shot.py out.png "seed=1"` | Screenshots a scene. Needs Playwright, Pillow and `PORT=8931 node server.mjs` |

## Deployment

The site runs as a Cloudflare Worker with static assets, a D1 database and Workers AI. It needs no secrets. For your own copy, create a database with `wrangler d1 create night-ride`, change the route and the database ID in `wrangler.jsonc`, then:

```bash
npm run db:remote
npm run deploy
```

## Security and privacy

What visitors are told is in `public/privacy.html` and `public/tos.html`, served at `/nightride/privacy` and `/nightride/tos`. Keep them in line with the points below.

- There are no accounts, Night Ride sets no cookies, and nothing about listeners is stored or logged.
- YouTube is contacted only after somebody pasted a link. From then on the browser talks to YouTube directly, and YouTube may set its own cookies and measure playback. The player comes from its privacy-enhanced domain `youtube-nocookie.com`.
- The server receives the ID and length of the video that plays and the ID of the next one, never a title or the pasted link. It keeps which song a video is, and song facts, lyrics and scene choices, without any link to who asked.
- The last link and the settings stay in the browser.
- YouTube, LRCLIB, iTunes, Deezer and MusicBrainz receive the video ID or title and artist from the server, never who is listening.
- The API answers only the site itself and is rate limited, with a stricter limit for songs nobody has played before. Only songs that a shop or library lists reach the language model.
