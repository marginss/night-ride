# Night Ride

An endless pixel-art journey through the night that follows your music.

Connect Spotify and play something. Each song gets a world of its own, picked from its title, artist, genre, mood and tempo, and put together on the spot from 29 landscapes, skies, weather and more than 350 hand-made pieces: lighthouses, night trains, neon streets, sunken cities, sky whales. When nothing is playing, the ride drifts through random worlds.

The scenes follow what a song is about: its words come from [LRCLIB](https://lrclib.net), a language model on Workers AI reads them once, splits the story into scenes and notes the line where each one begins, so the ride turns when the song does. Turn on Lyrics in the settings to see the words in time with the music.

## Controls

| Key | Action |
| --- | --- |
| `F` / `F11` | Toggle fullscreen |
| `Esc` | Open or close menu |
| `→` / `←` | Next or previous song on Spotify |
| `Space` | Pause or resume the song |
| `+` / `-` / `0` | Adjust travel speed / reset to `1×` |

On a touch screen, swipe to change the song and tap for the menu.

## Running locally

```bash
node server.mjs
```

Then open `http://localhost:8080/nightride/`. Set `PORT` or `HOST` to override the listen address.

This serves the start page and its worlds only. The ride itself needs the Spotify connection, which needs the worker below.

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
