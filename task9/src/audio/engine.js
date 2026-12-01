// ---------------------------------------------------------------------------
// Sound Garden audio engine — pure Web Audio API, no samples, no libraries.
//
//  voices ─► voiceBus ─┬─► master ─► compressor ─┬─► speakers
//                      ├─► reverb send ─► convolver ─┘   ├─► analyser (grass)
//                      └─► delay send  ─► echo loop ──┘   └─► recorder
//
// Timing uses the "lookahead scheduler" pattern: a Web Worker ticks every
// 25 ms (it is not throttled like setInterval in background tabs), and every
// tick we schedule all steps that start within the next 120 ms on the
// AudioContext clock. Visual events go into a queue that the UI drains on
// requestAnimationFrame, so the playhead stays in sync with what you hear.
// ---------------------------------------------------------------------------

import { midiToFreq } from '../garden/constants.js';

const LOOKAHEAD = 0.12; // seconds scheduled ahead
const TICK_MS = 25;

function makeWorkerTimer(ms) {
  try {
    const src = `let id=null;onmessage=e=>{if(e.data==='start'){clearInterval(id);id=setInterval(()=>postMessage(0),${ms});}else{clearInterval(id);id=null;}};`;
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    const worker = new Worker(url);
    return {
      start(cb) {
        worker.onmessage = cb;
        worker.postMessage('start');
      },
      stop() {
        worker.postMessage('stop');
      },
    };
  } catch {
    let id = null;
    return {
      start(cb) {
        clearInterval(id);
        id = setInterval(cb, ms);
      },
      stop() {
        clearInterval(id);
      },
    };
  }
}

class Engine {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.step = 0;
    this.nextStepTime = 0;
    this.visualQueue = [];
    // Hooks provided by the app:
    this.getTiming = () => ({ bpm: 96, swing: 0 });
    this.onStep = () => {};
    this.timer = null;
  }

  get ready() {
    return !!this.ctx;
  }

  /** Must be called from a user gesture (browsers require it). */
  async init() {
    if (!this.ctx) this.build();
    if (this.ctx.state !== 'running') await this.ctx.resume();
  }

  build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC({ latencyHint: 'interactive' });
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.8;

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 4;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.2;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.82;

    this.master.connect(this.compressor);
    this.compressor.connect(ctx.destination);
    this.compressor.connect(this.analyser);

    // Every voice goes through here so sends apply to all instruments.
    this.voiceBus = ctx.createGain();
    this.voiceBus.connect(this.master);

    // Reverb: a convolver fed with a generated, exponentially decaying noise impulse.
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(3.2, 2.6);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.2;
    this.voiceBus.connect(this.reverbSend);
    this.reverbSend.connect(this.reverb);
    this.reverb.connect(this.master);

    // Echo: delay line with filtered feedback.
    this.delay = ctx.createDelay(2);
    this.delay.delayTime.value = 0.45;
    this.delayFeedback = ctx.createGain();
    this.delayFeedback.gain.value = 0.38;
    this.delayTone = ctx.createBiquadFilter();
    this.delayTone.type = 'lowpass';
    this.delayTone.frequency.value = 2600;
    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 0.1;
    this.voiceBus.connect(this.delaySend);
    this.delaySend.connect(this.delay);
    this.delay.connect(this.delayTone);
    this.delayTone.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delay);
    this.delayTone.connect(this.master);

    // Shared noise buffer (percussion, rain, thunder, UI sounds).
    this.noise = this.makeNoise(2);

    // Rain ambience: looped noise through a filter, faded in by weather.
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.noise;
    rainSrc.loop = true;
    const rainHp = ctx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 500;
    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 5200;
    rainSrc.connect(rainHp).connect(rainLp).connect(this.rainGain).connect(this.master);
    rainSrc.start();

    this.timer = makeWorkerTimer(TICK_MS);
  }

  makeNoise(seconds) {
    const { ctx } = this;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  makeImpulse(seconds, decay) {
    const { ctx } = this;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** decay;
    }
    return buf;
  }

  // ------------------------------------------------------------------ mixer
  setVolume(v) {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  setWeather(w, bpm) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.reverbSend.gain.setTargetAtTime(w.reverb, t, 0.6);
    this.delaySend.gain.setTargetAtTime(w.delay, t, 0.6);
    this.rainGain.gain.setTargetAtTime(w.rain, t, 1.2);
    this.syncDelay(bpm);
  }

  /** Echo time = dotted eighth note, so echoes land on the groove. */
  syncDelay(bpm) {
    if (!this.ctx) return;
    const time = Math.min(1.9, (60 / bpm) * 0.75);
    this.delay.delayTime.setTargetAtTime(time, this.ctx.currentTime, 0.1);
  }

  // -------------------------------------------------------------- transport
  start() {
    if (!this.ctx || this.playing) return;
    this.playing = true;
    this.step = 0;
    this.visualQueue = [];
    this.nextStepTime = this.ctx.currentTime + 0.06;
    this.timer.start(() => this.schedule());
    this.schedule();
  }

  stop() {
    this.playing = false;
    this.timer?.stop();
    this.visualQueue = [];
  }

  schedule() {
    if (!this.playing) return;
    const { ctx } = this;
    // If the tab slept for a long time, jump forward instead of bursting notes.
    if (this.nextStepTime < ctx.currentTime - 0.25) this.nextStepTime = ctx.currentTime + 0.02;
    while (this.nextStepTime < ctx.currentTime + LOOKAHEAD) {
      const { bpm, swing } = this.getTiming();
      const stepDur = 60 / bpm / 4;
      const time = this.nextStepTime + (this.step % 2 ? swing * stepDur : 0);
      this.onStep(this.step, time);
      this.visualQueue.push({ type: 'step', step: this.step, time });
      this.step = (this.step + 1) % 16;
      this.nextStepTime += stepDur;
    }
  }

  /** Visual events whose time has come (called from requestAnimationFrame). */
  drainVisualEvents() {
    if (!this.ctx) return [];
    const now = this.ctx.currentTime;
    const out = [];
    while (this.visualQueue.length && this.visualQueue[0].time <= now) out.push(this.visualQueue.shift());
    return out;
  }

  pushVisual(event) {
    this.visualQueue.push(event);
    this.visualQueue.sort((a, b) => a.time - b.time);
  }

  // ------------------------------------------------------------ instruments
  env(gainNode, time, attack, peak, decay) {
    const g = gainNode.gain;
    g.setValueAtTime(0.0001, time);
    g.exponentialRampToValueAtTime(Math.max(peak, 0.0002), time + attack);
    g.exponentialRampToValueAtTime(0.0001, time + attack + decay);
    return time + attack + decay + 0.05;
  }

  osc(type, freq, time, end, dest, detune = 0) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, time);
    o.detune.setValueAtTime(detune, time);
    o.connect(dest);
    o.start(time);
    o.stop(end);
    return o;
  }

  /** Play one note. `row` is used by the percussion voice for brightness. */
  playNote(species, midi, time, velocity = 1, row = 0) {
    if (!this.ctx) return;
    const t = Math.max(time, this.ctx.currentTime);
    const v = velocity;
    const f = midiToFreq(midi);
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.connect(this.voiceBus);

    switch (species) {
      case 'bluebell': {
        // Two-operator FM bell.
        const end = this.env(out, t, 0.004, 0.22 * v, 2.4);
        const car = this.osc('sine', f, t, end, out);
        const modGain = ctx.createGain();
        modGain.gain.setValueAtTime(f * 2.2 * v, t);
        modGain.gain.exponentialRampToValueAtTime(f * 0.05, t + 1.2);
        this.osc('sine', f * 3.5, t, end, modGain);
        modGain.connect(car.frequency);
        break;
      }
      case 'sunflower': {
        // Marimba: fundamental + quickly decaying 4th harmonic.
        const end = this.env(out, t, 0.002, 0.3 * v, 0.7);
        this.osc('sine', f, t, end, out);
        const hg = ctx.createGain();
        hg.connect(out);
        this.env(hg, t, 0.001, 0.35, 0.08);
        this.osc('sine', f * 4, t, end, hg);
        break;
      }
      case 'tulip': {
        // Plucked string: detuned saws through a snapping low-pass filter.
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.value = 5;
        lp.frequency.setValueAtTime(Math.min(9000, 1200 + 4200 * v), t);
        lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.2, 200), t + 0.28);
        lp.connect(out);
        const end = this.env(out, t, 0.003, 0.16 * v, 0.6);
        this.osc('sawtooth', f, t, end, lp, -6);
        this.osc('sawtooth', f, t, end, lp, 6);
        break;
      }
      case 'mushroom': {
        // Round sub bass.
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(320 + 500 * v, t);
        lp.frequency.exponentialRampToValueAtTime(160, t + 0.5);
        lp.connect(out);
        const end = this.env(out, t, 0.008, 0.5 * v, 0.75);
        this.osc('triangle', f, t, end, lp);
        this.osc('sine', f, t, end, out);
        break;
      }
      case 'dandelion': {
        // Shaker / hat: filtered noise, higher rows are brighter.
        const src = ctx.createBufferSource();
        src.buffer = this.noise;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2400 + row * 900;
        bp.Q.value = 1.4;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1500;
        src.connect(bp).connect(hp).connect(out);
        const end = this.env(out, t, 0.002, 0.45 * v, 0.06 + row * 0.012);
        src.start(t, Math.random() * 1.5);
        src.stop(end);
        // tiny pitched "tick" so it still feels musical
        const tg = ctx.createGain();
        tg.connect(out);
        this.env(tg, t, 0.001, 0.08 * v, 0.03);
        this.osc('sine', f * 4, t, end, tg);
        break;
      }
      case 'lotus': {
        // Soft pad: slow attack, detuned saws, gentle filter.
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(700, t);
        lp.frequency.linearRampToValueAtTime(1600 + 800 * v, t + 0.5);
        lp.frequency.linearRampToValueAtTime(600, t + 2.2);
        lp.connect(out);
        const g = out.gain;
        g.setValueAtTime(0.0001, t);
        g.linearRampToValueAtTime(0.07 * v, t + 0.35);
        g.setTargetAtTime(0.0001, t + 0.9, 0.45);
        const end = t + 3.2;
        this.osc('sawtooth', f, t, end, lp, -9);
        this.osc('sawtooth', f, t, end, lp, 9);
        this.osc('triangle', f * 2, t, end, lp, 3);
        break;
      }
      default:
        break;
    }
    // Disconnect the voice when it is done so nodes get garbage-collected.
    setTimeout(() => out.disconnect(), (t - ctx.currentTime + 3.5) * 1000);
  }

  // ------------------------------------------------------------- ambience
  thunder(time) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, time);
    lp.frequency.exponentialRampToValueAtTime(70, time + 2.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(0.75, time + 0.05);
    g.gain.exponentialRampToValueAtTime(0.25, time + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 3.2);
    src.connect(lp).connect(g).connect(this.master);
    src.start(time);
    src.stop(time + 3.3);
  }

  // ----------------------------------------------------------- UI sounds
  sfx(kind) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.005;
    const out = ctx.createGain();
    out.connect(this.master);
    if (kind === 'dig') {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 600;
      src.connect(lp).connect(out);
      const end = this.env(out, t, 0.004, 0.35, 0.16);
      src.start(t, Math.random());
      src.stop(end);
    } else if (kind === 'water') {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 3;
      bp.frequency.setValueAtTime(900, t);
      bp.frequency.exponentialRampToValueAtTime(3500, t + 0.25);
      src.connect(bp).connect(out);
      const end = this.env(out, t, 0.03, 0.3, 0.3);
      src.start(t, Math.random());
      src.stop(end);
    } else if (kind === 'buzz') {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      lp.connect(out);
      out.gain.setValueAtTime(0.0001, t);
      out.gain.exponentialRampToValueAtTime(0.05, t + 0.08);
      out.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      const o = this.osc('sawtooth', 190, t, t + 0.65, lp);
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 18;
      lfoGain.connect(o.frequency);
      this.osc('sine', 26, t, t + 0.65, lfoGain);
    } else if (kind === 'pop') {
      const end = this.env(out, t, 0.002, 0.18, 0.09);
      const o = this.osc('sine', 700, t, end, out);
      o.frequency.exponentialRampToValueAtTime(220, t + 0.09);
    }
    setTimeout(() => out.disconnect(), 1500);
  }

  // ------------------------------------------------------------- recorder
  startRecording() {
    if (!this.ctx || typeof MediaRecorder === 'undefined') return false;
    if (!this.recordDest) {
      this.recordDest = this.ctx.createMediaStreamDestination();
      this.compressor.connect(this.recordDest);
    }
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    const mimeType = types.find((t) => MediaRecorder.isTypeSupported?.(t));
    this.chunks = [];
    this.recorder = new MediaRecorder(this.recordDest.stream, mimeType ? { mimeType } : undefined);
    this.recorder.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.recorder.start(250);
    return true;
  }

  stopRecording() {
    return new Promise((resolve) => {
      const rec = this.recorder;
      if (!rec || rec.state === 'inactive') return resolve(null);
      rec.onstop = () => {
        const type = rec.mimeType || 'audio/webm';
        resolve(new Blob(this.chunks, { type }));
        this.recorder = null;
      };
      rec.stop();
    });
  }
}

export const engine = new Engine();
