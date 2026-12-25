// What the books know about a song, written out for the art director, with how far to trust it.
import { lookUp, wordsIn } from './index.js';

export { lookUp, wordsIn };

const line = (entry, pieces) => [
  `layouts ${entry.layouts.slice(0, 3).join(', ')}`, `pieces ${entry.want.slice(0, pieces).join(' ')}`,
  entry.palettes?.length || entry.palette ? `palette ${entry.palette || entry.palettes.slice(0, 2).join(' or ')}` : '',
].filter(Boolean).join('; ');

export function notesFor(track, facts, hint, sung) {
  if (hint?.from === 'song') return `Curator knows this song: "${hint.name}"; ${line(hint, 5)}${hint.region ? `; region ${hint.region}` : ''}${hint.weather?.length ? `; weather ${hint.weather[0].type}` : ''}`;
  const { artist, kinds, words, region } = lookUp({ title: track?.title, artists: track?.artists, genres: facts?.genres });
  const out = [];
  if (artist) out.push(`Curator on the artist, not on this song: ${line(artist, 7)}`);
  // A shop's "pop" says nothing. A real genre, or a song without words, needs the help.
  for (const kind of kinds.filter((k) => k.weight > 0.6 || (!artist && !sung)).slice(0, artist ? 1 : 2)) out.push(`Curator on the genre ${kind.name}: ${line(kind.entry, 7)}`);
  if (!sung) for (const word of words.filter((w) => !w.general).slice(0, 1)) out.push(`The title may mean: ${line(word.entry, 4)}`);
  if (region) out.push(`Its culture: ${region}`);
  return out.join('\n');
}
