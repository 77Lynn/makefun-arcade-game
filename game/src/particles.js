// particles.js — juice: spark bursts on catches, expanding catch rings,
// ground splashes where fruit lands, and a screen-shake helper.

import { randRange } from './random.js';

export class Particles {
  constructor(rng) {
    this.rng = rng;
    this.list = [];
  }

  burst(x, y, color, count = 14, speed = 260) {
    for (let i = 0; i < count; i++) {
      const a = randRange(this.rng, 0, Math.PI * 2);
      const v = randRange(this.rng, speed * 0.25, speed);
      this.list.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 60,
        life: 0,
        maxLife: randRange(this.rng, 0.3, 0.62),
        size: randRange(this.rng, 1.6, 3.6),
        color,
      });
    }
  }

  ring(x, y, color) {
    this.list.push({ kind: 'ring', x, y, life: 0, maxLife: 0.34, color });
  }

  splash(x, y, color) {
    for (let i = 0; i < 9; i++) {
      const a = randRange(this.rng, Math.PI * 1.08, Math.PI * 1.92);
      const v = randRange(this.rng, 60, 190);
      this.list.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0,
        maxLife: randRange(this.rng, 0.24, 0.44),
        size: randRange(this.rng, 1.4, 3),
        color,
      });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.life += dt;
      if (p.kind === 'spark') {
        p.vy += 620 * dt; // gravity pulls sparks back down
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    this.list = this.list.filter((p) => p.life < p.maxLife);
  }

  draw(ctx) {
    for (const p of this.list) {
      const f = p.life / p.maxLife;
      if (p.kind === 'spark') {
        ctx.globalAlpha = 1 - f;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - f * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = (1 - f) * 0.9;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * (1 - f) + 0.5;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 14 + f * 52, (14 + f * 52) * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  clear() {
    this.list.length = 0;
  }
}

// Screen shake: trauma builds on hits and decays; offset() turns the
// current trauma into a pixel displacement for this frame.
export class Shake {
  constructor(rng) {
    this.rng = rng;
    this.trauma = 0;
  }

  add(amount) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  update(dt) {
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
  }

  offset() {
    if (this.trauma <= 0) return { x: 0, y: 0 };
    const mag = this.trauma * this.trauma * 17;
    return {
      x: randRange(this.rng, -mag, mag),
      y: randRange(this.rng, -mag, mag),
    };
  }
}
