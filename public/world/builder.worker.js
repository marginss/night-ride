import { build } from './builder.js';

self.onmessage = (e) => {
  try {
    const world = build(e.data.recipe);
    self.postMessage({ world }, [world.vertices, world.indices]);
  } catch (err) {
    self.postMessage({ error: String(err && err.stack || err) });
  }
};
