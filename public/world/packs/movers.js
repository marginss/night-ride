// Everything that travels through a scene.
import land from './movers-land.js';
import water from './movers-water.js';
import animals from './movers-animals.js';
import wings from './movers-wings.js';
import air from './movers-air.js';

export default [...land, ...water, ...animals, ...wings, ...air];
