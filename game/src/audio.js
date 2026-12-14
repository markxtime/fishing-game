// Duskwater's sound: everything is synthesised with WebAudio — water,
// splashes, the reel's ratchet, a soft dusk chord pad. No audio files,
// nothing fetched. The context starts on the first user gesture.

export class LakeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.padTimer = 0;
    this.chordStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWater();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // Looped filtered noise: the lake lapping the dock piles.
  startWater() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.16;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    lfo.start();
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noiseBurst(dur, freq, vol, type = 'bandpass') {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
  }

  castWhoosh() { this.noiseBurst(0.35, 900, 0.12); }
  splash(big = false) {
    this.noiseBurst(big ? 0.5 : 0.28, big ? 500 : 750, big ? 0.35 : 0.2, 'lowpass');
    this.tone(big ? 180 : 260, 0.25, 'sine', 0.12, 70);
  }
  nibble() { this.tone(880, 0.07, 'triangle', 0.1); this.tone(1174, 0.07, 'triangle', 0.08, null, 0.09); }
  strike() { this.tone(520, 0.16, 'triangle', 0.22, 980); this.noiseBurst(0.15, 1400, 0.1); }
  reelClick() { this.noiseBurst(0.03, 2600, 0.05, 'highpass'); }
  lineStrain() { this.tone(140, 0.2, 'sawtooth', 0.05, 190); }
  snap() { this.noiseBurst(0.12, 3200, 0.3, 'highpass'); this.tone(300, 0.3, 'triangle', 0.15, 90); }
  escape() { this.tone(660, 0.35, 'sine', 0.14, 330); }
  coin() { this.tone(1318, 0.1, 'square', 0.06); this.tone(1760, 0.22, 'square', 0.06, null, 0.08); }
  buy() { this.coin(); this.tone(1046, 0.18, 'triangle', 0.12, null, 0.05); }
  denied() { this.tone(196, 0.18, 'square', 0.08); }
  catchFanfare(rarity) {
    const base = [523, 587, 659, 784];
    base.forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.16, null, i * 0.11));
    if (rarity >= 2) {
      this.tone(1046, 0.5, 'triangle', 0.18, null, 0.46);
      this.tone(1318, 0.6, 'sine', 0.14, null, 0.58);
    }
    this.splash(true);
  }
  dayEnd() {
    [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.7, 'sine', 0.14, null, i * 0.22));
  }

  // A slow two-chord pad under the evening, called once a frame.
  updatePad(dt, hour) {
    if (!this.ctx || this.muted) return;
    this.padTimer -= dt;
    if (this.padTimer > 0) return;
    this.padTimer = 6;
    const chords = hour >= 17
      ? [[220, 261.6, 329.6], [196, 246.9, 293.7]]
      : [[261.6, 329.6, 392], [220, 261.6, 329.6]];
    const chord = chords[this.chordStep++ % chords.length];
    for (const f of chord) this.tone(f, 6.5, 'sine', 0.028);
  }
}
