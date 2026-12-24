// The original painted panoramas, shown now and then between generated worlds.
import { VERT_SRC, SKY_FRAG, WATER_FRAG } from './shaders.js';

const TW = 8400;
const SW = 3840;
const SH = 2160;
const WIDTHS = [1920, 2560, SW];
const HEIGHTS = [1080, 1440, SH];

// 12 biome palettes: [topHex, midHex, lowHex, [aurora, warmth, mist, snow, rain, mountainHeight, clouds, pine, spare, frost, sparks]]
const PALETTES = [
  [[0x060d27, 0x224c75, 0x62aea9], [1, 0.1, 0.38, 0, 0, 1.02, 0.16, 0.9, 0, 0.8, 0]],
  [[0x050e26, 0x214572, 0x7d9eca], [0.28, 0.04, 0.5, 0.9, 0, 1.12, 0.36, 0.95, 0, 1, 0]],
  [[0x080e29, 0x194263, 0x5ca39c], [0.08, 0.14, 0.67, 0, 0, 0.81, 0.39, 1, 0, 0.13, 0]],
  [[0x110e2a, 0x494871, 0xdb9486], [0, 0.49, 0.94, 0, 0, 0.83, 0.68, 0.78, 0, 0.17, 0]],
  [[0x150a22, 0x702039, 0xf0613a], [0, 1, 0.6, 0, 0, 1.08, 0.62, 0, 0, 0, 1]],
  [[0x050e2a, 0x233d79, 0x8d86ac], [0, 0.08, 0.28, 0, 0, 0.53, 0.27, 0.11, 0, 0, 0]],
  [[0x191436, 0x614072, 0xffac69], [0, 0.79, 0.64, 0, 0, 0.78, 0.34, 0.71, 0, 0.15, 0]],
  [[0x060e21, 0x263361, 0x928aad], [0, 0.16, 0.82, 0, 0.93, 0.69, 0.97, 0.45, 0, 0, 0]],
  [[0x0d0722, 0x3e1f68, 0xec548e], [0, 0.12, 0.43, 0, 0.26, 0.45, 0.52, 0, 0, 0, 0]],
  [[0x070621, 0x372569, 0xa66692], [0.2, 0.1, 0.23, 0, 0, 0.9, 0.09, 0.16, 0, 0.19, 0]],
  [[0x160d2b, 0x6a3455, 0xf6824f], [0, 0.9, 0.37, 0, 0, 0.74, 0.15, 0, 0, 0, 0]],
  [[0x041125, 0x145479, 0x70c9b0], [0.17, 0.23, 0.7, 0, 0, 0.87, 0.61, 0.49, 0, 0, 0]],
];

const pad3 = (n) => String(n).padStart(3, '0');

// Bounded LRU scene loader to keep decoded bitmaps small in memory.
class SceneStreamer {
  constructor(maxEntries = 5) {
    this.maxEntries = maxEntries;
    this.cache = new Map();     // id -> { bitmap, edge }
    this.inflight = new Map();  // id -> Promise
  }

  get(id) {
    const hit = this.cache.get(id);
    if (!hit) return null;
    this.cache.delete(id);
    this.cache.set(id, hit);
    return hit;
  }

  load(id) {
    const hit = this.get(id);
    if (hit) return Promise.resolve(hit);
    if (this.inflight.has(id)) return this.inflight.get(id);

    const key = pad3(id);
    const p = Promise.all([
      fetch(`assets/scenes/${key}.webp`).then((r) => {
        if (!r.ok) throw new Error(`Scene ${key}.webp HTTP ${r.status}`);
        return r.blob();
      }).then((blob) => createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })),
      fetch(`assets/scenes/${key}.edge`).then((r) => {
        if (!r.ok) throw new Error(`Scene ${key}.edge HTTP ${r.status}`);
        return r.arrayBuffer();
      }).then((buf) => new Uint8Array(buf)),
    ]).then(([bitmap, edge]) => {
      const entry = { bitmap, edge };
      this.cache.set(id, entry);
      this.inflight.delete(id);
      this._evict();
      return entry;
    }).catch((err) => {
      this.inflight.delete(id);
      throw err;
    });

    this.inflight.set(id, p);
    return p;
  }

  prefetch(id) {
    if (!this.cache.has(id) && !this.inflight.has(id)) {
      this.load(id).catch(() => {});
    }
  }

  _evict() {
    while (this.cache.size > this.maxEntries) {
      const [oldestId, oldest] = this.cache.entries().next().value;
      this.cache.delete(oldestId);
      if (oldest && oldest.bitmap && oldest.bitmap.close) {
        oldest.bitmap.close();
      }
    }
  }
}

export async function fetchImageBitmap(url, maxTex) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url} (${res.status})`);
  const blob = await res.blob();
  const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  if (bmp.width > maxTex || bmp.height > maxTex) {
    const scale = Math.min(maxTex / bmp.width, maxTex / bmp.height);
    const resized = await createImageBitmap(bmp, {
      resizeWidth: Math.max(1, Math.round(bmp.width * scale)),
      resizeHeight: Math.max(1, Math.round(bmp.height * scale)),
      resizeQuality: 'high',
    });
    bmp.close();
    return resized;
  }
  return bmp;
}

export class Postcards {
  constructor(gl, manifest, maxTex) {
    this.gl = gl;
    this.manifest = manifest;
    this.maxTex = maxTex;
    this.count = manifest.count;
    this.streamer = new SceneStreamer(5);
    this.ready = false;
    this.current = -1;
    this.allocatedQuality = -1;
    this.textures = Array.from({ length: 11 }, () => gl.createTexture());
    this.fbos = [gl.createFramebuffer(), gl.createFramebuffer()];
    this.vao = gl.createVertexArray();
    this._pal = new Float32Array(20);
    this._devices = new Float32Array(64);
  }

  name(id) {
    return this.manifest.scenes[id][1];
  }

  biome(id) {
    return this.manifest.scenes[id][0];
  }

  // Shared backdrops are only fetched once a panorama is actually coming up.
  load() {
    this._loading ||= (async () => {
      const gl = this.gl;
      const [cloud, ridge, trees, flights] = await Promise.all(['cloud', 'ridge', 'trees', 'flights'].map((n) => fetchImageBitmap(`assets/core/${n}.webp`, this.maxTex)));
      this.programs = [
        this.createProgram(SKY_FRAG, [
          'clouds', 'ridges', 'trees', 'leftArt', 'rightArt', 'flights',
          'encounter', 'planet', 'controls', 'devices', 'parallax', 'effects',
          'texelSpan', 'viewTop', 'scroll', 'seed', 'time', 'centers',
          'top', 'middle', 'low', 'air', 'extra',
        ]),
        this.createProgram(WATER_FRAG, [
          'clouds', 'trees', 'skyTex', 'edgeL', 'edgeR', 'local', 'flakes',
          'effects', 'scroll', 'seed', 'time', 'centers',
          'top', 'middle', 'low', 'air', 'extra',
        ]),
      ];
      // One upload per frame keeps the ride smooth while these arrive.
      for (const [i, bmp] of [[0, cloud], [1, ridge], [2, trees], [10, flights]]) {
        this.setupTexture(i, bmp.width, bmp.height, bmp);
        bmp.close();
        await new Promise((r) => setTimeout(r, 30));
      }
      this.setupTexture(3, 1400, 225, null, 'rgba');
      this.setupTexture(5, 1400, 1, null, 'edge');
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.ready = true;
    })().catch((err) => { this._loading = null; throw err; });
    return this._loading;
  }

  async prepare(id) {
    await Promise.all([this.load(), this.streamer.load(id)]);
  }

  // Puts a prepared panorama on the canvas slot. Returns false while it is still loading.
  show(id) {
    if (this.current === id) return true;
    const data = this.ready && this.streamer.get(id);
    if (!data) return false;
    const gl = this.gl;
    this.bindTex(5);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1400, 1, gl.RG, gl.UNSIGNED_BYTE, data.edge);
    this.bindTex(3);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, data.bitmap);
    this.current = id;
    return true;
  }

  resolvedQuality(w, h) {
    if (w > 2560 || h > 1440) return 2;
    if (w > 1920 || h > 1080) return 1;
    return 0;
  }

  visitorType(id) {
    const group = Math.floor(id / 10);
    if (id % 5 === 1) return -1;
    if (group === 14 || group === 26) return 4;
    if (group === 17 || group === 22) return 0;
    if (group === 7 || group === 16 || group === 12 || group === 38) return 2;
    if (group === 21 || group === 25 || group === 13) return 5;
    if (group === 4 || group === 32 || group === 31) return 7;
    if (group === 5 || group === 28 || group === 0 || group === 6) return 1;
    return (id % 2) ? 6 : 3;
  }

  hasPlanet(id) {
    const g = Math.floor(id / 10);
    return (g === 4 || g === 3 || g === 26 || g === 31 || g === 32 || g === 36 || g === 9 || g === 6) && this.biome(id) === 9;
  }

  fillPalette(out, id) {
    const [tints, v] = PALETTES[this.biome(id)];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const tint = ((tints[i] >> (16 - j * 8)) & 255) / 255.0;
        out[4 * i + j] = tint * (1 + 0.11 * Math.sin(id * 39.54 + 2.6 * j));
      }
      out[4 * i + 3] = v[i];
    }
    for (let k = 0; k < 8; k++) out[12 + k] = v[3 + k];
    out[14] *= 1 + 0.14 * Math.sin(id * 43.23);
  }

  compileShader(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error(`Shader compile error: ${log}`);
    }
    return s;
  }

  createProgram(fragSrc, uniformNames) {
    const gl = this.gl;
    const p = gl.createProgram();
    const vs = this.compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fragSrc);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(`Program link error: ${gl.getProgramInfoLog(p)}`);
    }
    const locs = {};
    for (const name of uniformNames) locs[name] = gl.getUniformLocation(p, name);
    return { program: p, locs };
  }

  bindTex(i) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[i]);
  }

  setupTexture(i, w, h, src, kind = 'rgba') {
    const gl = this.gl;
    this.bindTex(i);
    const isMipTarget = (i === 7 || i === 8);
    const isBackdrop = (i < 3);
    const isPixelUI = (i === 11 || i === 12);

    if (kind === 'edge') {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, w, h, 0, gl.RG, gl.UNSIGNED_BYTE, src);
      return;
    }

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, (isMipTarget || isBackdrop) ? gl.LINEAR_MIPMAP_LINEAR : (isPixelUI ? gl.NEAREST : gl.LINEAR));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, isPixelUI ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, isBackdrop ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, i === 0 ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (isMipTarget) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 7);

    if (src === null) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }
    if (isBackdrop || isMipTarget) gl.generateMipmap(gl.TEXTURE_2D);
  }

  allocateRenderTargets(q) {
    const gl = this.gl;
    // Respect GPU max renderbuffer/texture size
    let w = WIDTHS[q], h = HEIGHTS[q];
    while (w > this.maxTex && q > 0) { q--; w = WIDTHS[q]; h = HEIGHTS[q]; }
    this.allocatedQuality = q;
    for (let i = 0; i < 2; i++) {
      this.setupTexture(7 + i, w, h, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbos[i]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.textures[7 + i], 0);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      if (status !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error(`Framebuffer incomplete (0x${status.toString(16)})`);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // Paints the current panorama into textures 7 (scenery) and 8 (final image).
  render(w, h, { progress, elapsed, scroll, seed, effects }) {
    const gl = this.gl;
    const id = this.current;
    const desiredQ = this.resolvedQuality(w, h);
    if (this.wantedQuality !== desiredQ) {
      this.wantedQuality = desiredQ;
      this.allocateRenderTargets(desiredQ);
    }
    const rw = WIDTHS[this.allocatedQuality];
    const rh = HEIGHTS[this.allocatedQuality];
    for (const i of [0, 1, 2, 3, 5, 7, 8, 10]) this.bindTex(i);
    gl.bindVertexArray(this.vao);
    this.fillPalette(this._pal, id);
    const palNames = ['top', 'middle', 'low', 'air', 'extra'];
    const cxA = 1920 + (0.5 - progress) * 5400;
    const cxB = cxA + 100000;

    // Pass 0: Sky + terrain + scene art + fixtures -> targets[0] (texture 7)
    // Pass 1: Water reflections + foreground reeds + weather -> targets[1] (texture 8)
    gl.viewport(0, 0, rw, rh);
    for (let pass = 0; pass < 2; pass++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbos[pass]);
      const { program, locs } = this.programs[pass];
      gl.useProgram(program);

      if (pass === 0) {
        gl.uniform1i(locs.clouds, 0);
        gl.uniform1i(locs.ridges, 1);
        gl.uniform1i(locs.trees, 2);
        gl.uniform1i(locs.leftArt, 3);
        gl.uniform1i(locs.rightArt, 3);
        gl.uniform1i(locs.flights, 10);
        gl.uniform2f(locs.encounter, this.visitorType(id), -1);
        gl.uniform1f(locs.planet, this.hasPlanet(id) ? 1 : 0);
        gl.uniform4f(
          locs.parallax,
          ((scroll * 0.19) % 8192 + 8192) % 8192,
          ((scroll * 0.325) % 8192 + 8192) % 8192,
          ((scroll * 0.46) % 8192 + 8192) % 8192,
          ((scroll * 0.64) % 6060 + 6060) % 6060
        );
        gl.uniform1f(locs.texelSpan, SW / rw);
        gl.uniform1f(locs.viewTop, Math.max(0, (SH - SW * h / w) * 0.5));

        let n = 0;
        for (const d of this.manifest.scenes[id][2]) {
          const x = d[0] + cxA - TW * 0.5;
          const r = d[2] * 1.4;
          if (n < 16 && x > -r && x < SW + r) {
            this._devices.set([x, d[1] + 180, d[2], d[3]], n * 4);
            n++;
          }
        }
        gl.uniform1i(locs.controls, n);
        if (n > 0) gl.uniform4fv(locs.devices, this._devices);
      } else {
        gl.uniform1i(locs.clouds, 0);
        gl.uniform1i(locs.trees, 2);
        gl.uniform1i(locs.skyTex, 7);
        gl.uniform1i(locs.edgeL, 5);
        gl.uniform1i(locs.edgeR, 5);
        gl.uniform4f(
          locs.local,
          (scroll * 1.65) % 8192,
          (elapsed * 209) % (52 * 128),
          (-elapsed * 1300) % (82 * 128),
          (scroll * 1.17 - elapsed * 12) % (132 * 128)
        );
        gl.uniform4f(
          locs.flakes,
          (1.12 * scroll + 17 * elapsed) % (134 * 128),
          (-elapsed * 39) % (134 * 128),
          (1.66 * scroll + 17 * elapsed) % (263 * 128),
          (-elapsed * 74) % (263 * 128)
        );
      }

      gl.uniform1f(locs.effects, effects);
      gl.uniform1f(locs.scroll, scroll);
      gl.uniform1f(locs.seed, seed);
      gl.uniform1f(locs.time, elapsed);
      gl.uniform2f(locs.centers, cxA, cxB);
      for (let k = 0; k < 5; k++) {
        gl.uniform4f(
          locs[palNames[k]],
          this._pal[4 * k + 0],
          this._pal[4 * k + 1],
          this._pal[4 * k + 2],
          this._pal[4 * k + 3]
        );
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.bindTex(7 + pass);
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
