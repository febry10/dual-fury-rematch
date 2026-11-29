// Dual Fury: Rematch — synthesized sound.
// No audio files: every effect and the title/fight music loop are built from
// WebAudio oscillators and noise, so the game ships zero assets and stays
// offline. The context starts on the first user gesture; until then every
// call is a safe no-op.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.step = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.14;
      this.musicGain.connect(this.master);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  jab() { this.noise(0.07, 0.5, 2600); this.tone(190, 0.07, 'square', 0.22, 90); }
  kick() { this.noise(0.1, 0.55, 1800); this.tone(140, 0.1, 'square', 0.28, 60); }
  heavy() { this.noise(0.16, 0.7, 1200); this.tone(95, 0.18, 'sawtooth', 0.35, 42); }
  block() { this.tone(520, 0.06, 'triangle', 0.3, 380); this.noise(0.05, 0.25, 4200); }
  whiff() { this.noise(0.06, 0.18, 3200); }
  jump() { this.tone(280, 0.12, 'sine', 0.22, 560); }
  dash() { this.noise(0.09, 0.22, 5000); }
  surge() { this.tone(880, 0.22, 'sawtooth', 0.25, 220); this.noise(0.18, 0.3, 3600); }
  special() { this.tone(180, 0.3, 'sawtooth', 0.35, 720); this.noise(0.25, 0.4, 2400); }
  ko() {
    this.noise(0.5, 0.8, 900);
    this.tone(70, 0.5, 'sine', 0.6, 34);
    this.tone(440, 0.12, 'square', 0.25, 440, 0.05);
    this.tone(330, 0.16, 'square', 0.25, 330, 0.2);
  }
  round() { this.tone(660, 0.1, 'square', 0.3); this.tone(880, 0.22, 'square', 0.3, 880, 0.12); }
  select() { this.tone(740, 0.07, 'triangle', 0.3, 990); }
  confirm() { this.tone(523, 0.09, 'triangle', 0.32); this.tone(784, 0.14, 'triangle', 0.32, 784, 0.09); }
  win() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.3, f, i * 0.13));
  }

  // A short minor-key loop: bass pulse with a sparse lead, stepped every
  // 240 ms. Fight tempo is faster than the title tempo.
  startMusic(fast) {
    this.stopMusic();
    if (!this.ctx) return;
    const bass = [55, 55, 65.4, 49, 55, 55, 82.4, 73.4];
    const lead = [220, 0, 261.6, 0, 329.6, 0, 293.7, 246.9, 220, 0, 261.6, 0, 392, 329.6, 293.7, 0];
    const stepMs = fast ? 190 : 260;
    this.step = 0;
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx) return;
      const b = bass[this.step % bass.length];
      const l = lead[this.step % lead.length];
      this.musicNote(b, stepMs / 1000, 'triangle', 0.5);
      if (l) this.musicNote(l, stepMs / 1000, 'square', 0.07);
      this.step += 1;
    }, stepMs);
  }

  musicNote(freq, dur, type, vol) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
