// Finds parts that hang in the air or swing around the wrong point: node dev/audit.mjs [seeds] [id,id]
import { Kit, rng } from '../public/world/kit.js';
import { ARTIFACTS } from '../public/world/artifacts.js';
import { LAYOUTS, LAYOUT_NAMES } from '../public/world/layouts.js';
import { build } from '../public/world/builder.js';
import { compose } from '../public/world/compose.js';
import { PALETTES } from '../public/world/palettes.js';

const seeds = Number(process.argv[2] || 3), only = process.argv[3]?.split(',');
const found = new Map();
const note = (id, kind, text) => { const k = `${id} ${kind}`; const e = found.get(k) || { n: 0, text }; e.n++; found.set(k, e); };

// Ends of standing cables that touch nothing. x beyond the edges of the ride does not count.
function looseEnds(w, pad = 0.4) {
  const f = new Float32Array(w.vertices), ix = new Uint32Array(w.indices), rope = new Uint8Array(w.vertexCount), still = w.actors[0];
  for (const c of Kit.cables) rope.fill(1, c.from, c.to);
  const ends = Kit.cables.filter((c) => !c.actor).flatMap((c) => c.ends).filter((e) => e[0] > -60 && e[0] < 320), hit = ends.map(() => false);
  for (let q = still.start; q < still.start + still.count; q += 3) {
    if (rope[ix[q]]) continue;
    const v = [ix[q] * 8, ix[q + 1] * 8, ix[q + 2] * 8], lo = [0, 1, 2].map((c) => Math.min(...v.map((i) => f[i + c])) - pad), hi = [0, 1, 2].map((c) => Math.max(...v.map((i) => f[i + c])) + pad);
    ends.forEach((e, i) => { if (!hit[i] && e.every((p, c) => p > lo[c] && p < hi[c])) hit[i] = true; });
  }
  return ends.filter((e, i) => !hit[i]);
}

for (const a of ARTIFACTS.values()) {
  if (only && !only.includes(a.id)) continue;
  const role = ['hero', 'mid', 'near', 'scatter', 'sky', 'mover'].find((r) => a.roles.includes(r)) || a.roles[0];
  const layout = (a.layouts || ['valley', 'street', 'coast', 'undersea']).find((l) => !(a.not || []).includes(l)) || 'valley';
  for (let s = 1; s <= seeds; s++) {
    Kit.cables = [];
    const k = new Kit(s * 131, PALETTES[s % PALETTES.length]);
    try { a.build(k, { r: rng(s * 77), role, layout, surface: LAYOUTS[layout](rng(1)).surface, level: 0, height: () => 0, x: 130, y: 0, z: -60, tempo: 90, energy: 0.5, lane: { y: 0, z: -28 }, length: 260, pal: k.pal }); } catch (e) { note(a.id, 'error', e.message); continue; }
    const w = k.finish(), f = new Float32Array(w.vertices), ix = new Uint32Array(w.indices);
    const ends = Kit.cables.length ? looseEnds(w) : [];
    if (ends.length) note(a.id, 'cable', `${ends.length} ends hang free, e.g. at ${ends[0].map((v) => v.toFixed(1))}`);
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
// Cables in whole scenes: both ends have to touch something that is not a cable.
if (!only || only[0] === 'cables') {
  for (const place of LAYOUT_NAMES) for (let s = 1; s <= seeds; s++) {
    Kit.cables = [];
    const recipe = compose(s * 733, { tags: { city: 0.8, urban: 0.8, cozy: 0.5, eastern: 0.3 }, layouts: [place], focus: true }), bad = looseEnds(build(recipe));
    if (bad.length) note(place, 'cables', `${bad.length} ends hang free, e.g. at ${bad[0].map((v) => v.toFixed(1))} (${recipe.elements.map((x) => x.id).join(' ')})`);
  }
}
for (const [k, e] of [...found].sort((a, b) => b[1].n - a[1].n)) console.log(`${e.n}x ${k}: ${e.text}`);
console.log(`${found.size} findings`);
