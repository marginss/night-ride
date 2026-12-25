// Every artifact pack registers here.
import structures from './packs/structures.js';
import nature from './packs/nature.js';
import city from './packs/city.js';
import wonders from './packs/wonders.js';
import movers from './packs/movers.js';
import songs from './packs/songs.js';
import street from './packs/street.js';
import regions from './packs/regions.js';

export const ARTIFACTS = new Map();
for (const pack of [structures, nature, city, wonders, movers, songs, street, regions]) for (const a of pack) ARTIFACTS.set(a.id, a);

// Dreamlike pieces, and landmarks that mean one particular city.
export const SURREAL = new Set(wonders.map((a) => a.id));
export const ICONS = new Set(['tvtower', 'brandenburg', 'irontower', 'sphinx', 'pyramid', 'colosseum', 'moai', 'stonehenge', 'petra', 'angkor', 'oniondomes', 'clocktower', 'suspensionbridge']);
// Things that stand for a song. They rarely wander into the ordinary ride.
export const PROPS = new Set(songs.map((a) => a.id));
