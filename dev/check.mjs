// Builds many random worlds and reports anything that breaks.
import { build } from '../public/world/builder.js';
import { compose, fingerprint } from '../public/world/compose.js';
import { ARTIFACTS } from '../public/world/artifacts.js';
import { THEMES } from '../public/world/themes.js';

const n = Number(process.argv[2] || 120), from = Number(process.argv[3] || 1), problems = new Map(), layouts = {}, seen = new Set(), recent = [];
console.warn = (m) => problems.set(m, (problems.get(m) || 0) + 1);
let slow = 0, big = 0, total = 0;
for (let s = from; s < from + n; s++) {
  const recipe = compose(s * 7919, {}, new Set(recent.flat())); recent.push(fingerprint(recipe)); if (recent.length > 14) recent.shift();
  layouts[recipe.layout] = (layouts[recipe.layout] || 0) + 1; recipe.elements.forEach((e) => seen.add(e.id));
  const t = performance.now();
  try {
    const w = build(recipe), f = new Float32Array(w.vertices); total += w.vertexCount; big = Math.max(big, w.vertexCount);
    for (let i = 0; i < w.vertexCount; i += 7) if (!Number.isFinite(f[i * 8] + f[i * 8 + 1] + f[i * 8 + 2])) { console.warn(`bad vertex in ${recipe.elements.map((e) => e.id)}`); break; }
  } catch (e) { console.warn(`build ${recipe.layout}: ${e.message}`); }
  slow = Math.max(slow, performance.now() - t);
}
console.log({ artifacts: ARTIFACTS.size, themes: THEMES.length, used: seen.size, averageVertices: Math.round(total / n), biggest: big, slowestBuildMs: Math.round(slow), layouts });
for (const [m, c] of problems) console.log(`${c}x ${m}`);
process.exitCode = problems.size ? 1 : 0;
