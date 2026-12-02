// audio.js — tiny WebAudio bleeps synthesised in code: a catch blip whose
// pitch climbs with the combo, a golden chime, a hit thud, a level-up
// sweep. Everything fails silently and nothing plays before a user
// gesture has created the context.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  // Call from a user-gesture handler (click / Enter) before playing.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        this.enabled = false;
        return;
      }
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    } catch {
      this.enabled = false;
      this.ctx = null;
    }
  }

  tone(freq, dur, { type = 'square', gain = 0.5, slideTo = null, delay = 0 } = {}) {
    if (!this.enabled || !this.ctx || !this.master) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // A failed blip must never break the game.
    }
  }

  // Pitch ladder: each multiplier step climbs a few semitones.
  catchBlip(multiplier) {
    const steps = [0, 3, 5, 7, 10, 12, 15, 17];
    const semis = steps[Math.min(multiplier, 8) - 1] ?? 0;
    const freq = 523 * Math.pow(2, semis / 12);
    this.tone(freq, 0.11, { type: 'square', gain: 0.4 });
    this.tone(freq * 2, 0.07, { type: 'sine', gain: 0.22, delay: 0.02 });
  }

  golden() {
    this.tone(880, 0.1, { type: 'triangle', gain: 0.5 });
    this.tone(1174, 0.12, { type: 'triangle', gain: 0.5, delay: 0.07 });
    this.tone(1568, 0.2, { type: 'triangle', gain: 0.45, delay: 0.14 });
  }

  heart() {
    this.tone(659, 0.1, { type: 'sine', gain: 0.5 });
    this.tone(988, 0.16, { type: 'sine', gain: 0.5, delay: 0.08 });
  }

  hit() {
    this.tone(160, 0.24, { type: 'sawtooth', gain: 0.6, slideTo: 55 });
    this.tone(70, 0.28, { type: 'square', gain: 0.4, slideTo: 40 });
  }

  miss() {
    this.tone(220, 0.14, { type: 'triangle', gain: 0.3, slideTo: 130 });
  }

  levelUp() {
    const base = 440;
    for (let i = 0; i < 4; i++) {
      this.tone(base * Math.pow(2, i / 4), 0.12, { type: 'square', gain: 0.32, delay: i * 0.06 });
    }
  }

  storm() {
    this.tone(392, 0.1, { type: 'square', gain: 0.35 });
    this.tone(587, 0.1, { type: 'square', gain: 0.35, delay: 0.08 });
    this.tone(784, 0.22, { type: 'square', gain: 0.4, delay: 0.16 });
  }

  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => {
      this.tone(f, 0.24, { type: 'triangle', gain: 0.45, delay: i * 0.17 });
    });
  }
}
