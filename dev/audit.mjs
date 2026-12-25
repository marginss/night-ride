// Finds parts that hang in the air or swing around the wrong point: node dev/audit.mjs [seeds] [id,id]
import { Kit, rng } from '../public/world/kit.js';
import { ARTIFACTS } from '../public/world/artifacts.js';
import { LAYOUTS } from '../public/world/layouts.js';
import { PALETTES } from '../public/world/palettes.js';

const seeds = Number(process.argv[2] || 3), only = process.argv[3]?.split(',');
const found = new Map();
const note = (id, kind, text) => { const k = `${id} ${kind}`; const e = found.get(k) || { n: 0, text }; e.n++; found.set(k, e); };

for (const a of ARTIFACTS.values()) {
  if (only && !only.includes(a.id)) continue;
  const role = ['hero', 'mid', 'near', 'scatter', 'sky', 'mover'].find((r) => a.roles.includes(r)) || a.roles[0];
  const layout = (a.layouts || ['valley', 'street', 'coast', 'undersea']).find((l) => !(a.not || []).includes(l)) || 'valley';
  for (let s = 1; s <= seeds; s++) {
    const k = new Kit(s * 131, PALETTES[s % PALETTES.length]);
    try { a.build(k, { r: rng(s * 77), role, layout, surface: LAYOUTS[layout](rng(1)).surface, level: 0, height: () => 0, x: 130, y: 0, z: -60, tempo: 90, energy: 0.5, lane: { y: 0, z: -28 }, length: 260, pal: k.pal }); } catch (e) { note(a.id, 'error', e.message); continue; }
    const w = k.finish(), f = new Float32Array(w.vertices), ix = new Uint32Array(w.indices);
    // Swinging parts (spinning ones may orbit on purpose): the pivot (local origin) has to sit on or near the part.
    w.actors.forEach((act, i) => {
      if (!i || !act.count) return;
      const turn = act.anim.find((t) => t.swing); if (!turn) return;
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let q = act.start; q < act.start + act.count; q++) for (let c = 0; c < 3; c++) { const v = f[ix[q] * 8 + c]; lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); }
      const axis = turn.swing, size = Math.hypot(...hi.map((v, c) => v - lo[c]));
      // Distance along the axis does not matter.
      const off = Math.hypot(...lo.map((v, c) => (Math.abs(axis[c]) > 0.9 ? 0 : v > 0 ? v : hi[c] < 0 ? hi[c] : 0)));
      if (off > 0.35 + size * 0.3) note(a.id, 'pivot', `part ${size.toFixed(1)} m big turns ${turn.amp} around a point ${off.toFixed(1)} m away`);
    });
    if (['sky', 'mover'].includes(role)) continue;
    // Separate pieces of the still geometry that touch nothing below them.
    const still = w.actors[0], parent = new Int32Array(w.vertexCount).map((_, i) => i);
    const root = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    const at = new Map();
    for (let i = 0; i < w.vertexCount; i++) { const key = `${Math.round(f[i * 8] * 20)},${Math.round(f[i * 8 + 1] * 20)},${Math.round(f[i * 8 + 2] * 20)}`; if (at.has(key)) parent[root(i)] = root(at.get(key)); else at.set(key, i); }
    for (let q = still.start; q < still.start + still.count; q += 3) { parent[root(ix[q])] = root(ix[q + 1]); parent[root(ix[q + 1])] = root(ix[q + 2]); }
    const box = new Map();
    for (let q = still.start; q < still.start + still.count; q++) { const i = ix[q], r = root(i); let b = box.get(r); if (!b) box.set(r, (b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9])); for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], f[i * 8 + c]); b[c + 3] = Math.max(b[c + 3], f[i * 8 + c]); } }
    const parts = [...box.values()]; if (parts.length > 2500) continue;
    const held = parts.map((b) => b[1] < 0.6), pad = 0.3;
    for (let go = true; go;) { go = false; parts.forEach((b, i) => { if (held[i]) return; if (parts.some((d, j) => held[j] && b[0] - pad < d[3] && b[3] + pad > d[0] && b[1] - pad < d[4] && b[4] + pad > d[1] && b[2] - pad < d[5] && b[5] + pad > d[2])) { held[i] = true; go = true; } }); }
    const loose = parts.filter((b, i) => !held[i]).sort((x, y) => y[4] - y[1] - x[4] + x[1]);
    if (loose.length) { const b = loose[0]; note(a.id, 'loose', `${loose.length} of ${parts.length} parts, e.g. ${(b[3] - b[0]).toFixed(1)}x${(b[4] - b[1]).toFixed(1)} m at height ${b[1].toFixed(1)}`); }
  }
}
for (const [k, e] of [...found].sort((a, b) => b[1].n - a[1].n)) console.log(`${e.n}x ${k}: ${e.text}`);
console.log(`${found.size} findings`);
