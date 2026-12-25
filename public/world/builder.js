// Turns a recipe into geometry. Runs in a worker (see builder.worker.js) but has no worker dependencies.
import { Kit, rng, fbm, hypot3, mixColor, shade } from './kit.js';
import { LAYOUTS, LENGTH, PLACES } from './layouts.js';
import { dress } from './dressing.js';
import { ARTIFACTS } from './artifacts.js';

const hex = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

// Dry ground colours, tinted by the palette of the scene: [low, high, steep, material]
function groundLook(kind, pal) {
  const g = hex(pal.ground), mid = hex(pal.mid);
  const t = (c, a = 0.35) => mixColor(c, g, a);
  switch (kind) {
    case 'sand': return [t([150, 112, 78], 0.2), t([196, 150, 104], 0.2), t([120, 84, 64], 0.2), 'sand'];
    case 'strata': return [t([112, 66, 52]), t([172, 98, 66]), t([138, 76, 56]), 'rock'];
    case 'alpine': return [t([52, 66, 74]), [206, 220, 236], t([70, 78, 96]), 'snow'];
    case 'moss': return [t([26, 46, 36]), t([44, 78, 50]), t([44, 42, 44]), 'grass'];
    case 'seabed': return [t([70, 92, 108]), t([98, 120, 128]), t([44, 62, 84]), 'sand'];
    case 'regolith': return [t([92, 92, 104], 0.4), t([140, 138, 150], 0.4), t([74, 72, 88], 0.4), 'sand'];
    case 'basalt': return [[26, 22, 28], t([54, 44, 50], 0.2), [38, 30, 36], 'rock'];
    case 'ice': return [[150, 186, 212], [214, 232, 246], [96, 146, 188], 'snow'];
    case 'paddy': return [t([30, 62, 44], 0.3), t([52, 96, 58], 0.3), t([66, 52, 44], 0.3), 'grass'];
    case 'cobble': return [t([44, 42, 50], 0.25), t([66, 62, 70], 0.25), [40, 38, 46], 'stone'];
    case 'paved': return [t([44, 48, 60], 0.25), t([58, 62, 74], 0.25), t([46, 48, 58], 0.25), 'stone'];
    case 'lawn': return [t([30, 50, 40], 0.4), t([48, 74, 52], 0.4), t([44, 48, 46]), 'grass'];
    case 'verge': return [t([32, 42, 40], 0.4), t([44, 58, 46], 0.4), t([44, 46, 52]), 'grass'];
    case 'gravel': return [t([54, 52, 58], 0.3), t([82, 78, 82], 0.3), t([50, 48, 54], 0.3), 'sand'];
    case 'road': return [[24, 27, 38], [30, 33, 46], [40, 42, 54], 'road'];
    case 'rock': return [t([52, 56, 68]), t([78, 84, 96]), t([42, 45, 58]), 'rock'];
    default: return [t([34, 58, 46], 0.5), t([60, 92, 60], 0.5), t([56, 58, 66]), 'grass'];
  }
}

function terrain(k, land, height, pal, objects) {
  if (land.ground === 'none') return;
  const [lo, hi, steep, type] = groundLook(land.ground, pal);
  const x0 = -150, x1 = LENGTH + 150, rows = [];
  let z = land.front;
  while (z > land.far) { rows.push(z); const d = Math.abs(z); z -= land.fine && z < land.fine[0] && z > land.fine[1] ? 1.5 : d < 60 ? 2 : d < 140 ? 3 : 8; }
  // Contact shade: the ground darkens under whatever stands on it.
  const cell = 8, grid2 = new Map();
  for (const q of objects) {
    const rad = Math.max(1.6, q.r * 1.15 + 1.2);
    for (let i = Math.floor((q.x - rad) / cell); i <= Math.floor((q.x + rad) / cell); i++) for (let j = Math.floor((q.z - rad) / cell); j <= Math.floor((q.z + rad) / cell); j++) {
      const key = i * 4096 + j; if (!grid2.has(key)) grid2.set(key, []); grid2.get(key).push([q.x, q.z, rad]);
    }
  }
  const contact = (x, z) => {
    let s = 1; const list = grid2.get(Math.floor(x / cell) * 4096 + Math.floor(z / cell));
    if (list) for (const q of list) { const d = Math.hypot(x - q[0], z - q[1]) / q[2]; if (d < 1) s *= 0.5 + 0.5 * d; }
    return Math.max(0.3, s);
  };
  const cols = 190, grid = [];
  for (const rz of rows) {
    const row = [];
    for (let i = 0; i <= cols; i++) {
      const x = x0 + ((x1 - x0) * i) / cols + (type === 'road' ? 0 : 0.9 * Math.sin(rz * 3.1 + i * 7.7));
      row.push([x, height(x, rz), rz]);
    }
    grid.push(row);
  }
  const nrm = grid.map((row, j) => row.map((v, i) => {
    const l = row[Math.max(0, i - 1)], q = row[Math.min(cols, i + 1)], n = grid[Math.min(grid.length - 1, j + 1)][i], m = grid[Math.max(0, j - 1)][i];
    const dx = (q[1] - l[1]) / (q[0] - l[0] || 1), dz = (n[1] - m[1]) / (n[2] - m[2] || 1), len = hypot3(dx, 1, dz); return [-dx / len, 1 / len, -dz / len];
  }));
  const deep = land.surface === 'none' || land.surface === 'wet' ? -Infinity : land.level - 3;
  for (let j = 0; j + 1 < grid.length; j++) for (let i = 0; i < cols; i++) {
    const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i];
    if (a[1] < deep && b[1] < deep && c[1] < deep && d[1] < deep) continue;
    const na = nrm[j][i], nb = nrm[j][i + 1], nc = nrm[j + 1][i + 1], nd = nrm[j + 1][i];
    // Both triangles start at the same corner, so they share its noise.
    const n = fbm(a[0] * 0.05, a[2] * 0.05, 3), band = land.ground === 'strata' ? 2.4 * fbm(a[0] * 0.03, a[2] * 0.03, 2) : 0;
    for (let half = 0; half < 2; half++) {
      const p = a, q = half ? c : b, s = half ? d : c, nq = half ? nc : nb, ns = half ? nd : nc;
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = s[0] - p[0], vy = s[1] - p[1], vz = s[2] - p[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, up = ny / (hypot3(nx, ny, nz) || 1);
      const h = (p[1] + q[1] + s[1]) / 3;
      let c0 = mixColor(lo, hi, Math.min(1, Math.max(0, land.ground === 'alpine' ? (h - 30) / 34 + n - 0.5 : n * 1.5 - 0.25)));
      if (up < 0.86) c0 = mixColor(c0, steep, Math.min(1, (0.86 - up) * 4));
      if (land.ground === 'strata') c0 = shade(c0, (0.74 + 0.4 * ((((Math.floor((h + band) / 2.7) % 4) + 4) % 4) / 3)) * (0.34 + 0.66 * Math.min(1, Math.max(0, h / 44))));
      const flooded = land.ground === 'paddy' && up > 0.985 && h > 0.3 && p[2] < -24 && p[2] > -185;
      c0 = shade(c0, contact((p[0] + q[0] + s[0]) / 3, (p[2] + q[2] + s[2]) / 3));
      const m = k.mat(flooded ? 'pond' : up < 0.7 && type !== 'snow' ? 'rock' : type, shade(c0, 0.97 + 0.06 * k.r()), pal.accent, 0.5);
      const i0 = k.vert(p[0], p[1], p[2], na[0], na[1], na[2], p[0], p[2], m), i1 = k.vert(q[0], q[1], q[2], nq[0], nq[1], nq[2], q[0], q[2], m);
      k.face(i0, i1, k.vert(s[0], s[1], s[2], ns[0], ns[1], ns[2], s[0], s[2], m));
    }
  }
}

function isle(k, s, pal) {
  const g = mixColor([52, 84, 58], pal.ground, 0.45), rock = mixColor([74, 62, 72], pal.ground, 0.35);
  const top = k.mat('grass', g, pal.accent), side = k.mat('rock', rock, shade(rock, 0.6));
  const n = 18, q = k.r() * 100, rim = [];
  const edge = (a) => s.r * (0.86 + 0.28 * fbm(Math.cos(a) * 1.6 + q, Math.sin(a) * 1.6, 3));
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318; rim.push([s.x + Math.cos(a) * edge(a), s.y, s.z + Math.sin(a) * edge(a)]); }
  const rows = [rim];
  for (let j = 1; j <= 5; j++) {
    const t = j / 5, keep = Math.pow(1 - t, 0.75);
    rows.push(rim.map((p, i) => [s.x + (p[0] - s.x) * keep * (0.85 + 0.3 * k.r()), s.y - s.r * 1.35 * t * (0.86 + 0.28 * ((i * 37) % 10) / 10), s.z + (p[2] - s.z) * keep]));
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    k.poly([[s.x, s.y + 0.4, s.z], rim[j], rim[i]], top);
    for (let row = 0; row < 5; row++) k.poly([rows[row][i], rows[row][j], rows[row + 1][j], rows[row + 1][i]], side);
  }
}

// Base of a sculpture on its little square, lit from below.
function plinth(k, p, y) {
  const [w, , d] = p.art.size, R = Math.max(2, Math.min(w, d * 1.6) * 0.32 * p.scale) + 0.6, W = Math.max(R, w * 0.42 * p.scale + 0.5), st = k.mat('stone', mixColor(0x8a8a94, k.pal.ground, 0.25)), pale = k.mat('stone', mixColor(0xa8a8b0, k.pal.ground, 0.25)), m = k.mat('metal', 0x2a2f3e), c = k.pal.window;
  k.at(p.x, y, p.z, 0, 1, () => {
    if (p.base < 1) { k.box(0, -1, 0, W * 2 + 3, 1 + p.base, 9, k.mat('stone', mixColor(0x7a4438, k.pal.ground, 0.25))); } else { k.box(0, -1, 0, W * 2 + 3, 1.3, R * 2 + 3, st); k.box(0, 0.3, 0, W * 2 + 1.4, 0.35, R * 2 + 1.4, pale); k.box(0, 0.65, 0, W * 2, p.base - 0.65, R * 2, st); }
    for (const s of [-1, 1]) { const x = s * (W + 3.4), z = R + 1.6; k.cyl(x, -1, z, 0.12, 0.08, 5.2, 6, m); k.sphere(x, 4.4, z, 0.32, k.mat('glow', c, c, 0.6), { n: 7, rows: 4 }); k.glow(x, 4.4, z, c, 1.6); k.light(x * 0.8, 3.6, z + 1.5, c, 1.7, 15); }
  });
}

// Places where the houses stand in line.
const ROWS = new Set(['street', 'rooftops', 'alley', 'oldtown', 'suburbia', 'waterfront']);

export function build(recipe) {
  const pal = recipe.palette, r = rng(recipe.seed ^ 0x51ab3f);
  const land = LAYOUTS[recipe.layout](r.fork());
  const k = new Kit(recipe.seed ^ 0x9e37, pal), sizeOf = (art) => (recipe.layout === 'oldtown' && art.slim ? [12, art.size[1], art.size[2]] : art.size);
  k.snowy = recipe.snow > 0.4;
  // Low towns stand on a hill, or the camera over the roofs would pass far above them.
  if (recipe.lift) { const h = land.height; land.height = (x, z) => h(x, z) + recipe.lift; land.mid = land.mid.filter((s) => s.z > -60); land.back = Array.from({ length: 120 }, (_, i) => ({ x: (i % 20) * 21 - 70 + (Math.floor(i / 20) % 2) * 9, z: -62 - Math.floor(i / 20) * 17 })); }
  // Room for the long lens: the camera steps back, foreground things move with it.
  const back = Math.round((land.eye[2] + 66) * (1 / 0.66 - 1)); land.front += back; if (land.near) land.near = land.near.map((q) => ({ ...q, z: q.z + back * 0.8 }));
  const pads = [], placed = [], views = [];

  const free = (x, z, rad) => placed.every((p) => Math.hypot((p.x - x) * 0.95, (p.z - z) * 1.25) > (p.r + rad) * 0.82);
  // Nothing tall may stand between the ride and a landmark.
  const blocks = (x, z, tall, rad) => tall > 3 && placed.some((p) => p.role === 'hero' && z > p.z && Math.abs(p.x - x) < p.r * 0.8 + rad);
  const slots = {};
  for (const role of ['hero', 'mid', 'near', 'sky', 'back']) slots[role] = (land[role] || []).map((s) => ({ ...s }));

  for (const e of recipe.elements) {
    const art = ARTIFACTS.get(e.id);
    if (!art) continue;
    const [w, h, d] = sizeOf(art);
    const scale = (e.scale || 1);
    if (e.role === 'mover') {
      placed.push({ e, art, x: LENGTH / 2, z: land.lane.z - (e.lane || 0) * 9, y: land.lane.y, r: 0, scale, ry: 0, free: true });
      continue;
    }
    if (e.role === 'scatter') {
      const [za, zb] = land.scatter;
      if (za === zb) continue;
      const want = Math.min(e.count || 40, 260);
      for (let i = 0, tries = 0; i < want && tries < want * 5; tries++) {
        const t = r(), z = za + (zb - za) * Math.pow(t, 0.8), x = r.range(-70, LENGTH + 70);
        const clump = fbm(x * 0.03 + recipe.seed % 97, z * 0.03, 2);
        if (clump < r.range(0.28, 0.62) || blocks(x, z, h * scale, 0)) continue;
        placed.push({ e, art, x, z, r: Math.max(w, d) * 0.2 * scale, scale: scale * r.range(0.7, 1.25), ry: r() * 6.28, scatter: true });
        i++;
      }
      continue;
    }
    const list = slots[e.role] || slots.mid;
    for (let i = 0; i < (e.count || 1); i++) {
      if (!list.length) break;
      const s = list.splice(e.role === 'hero' ? Math.min(i, list.length - 1) : r.int(0, list.length - 1), 1)[0];
      const small = s.small ? Math.min(1, 16 / Math.max(w, d)) : 1;
      const rad = Math.max(w, d) * 0.5 * scale * small;
      let z = s.z;
      if (e.role === 'hero') {
        // Tall landmarks stand further back so the whole silhouette fits the frame.
        const rise = h * scale * small + (s.y || recipe.lift || 0) - land.eye[1] + 4, fit = rise / Math.tan(land.pitch + (land.fov * Math.PI) / 360 + 0.1);
        z = Math.min(z - Math.max(0, d * scale * 0.5 - 10), -Math.min(fit, recipe.layout === 'street' ? 92 : 138));
        if (e.opts?.plinth) z = Math.max(z, ROWS.has(recipe.layout) ? -38 : -50);
        views.push({ x: s.x, tilt: Math.min(0.16, Math.max(0, Math.atan2(rise + 4, -z) - land.pitch - (land.fov * Math.PI) / 360 + 0.03)) });
      }
      if (e.role === 'mid' && !free(s.x, z, rad)) z -= rad * 0.6;
      let x = s.x;
      if (e.role === 'mid' && !ROWS.has(recipe.layout) && s.y === undefined && blocks(x, z, h * scale, rad)) {
        const q = placed.find((p) => p.role === 'hero' && Math.abs(p.x - x) < p.r * 0.8 + rad);
        x = q.x + (x < q.x ? -1 : 1) * (q.r * 0.85 + rad);
        if (!free(x, z, rad)) continue;
      }
      const y = e.role === 'sky' ? (land.eye[1] + r.range(24, 58)) : s.y;
      const p = { e, art, x, z, y, r: e.role === 'near' || e.role === 'sky' ? 0 : rad, scale: scale * small * (e.role === 'mid' ? r.range(0.85, 1.1) : 1), base: e.opts?.plinth || 0, ry: r.range(-0.22, 0.22) * (ROWS.has(recipe.layout) ? 0 : 1), role: e.role, h };
      placed.push(p);
      // On a street the houses in front make room, so a landmark stays in view.
      if (e.role === 'hero' && ROWS.has(recipe.layout) && recipe.layout !== 'rooftops') slots.mid = slots.mid.filter((q) => Math.abs(q.x - x) > w * scale * 0.5 + 9);
      if (y === undefined && e.role !== 'near') pads.push({ x, z, r: rad, sink: art.floats && ['water', 'lava'].includes(land.surface) });
    }
  }

  const raw = land.height, wet = ['water', 'lava'].includes(land.surface);
  for (const p of pads) p.h = PLACES[recipe.layout] ? raw(p.x, p.z) : p.sink ? Math.min(raw(p.x, p.z), land.level - 2.5) : Math.max(raw(p.x, p.z), wet ? land.level + 2.2 + 1.5 * r() : -1e9);
  const height = (x, z) => {
    let h = raw(x, z);
    let n = 0;
    for (const p of pads) {
      const dx = x - p.x, dz = z - p.z, inner = p.r * 0.9 + 1.5, outer = inner + 9;
      // The wobble shortens a distance by 17.5 % at most, so most pads are out of reach without asking for it.
      if ((dx * dx + dz * dz) * 0.68 > outer * outer) continue;
      n ||= 1 + 0.35 * (fbm(x * 0.06, z * 0.06, 2) - 0.5);
      const d = Math.hypot(dx, dz) * n;
      if (d < outer) { const t = d < inner ? 1 : 1 - (d - inner) / 9; const s = t * t * (3 - 2 * t); h = h + (p.h - h) * s; }
    }
    return h;
  };

  terrain(k, land, height, pal, placed.filter((p) => p.y === undefined && !p.free && p.e.role !== 'near'));
  r.fork();
  if (land.isles) for (const s of land.isles) isle(k, s, pal);

  const town = PLACES[recipe.layout], region = recipe.region;
  const ctx = { tags: recipe.tags || {}, snow: recipe.snow || 0, narrow: recipe.layout === 'oldtown', height, level: land.level, surface: land.surface, place: recipe.layout, layout: town?.like || recipe.layout, length: LENGTH, lane: land.lane, tempo: recipe.light.tempo, energy: recipe.light.energy, pal };
  // Lowest and highest visible point at a given depth, for things that grow in from the edge of the picture.
  const frameAt = (z) => { const D = land.eye[2] + back - z, c = land.eye[1] + D * Math.tan(land.pitch) * 0.66, half = D * Math.tan((land.fov * Math.PI) / 360) * 0.66; return { bottom: c - half, top: c + half }; };
  for (const p of placed) {
    if (k.n > k.limit) break;
    const onWater = p.art.floats && wet;
    let y = p.y;
    if (p.role === 'near') y = p.art.hang ? land.eye[1] + 1 : Math.max(p.y ?? height(p.x, p.z), wet ? land.level - 0.4 : -1e9);
    else if (y === undefined) y = height(p.x, p.z);
    if (p.scatter) {
      if (wet && y < land.level + 0.35 && !onWater) continue;
      if (placed.some((q) => !q.scatter && q.r && Math.hypot(q.x - p.x, q.z - p.z) < q.r * 0.85)) continue;
    }
    else if (!p.free && p.y === undefined) {
      // On a slope, stand on the lowest corner instead of hovering over it.
      const reach = Math.min(6, (p.scatter ? Math.max(p.art.size[0], p.art.size[2]) * 0.22 : p.art.size[0] * 0.3) * p.scale);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) y = Math.min(y, Math.max(height(p.x + a * reach, p.z + b * reach), y - reach * 0.7));
    }
    if (onWater) y = land.level;
    if (p.base) plinth(k, p, y);
    k.at(p.x, y + (p.base || 0), p.z, p.ry, p.scale, () => {
      const kr = k.r; k.r = r.fork(); k.region = p.art.tags.eastern > 0.9 ? 'eastasia' : region;
      try { p.art.build(k, { ...ctx, ...(town && ['hero', 'mid', 'back'].includes(p.e.role) ? { layout: town.as } : {}), ...p.e.opts, role: p.e.role, r: k.r, x: p.x, z: p.z, y, frame: frameAt(p.z) }); } catch (err) { console.warn(`artifact ${p.art.id}: ${err.message}`); }
      k.r = kr;
    });
  }

  k.region = region;
  dress(k, { region, place: recipe.layout, r: r.fork(), pal, height, land, placed, length: LENGTH, energy: recipe.light.energy, tags: recipe.tags || {}, rain: (recipe.weather || []).some((w) => /rain|drizzle/.test(w.type)), snow: recipe.snow || 0 });
  const mesh = k.finish();
  const { eye, pitch, fov, sway, surface, level, skyMode, fog } = land;
  // How high the ground gets under the camera path, so the ride never clips it.
  let clear = -Infinity;
  for (let x = 0; x <= LENGTH; x += 6) for (let z = back - 8; z <= back + 8; z += 4) clear = Math.max(clear, height(x, z));
  return { ...mesh, view: { eye: [eye[0], Math.max(eye[1], clear + 2.6), eye[2]], pitch, fov, sway, surface, level, skyMode, fog, length: LENGTH, tilts: views, back, ridges: land.ridges, plants: town || recipe.region ? 0 : land.plants || 0, lanes: land.lanes ?? (recipe.layout === 'highway' ? 0 : 1) } };
}
