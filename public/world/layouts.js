// Landforms. Each one shapes the ground, places the camera and offers slots for artifacts.
// x runs along the ride (0..LENGTH), the camera sits near z = 0 and looks towards -z.
import { fbm, noise2 } from './kit.js';

export const LENGTH = 260;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const ridged = (x, z, o = 5) => 1 - Math.abs(2 * fbm(x, z, o) - 1);

// Spread n slots over the strip with jitter.
function spread(r, n, z0, z1, pad = 26) {
  const out = [], step = (LENGTH - pad * 2) / n;
  for (let i = 0; i < n; i++) out.push({ x: pad + step * (i + 0.5 + r.range(-0.28, 0.28)), z: r.range(z0, z1) });
  return out;
}

// Landmarks: the first one is in view as soon as a world begins.
function heroes(r, n, z0, z1) {
  const at = n === 2 ? [48, 178] : [38, 122, 214];
  return at.map((x) => ({ x: x + r.range(-7, 7), z: r.range(z0, z1) }));
}

const base = {
  surface: 'none', level: 0, skyMode: 0, fov: 46, eye: [0, 7, 0], pitch: -0.01, sway: 1,
  far: -330, front: 10, ground: 'grass', fog: 1, ridges: 1, scatter: [-30, -130], lane: { y: 0.6, z: -28 },
};

export const LAYOUTS = {
  // Rocky islands across open water.
  coast: (r) => {
    const q = r() * 900, w = r.range(0.45, 0.62);
    return { ...base, plants: 2, surface: 'water', eye: [0, 7.5, 6], pitch: 0.035, ground: 'rock', scatter: [-52, -120],
      hero: heroes(r, 3, -92, -74), mid: spread(r, 7, -112, -60, 14), near: spread(r, 5, -17, -12, 8), sky: spread(r, 4, -190, -110),
      height: (x, z) => {
        const n = fbm(x * 0.018 + q, z * 0.018, 3), band = smooth(-46, -62, z) * smooth(-168, -120, z);
        const land = smooth(w - 0.17, w + 0.05, n + 0.08) * band;
        return -5 + land * 9.5 + land * 4.5 * (fbm(x * 0.09 + q, z * 0.09, 4) - 0.35);
      }, landBias: 1 };
  },
  // A lake held by a bowl of mountains.
  lake: (r) => {
    const q = r() * 900;
    return { ...base, plants: 1, surface: 'water', eye: [0, 6, 4], pitch: 0.06, ground: 'grass', scatter: [-62, -150],
      hero: heroes(r, 2, -100, -84), mid: spread(r, 6, -120, -72, 16), near: spread(r, 6, -15, -10, 8), sky: spread(r, 3, -190, -120),
      height: (x, z) => -4 + smooth(-50, -82, z + 14 * (fbm(x * 0.02 + q, 3, 2) - 0.5) * 2) * 8 + smooth(-118, -260, z) * 95 * Math.pow(ridged(x * 0.0085 + q, z * 0.011, 5), 2.1) + 1.2 * fbm(x * 0.1, z * 0.1 + q, 3) };
  },
  // Rolling meadow with hills behind.
  valley: (r) => {
    const q = r() * 900, hill = r.range(16, 46);
    return { ...base, plants: 1, eye: [0, 6.5, 4], pitch: 0.03, scatter: [-18, -150],
      hero: heroes(r, 3, -86, -58), mid: spread(r, 8, -112, -38, 14), near: spread(r, 6, -15, -9, 8), sky: spread(r, 4, -190, -100),
      height: (x, z) => 3.2 * (fbm(x * 0.02 + q, z * 0.02, 3) - 0.5) * smooth(-6, -40, z) + smooth(-100, -240, z) * hill * (0.35 + fbm(x * 0.012 + q, z * 0.012, 4)) };
  },
  // Down an avenue; buildings on both sides of a wet road.
  street: (r) => {
    return { ...base, eye: [0, 3.6, 2], pitch: 0.2, fov: 54, ground: 'road', surface: 'wet', level: 0.02, ridges: 0, scatter: [-9, -14], fog: 1.25,
      hero: heroes(r, 3, -62, -48), mid: Array.from({ length: 18 }, (_, i) => ({ x: -50 + i * 20.5 + r.range(-2, 2), z: r.range(-37, -31) })),
      near: spread(r, 9, -9.5, -8, 6), back: Array.from({ length: 34 }, (_, i) => ({ x: (i % 17) * 25 - 70 + r.range(-5, 5), z: -92 - Math.floor(i / 17) * 40 + r.range(-8, 8) })),
      sky: spread(r, 4, -120, -50), lane: { y: 0.1, z: -17 },
      height: (x, z) => (z < -23 ? 0.25 : 0) };
  },
  // Over the roofs of a city that goes on forever.
  rooftops: (r) => {
    const q = r() * 90;
    return { ...base, eye: [0, 40, 4], pitch: -0.1, ground: 'road', scatter: [-34, -60], fog: 1.1, ridges: 0,
      hero: heroes(r, 3, -92, -74), mid: Array.from({ length: 34 }, (_, i) => ({ x: (i % 17) * 22 - 48 + r.range(-5, 5), z: -44 - Math.floor(i / 17) * 34 + r.range(-8, 6) })),
      back: Array.from({ length: 44 }, (_, i) => ({ x: (i % 22) * 24 - 125 + r.range(-6, 6), z: -140 - Math.floor(i / 22) * 44 + r.range(-10, 10) })),
      near: [], sky: spread(r, 5, -130, -50), lane: { y: 46, z: -40 }, height: (x, z) => fbm(x * 0.01 + q, z * 0.01, 2) * 3 };
  },
  // Between two walls of rock with a river below.
  canyon: (r) => {
    const q = r() * 900, tall = r.range(46, 78), wet = r.chance(0.75), gate = r.range(60, 200);
    return { ...base, surface: wet ? 'water' : 'none', level: 0, eye: [0, 9, 2], pitch: 0.1, ground: 'strata', scatter: [-38, -78], ridges: 1.5, fog: 1.35, fine: [-72, -190],
      hero: heroes(r, 3, -86, -74), mid: spread(r, 6, -78, -44, 14), near: spread(r, 4, -16, -12, 10), sky: spread(r, 3, -120, -60),
      height: (x, z) => {
        // Buttresses step forward and a side valley opens to the sky.
        const edge = -92 - 62 * (fbm(x * 0.013 + q, 1, 3) - 0.42) * 1.6 - 46 * Math.exp(-(((x - gate) / 26) ** 2));
        const wall = smooth(edge, edge - 44, z + 5 * (fbm(x * 0.09 + q, z * 0.05, 2) - 0.5)), n = 6, k = wall * n;
        const step = (Math.floor(k) + smooth(0.35, 0.95, k % 1)) / n, top = 0.5 + 0.8 * fbm(x * 0.016 + q, z * 0.012, 3);
        return -4 + smooth(-26, -46, z) * 6 + step * tall * top * (1 - 0.75 * Math.exp(-(((x - gate) / 20) ** 2))) + 1.4 * fbm(x * 0.12, z * 0.12, 3);
      } };
  },
  // Endless dunes.
  dunes: (r) => {
    const q = r() * 900;
    return { ...base, eye: [0, 8, 4], pitch: 0.03, ground: 'sand', scatter: [-24, -140], ridges: 0.5,
      hero: heroes(r, 3, -96, -66), mid: spread(r, 6, -120, -46, 14), near: spread(r, 3, -16, -12, 12), sky: spread(r, 4, -190, -100),
      height: (x, z) => {
        const u = x * 0.017 + z * 0.028 + 1.6 * fbm(x * 0.012 + q, z * 0.012, 2), t = u - Math.floor(u);
        return -4 + 15 * smooth(-12, -90, z) * (t < 0.72 ? smooth(0, 0.72, t) : 1 - smooth(0.72, 1, t)) * (0.4 + fbm(x * 0.01 + q, z * 0.01, 2)) + smooth(-150, -300, z) * 26 * fbm(x * 0.008 + q, z * 0.01, 3);
      } };
  },
  // Snow peaks right in front of you.
  alpine: (r) => {
    const q = r() * 900;
    return { ...base, plants: 1, eye: [0, 16, 4], pitch: 0.08, ground: 'alpine', scatter: [-24, -92], ridges: 0.4,
      hero: heroes(r, 2, -82, -60), mid: spread(r, 6, -88, -40, 16), near: spread(r, 6, -15, -10, 8), sky: spread(r, 3, -160, -90),
      height: (x, z) => 4 * fbm(x * 0.03 + q, z * 0.03, 3) + smooth(-20, -60, z) * 5 + smooth(-100, -250, z) * 120 * Math.pow(ridged(x * 0.0075 + q, z * 0.0095, 6), 2.4) };
  },
  // Inside the woods, trunks sliding by.
  forest: (r) => {
    const q = r() * 900;
    return { ...base, plants: 2, eye: [0, 4.4, 2], pitch: 0.09, fov: 52, ground: 'moss', scatter: [-9, -96], fog: 1.9, ridges: 0.5, dense: 3,
      hero: heroes(r, 3, -52, -38), mid: spread(r, 7, -64, -24, 14), near: spread(r, 9, -11, -7, 6), sky: spread(r, 2, -110, -60),
      height: (x, z) => 3.4 * (fbm(x * 0.035 + q, z * 0.035, 3) - 0.4) * smooth(-3, -24, z) + smooth(-70, -190, z) * 30 * fbm(x * 0.012 + q, z * 0.02, 3) };
  },
  // Still black water between roots and reeds.
  swamp: (r) => {
    const q = r() * 900;
    return { ...base, plants: 2, surface: 'water', eye: [0, 3.6, 2], pitch: 0.09, fov: 50, ground: 'moss', scatter: [-14, -92], fog: 1.9, ridges: 0.35, dense: 2,
      hero: heroes(r, 3, -60, -44), mid: spread(r, 7, -72, -24, 14), near: spread(r, 7, -12, -8, 6), sky: spread(r, 2, -110, -60),
      height: (x, z) => -1.7 + 4.4 * smooth(0.46, 0.68, fbm(x * 0.035 + q, z * 0.04, 3)) * smooth(-8, -18, z) + smooth(-86, -150, z) * 7 };
  },
  // On the floor of the ocean.
  undersea: (r) => {
    const q = r() * 900;
    return { ...base, skyMode: 1, eye: [0, 13, 4], pitch: 0.03, ground: 'seabed', scatter: [-15, -110], fog: 2.3, ridges: 0,
      hero: heroes(r, 3, -68, -48), mid: spread(r, 8, -84, -28, 14), near: spread(r, 6, -14, -9, 8), sky: spread(r, 6, -90, -34), lane: { y: 14, z: -36 },
      height: (x, z) => 6 * (fbm(x * 0.03 + q, z * 0.03, 4) - 0.3) + smooth(-60, -160, z) * 42 * Math.pow(ridged(x * 0.012 + q, z * 0.016, 4), 1.6) };
  },
  // Islands floating over a sea of clouds.
  skyisles: (r) => {
    const isles = Array.from({ length: 11 }, (_, i) => ({ x: 10 + i * 24 + r.range(-8, 8), z: r.range(-120, -48), y: r.range(-10, 26), r: r.range(11, 25) }));
    const big = [1, 5, 9].map((i) => { isles[i].r = r.range(24, 31); isles[i].z = r.range(-88, -68); isles[i].y = r.range(0, 9); return isles[i]; });
    return { ...base, surface: 'cloud', level: -16, eye: [0, 15, 4], pitch: 0.02, ground: 'none', isles, scatter: [0, 0], ridges: 0.5, fog: 0.85,
      hero: big.map((s) => ({ x: s.x, z: s.z, y: s.y })), mid: isles.filter((s) => !big.includes(s)).map((s) => ({ x: s.x, z: s.z, y: s.y, small: s.r < 16 })),
      near: [], sky: spread(r, 6, -130, -50), lane: { y: 19, z: -44 }, height: () => -400 };
  },
  // The surface of a moon.
  crater: (r) => {
    const q = r() * 900, holes = Array.from({ length: 26 }, () => [r.range(-30, LENGTH + 30), r.range(-190, -16), r.range(5, 24)]);
    return { ...base, skyMode: 2, eye: [0, 8, 4], pitch: 0.06, ground: 'regolith', scatter: [-22, -120], fog: 0.16, ridges: 1,
      hero: heroes(r, 3, -88, -62), mid: spread(r, 6, -104, -38, 14), near: spread(r, 3, -16, -12, 12), sky: spread(r, 5, -190, -90),
      height: (x, z) => {
        let h = 5 * (fbm(x * 0.025 + q, z * 0.025, 4) - 0.4) + smooth(-130, -250, z) * 40 * fbm(x * 0.012 + q, z * 0.012, 4);
        for (const [a, b, c] of holes) { const d = Math.hypot(x - a, (z - b) * 1.1) / c; if (d < 1.5) h += d < 1 ? c * 0.2 * (d * d * 1.5 - 1.15) : c * 0.07 * (1 - (d - 1) / 0.5); }
        return h;
      } };
  },
  // A flooded salt flat, a perfect mirror.
  mirror: (r) => ({ ...base, surface: 'mirror', eye: [0, 5.5, 4], pitch: 0.07, ground: 'none', scatter: [0, 0], ridges: 1.1, fog: 0.7,
    hero: heroes(r, 3, -80, -52).map((s) => ({ ...s, y: 0 })), mid: spread(r, 6, -104, -32, 14).map((s) => ({ ...s, y: 0 })), near: spread(r, 3, -15, -11, 12).map((s) => ({ ...s, y: 0 })), sky: spread(r, 6, -180, -70), height: () => -6 }),
  // Black rock over a river of lava.
  lavafield: (r) => {
    const q = r() * 900;
    return { ...base, surface: 'lava', eye: [0, 10, 4], pitch: 0.05, ground: 'basalt', scatter: [-40, -120], ridges: 1.2, fog: 1.3,
      hero: heroes(r, 3, -96, -74), mid: spread(r, 6, -110, -52, 14), near: spread(r, 3, -17, -13, 12), sky: spread(r, 3, -190, -100),
      height: (x, z) => -3.5 + 9 * smooth(0.4, 0.62, fbm(x * 0.022 + q, z * 0.024, 4)) * smooth(-22, -46, z) + smooth(-125, -230, z) * 60 * Math.pow(ridged(x * 0.01 + q, z * 0.012, 5), 1.8) };
  },
  // Pack ice and black leads of water.
  floes: (r) => {
    const q = r() * 900;
    return { ...base, surface: 'water', eye: [0, 6.5, 4], pitch: 0.05, ground: 'ice', scatter: [-24, -130], ridges: 0.8,
      hero: heroes(r, 3, -94, -66), mid: spread(r, 7, -112, -40, 14), near: spread(r, 4, -16, -11, 10), sky: spread(r, 3, -190, -110),
      height: (x, z) => { const n = noise2(x * 0.05 + q, z * 0.06) + 0.35 * noise2(x * 0.17 + q, z * 0.19); return n > 0.52 ? 0.9 + 0.6 * noise2(x * 0.02 + q, z * 0.02) + smooth(-110, -220, z) * 34 * Math.pow(ridged(x * 0.014 + q, z * 0.02, 4), 2) : -2.5; } };
  },
  // Terraced paddies stepping up a hillside.
  terraces: (r) => {
    const q = r() * 900, rise = r.range(26, 36);
    return { ...base, plants: 2, surface: 'water', level: 0, eye: [0, 11, 4], pitch: 0.03, ground: 'paddy', scatter: [-30, -150], ridges: 1.2, fine: [-20, -170],
      hero: heroes(r, 3, -104, -78), mid: spread(r, 7, -124, -46, 14), near: spread(r, 6, -15, -10, 8), sky: spread(r, 3, -190, -110),
      height: (x, z) => {
        const u = z + 26 * (fbm(x * 0.017 + q, 5, 3) - 0.5) + 9 * (fbm(x * 0.05 + q, z * 0.03, 2) - 0.5);
        const k = (smooth(-22, -190, u) * rise) / 2.6, f = k - Math.floor(k);
        return -0.9 + (Math.floor(k) + smooth(0.84, 1, f)) * 2.6 + (f > 0.76 && f < 0.86 ? 0.45 : 0) + smooth(-190, -300, z) * 60 * fbm(x * 0.01 + q, z * 0.012, 4);
      } };
  },
};

export const LAYOUT_NAMES = Object.keys(LAYOUTS);
