# Night Ride

An endless moonlit panorama rendered in the browser with WebGL2 and Web Audio.

Night Ride drifts slowly through 400 nocturnal coastlines, cities, forests, and harbors with animated skies, water reflections, weather, ambient soundscapes, and a looping piano score. Scenes stream on demand as you travel.

## Controls

| Key | Action |
| --- | --- |
| `F` / `F11` | Toggle fullscreen |
| `Esc` | Open or close menu |
| `Space` | Pause or resume travel |
| `←` / `→` / `N` | Previous or next scene |
| `+` / `-` / `0` | Adjust travel speed / reset to `1×` |
| `↑` / `↓` | Music volume |
| `M` / `A` | Mute music / sound effects |
| `I` / `F1` | Toggle controls guide |
| `1–400` + `Enter` | Jump to a specific scene |

## Running locally

```bash
node server.mjs
```

Then open `http://localhost:8080/nightride/`. Set `PORT` or `HOST` to override the listen address.
