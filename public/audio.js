// Web Audio playback with equal-power loop crossfades and AudioWorklet ambience.

const WORKLET_CODE = `
class NightAmbienceProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.seed = 938722 | 0;
    this.low = [0, 0];
    this.mid = [0, 0];
    this.shore = [0, 0];
    this.wind = 0.55;
    this.wet = 0;
    this.woods = 0;
    this.t = 0;
    this.nextBell = 6;
    this.age = 20;
    this.pan = 0;
    this.hz = 330;
    this.weather = 0;
    this.port.onmessage = (e) => {
      if (typeof e.data?.weather === 'number') this.weather = e.data.weather;
    };
  }
  rand() {
    let s = this.seed | 0;
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    this.seed = s | 0;
    return s * (1 / 2147483648);
  }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || out.length < 2) return true;
    const L = out[0], R = out[1];
    const sr = sampleRate || 48000;
    const dt = 1 / sr;
    const kind = this.weather;
    const windTarget = (kind === 1 || kind === 4 || kind === 7) ? 0.96 : 0.54;
    const wetTarget = (kind === 7 || kind === 8) ? 1.0 : 0.0;
    const woodsTarget = (kind === 2 || kind === 11) ? 1.0 : 0.0;
    this.wind += 0.004 * (windTarget - this.wind);
    this.wet += 0.004 * (wetTarget - this.wet);
    this.woods += 0.004 * (woodsTarget - this.woods);

    for (let j = 0; j < L.length; j++) {
      const t = this.t;
      const swell = 0.65 + 0.25 * Math.sin(t * 0.71) + 0.10 * Math.sin(t * 1.516);
      if (t > this.nextBell) {
        this.nextBell = t + 9 + 7 * (this.rand() + 1);
        this.age = 0;
        this.pan = this.rand() * 0.67;
        this.hz = 330 + 55 * Math.floor((1 + this.rand()) * 4);
      }
      const bell = this.age < 4
        ? 0.0017 * (1 - Math.exp(-this.age * 9)) * Math.exp(-this.age * 1.37) *
          (Math.sin(this.hz * 6.283185 * this.age) + 0.31 * Math.sin(this.hz * 12.586 * this.age))
        : 0;
      for (let k = 0; k < 2; k++) {
        const white = this.rand();
        this.low[k] += 0.009 * (white - this.low[k]);
        this.mid[k] += 0.075 * (white - this.mid[k]);
        this.shore[k] += 0.002 * (white - this.shore[k]);
        let fx = 0.027 * this.wind * this.low[k]
          + 0.004 * this.mid[k] * swell
          + 0.0017 * this.wet * white
          + 0.028 * this.shore[k] * swell
          + bell * (k ? 1 + this.pan : 1 - this.pan);
        if (this.woods > 0.02) {
          fx += this.woods * 0.00087
            * Math.sin(t * 15136 + 1.35 * Math.sin(t * 41) + k)
            * Math.max(0, Math.sin(t * 5.2))
            * Math.max(0, Math.sin(t * 0.93));
        }
        (k === 0 ? L : R)[j] = fx;
      }
      this.age += dt;
      this.t += dt;
    }
    return true;
  }
}
registerProcessor('night-ambience', NightAmbienceProcessor);
`;

function makeFadeCurve(up, samples = 256) {
  const arr = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    const a = (i / (samples - 1)) * (Math.PI * 0.5);
    arr[i] = up ? Math.sin(a) : Math.cos(a);
  }
  return arr;
}

const FADE_IN = makeFadeCurve(true);
const FADE_OUT = makeFadeCurve(false);

export class NightAudio {
  constructor(musicMeta) {
    this.meta = musicMeta;
    this.ctx = null;
    this.buffer = null;
    this.loading = false;
    this.started = false;
    this.musicBus = null;
    this.sfxBus = null;
    this.workletNode = null;
    this.weather = 0;
    this.musicLevel = 80;
    this.sfxLevel = 100;
    this.muted = false;
    this.quiet = false;
    this.paused = false;
    this._loopTimer = null;
    this._nextLoopAt = 0;
    this._activeSources = new Set();
  }

  async _fetchMusic() {
    if (this.buffer || this.loading) return;
    this.loading = true;
    const probe = document.createElement('audio');
    const canOpus = probe.canPlayType('audio/webm; codecs="opus"') !== '';
    const urls = canOpus
      ? ['assets/core/music.webm', 'assets/core/music.m4a']
      : ['assets/core/music.m4a', 'assets/core/music.webm'];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const arr = await res.arrayBuffer();
        this.buffer = await this.ctx.decodeAudioData(arr);
        break;
      } catch (_) {
        // try next codec
      }
    }
    this.loading = false;
    if (this.buffer && !this.started) this._startPlayback();
  }

  async unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC({ sampleRate: 48000 });
      this.musicBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus.gain.value = 0;
      this.sfxBus.gain.value = 0;
      this.musicBus.connect(this.ctx.destination);
      this.sfxBus.connect(this.ctx.destination);
      this._initAmbience();
      this._fetchMusic();
    }
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch (_) {}
    }
    this.updateMix();
    return this.ctx.state === 'running';
  }

  async _initAmbience() {
    if (!this.ctx) return;
    if (this.ctx.audioWorklet) {
      try {
        const blob = new Blob([WORKLET_CODE], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        await this.ctx.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        this.workletNode = new AudioWorkletNode(this.ctx, 'night-ambience', {
          numberOfInputs: 0,
          numberOfOutputs: 1,
          outputChannelCount: [2],
        });
        this.workletNode.connect(this.sfxBus);
        this.workletNode.port.postMessage({ weather: this.weather });
        return;
      } catch (_) {
        // Fallback silently if worklet blocked
      }
    }
  }

  _startPlayback() {
    if (!this.ctx || !this.buffer || this.started) return;
    this.started = true;
    const sr = this.meta.sampleRate;
    const startSec = this.meta.start / sr;
    const lenSec = this.meta.len / sr;
    const crossSec = this.meta.cross / sr;
    const now = this.ctx.currentTime + 0.05;

    // Play opening once (0 .. start + len + cross), fading out over the final crossfade window
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(1.0, now);
    const fadeStart = now + startSec + lenSec;
    g.gain.setValueCurveAtTime(FADE_OUT, fadeStart, crossSec);
    src.connect(g).connect(this.musicBus);
    src.start(now, 0, Math.min(this.buffer.duration, startSec + lenSec + crossSec + 0.05));
    this._activeSources.add(src);
    src.onended = () => this._activeSources.delete(src);

    this._nextLoopAt = fadeStart;
    this._scheduleLoop = () => {
      if (!this.ctx || !this.buffer) return;
      while (this._nextLoopAt < this.ctx.currentTime + 12.0) {
        const when = this._nextLoopAt;
        const s = this.ctx.createBufferSource();
        s.buffer = this.buffer;
        const gn = this.ctx.createGain();
        gn.gain.setValueAtTime(0.0, when);
        gn.gain.setValueCurveAtTime(FADE_IN, when, crossSec);
        gn.gain.setValueAtTime(1.0, when + crossSec);
        gn.gain.setValueCurveAtTime(FADE_OUT, when + lenSec, crossSec);
        s.connect(gn).connect(this.musicBus);
        s.start(when, startSec, Math.min(this.buffer.duration - startSec, lenSec + crossSec + 0.05));
        this._activeSources.add(s);
        s.onended = () => this._activeSources.delete(s);
        this._nextLoopAt = when + lenSec;
      }
    };
    this._scheduleLoop();
    this._loopTimer = setInterval(this._scheduleLoop, 3000);
    this.updateMix();
  }

  setWeather(biome) {
    if (biome === this.weather) return;
    this.weather = biome;
    if (this.workletNode) {
      this.workletNode.port.postMessage({ weather: biome });
    }
  }

  updateMix() {
    if (!this.ctx || !this.musicBus || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const musicGoal = (this.paused || this.muted) ? 0 : this.musicLevel * 0.01;
    const sfxGoal = (this.paused || this.quiet) ? 0 : this.sfxLevel * 0.008;
    this.musicBus.gain.setTargetAtTime(musicGoal, now, 0.06);
    this.sfxBus.gain.setTargetAtTime(sfxGoal, now, 0.12);
  }

  isUnlocked() {
    return !!this.ctx && this.ctx.state === 'running';
  }
}
