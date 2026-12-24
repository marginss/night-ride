import { build } from './builder.js';

self.onmessage = (e) => {
  const { id, recipe } = e.data;
  try {
    const world = build(recipe);
    self.postMessage({ id, world }, [world.vertices, world.indices]);
  } catch (err) {
    self.postMessage({ id, error: String(err && err.stack || err) });
  }
};
