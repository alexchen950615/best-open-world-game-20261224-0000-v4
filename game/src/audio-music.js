'use strict';
/* Aurelia Vale — procedural music and sound: plucked folk loop over a warm
   pad, birdsong by day, crickets by night. All synthesised, no files. */
const AudioEngine = {
  ctx: null, master: null, musicGain: null, muted: false, step: 0, nextNoteAt: 0, chordIdx: 0,
  chords: [[146.83, 220, 293.66], [110, 164.81, 220], [123.47, 185, 246.94], [98, 146.83, 196]],
  melody: [587.33, 0, 493.88, 440, 0, 369.99, 440, 0, 493.88, 587.33, 0, 739.99,
    659.25, 0, 587.33, 493.88, 440, 0, 369.99, 0, 293.66, 0, 369.99, 440],
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (err) { return; }
    this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.85;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.5;
    this.musicGain.connect(this.master);
    this.nextNoteAt = this.ctx.currentTime + 0.1; this.scheduleLoop();
  },
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.85;
    return this.muted;
  },
  pluck(freq, at, dur, vol, type) {
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type || 'triangle'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(this.musicGain); osc.start(at); osc.stop(at + dur + 0.05);
  },
  pad(freq, at, dur, vol) {
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + dur * 0.3);
    gain.gain.linearRampToValueAtTime(0, at + dur);
    osc.connect(gain).connect(this.musicGain); osc.start(at); osc.stop(at + dur + 0.05);
  },
  scheduleLoop() {
    if (!this.ctx) return;
    const stepDur = 0.42;
    while (this.nextNoteAt < this.ctx.currentTime + 1.6) {
      const at = this.nextNoteAt;
      if (this.step % 8 === 0) {
        const chord = this.chords[this.chordIdx++ % this.chords.length];
        for (const f of chord) this.pad(f, at, stepDur * 8.4, 0.055);
        this.pluck(chord[0] / 2, at, stepDur * 7, 0.11, 'sine');
      }
      const note = this.melody[this.step % this.melody.length];
      if (note && !this.muted) this.pluck(note, at, 1.15, 0.085);
      if (this.step % 4 === 2) this.pluck(this.chords[(this.chordIdx + 3) % 4][1] * 2, at, 0.9, 0.035);
      this.step++; this.nextNoteAt += stepDur;
    }
    setTimeout(() => this.scheduleLoop(), 500);
  },
  tone(freq, dur, vol, type, slideTo) {
    if (!this.ctx || this.muted) return;
    const at = this.ctx.currentTime, osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, at);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
    gain.gain.setValueAtTime(vol, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(this.master); osc.start(at); osc.stop(at + dur + 0.05);
  },
  noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = filterFreq || 1200;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master); src.start();
  },
  sfx(name) {
    if (!this.ctx || this.muted) return;
    const arp = (notes, gap, dur) => notes.forEach((f, i) => setTimeout(() => this.tone(f, dur, 0.14), i * gap));
    switch (name) {
      case 'swing': this.noise(0.16, 0.16, 2400); break;
      case 'hit': this.noise(0.12, 0.28, 700); this.tone(150, 0.14, 0.2, 'square', 70); break;
      case 'hurt': this.tone(320, 0.22, 0.22, 'sawtooth', 150); break;
      case 'bolt': this.tone(880, 0.32, 0.16, 'sine', 220); this.noise(0.2, 0.08, 3400); break;
      case 'coin': this.tone(1318, 0.12, 0.14); setTimeout(() => this.tone(1760, 0.22, 0.14), 70); break;
      case 'shard': arp([880, 1174, 1568], 90, 0.4); break;
      case 'levelup': arp([587, 739, 880, 1174], 120, 0.55); break;
      case 'quest': arp([440, 587, 880], 130, 0.5); break;
      case 'chest': case 'fish': this.noise(0.3, 0.14, 700); setTimeout(() => this.sfx('coin'), 150); break;
      case 'splash': this.noise(0.4, 0.2, 900); break;
      case 'jump': case 'potion': this.tone(380, 0.2, 0.1, 'sine', 640); break;
      case 'talk': this.tone(660, 0.09, 0.07, 'triangle'); break;
      case 'discover': arp([392, 587, 784], 160, 0.7); break;
      case 'boss': this.tone(98, 1.1, 0.3, 'sawtooth', 65); break;
      case 'hoof': this.noise(0.07, 0.1, 480); break;
      case 'death': arp([392, 329, 261], 240, 0.7); break;
    }
  },
  ambience(night, weather) {
    if (!this.ctx || this.muted) return;
    if (weather === 'rain') { this.noise(1.4, 0.045, 1800); return; }
    if (Math.random() < 0.4) this.tone(night > 0.55 ? 4400 : 2400 + Math.random() * 700, 0.12, 0.025, 'sine', 2900);
  },
};
