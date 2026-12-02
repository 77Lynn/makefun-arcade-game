// player.js — the hover-basket: a sleek neon drone-basket the player
// slides along the floor. Mouse or keyboard movement, lean/tilt while
// moving, a fading light trail, and an invulnerability blink after a hit.

import { COLORS, PLAYER } from './config.js';

export class Player {
  constructor(viewW, floorY) {
    this.w = PLAYER.width;
    this.h = PLAYER.height;
    this.x = viewW / 2;
    this.floorY = floorY;
    this.vx = 0;
    this.tilt = 0;
    this.invulnT = 0;
    this.trail = []; // recent positions, oldest first
    this.hoverPhase = Math.random() * Math.PI * 2;
  }

  reset(viewW, floorY) {
    this.x = viewW / 2;
    this.floorY = floorY;
    this.vx = 0;
    this.tilt = 0;
    this.invulnT = 0;
    this.trail.length = 0;
  }

  // The basket's y (its rim line) for this frame.
  get y() {
    return this.floorY - 52;
  }

  // The catch zone: fruit whose centre enters this band over the basket
  // counts as caught.
  catchZone() {
    return {
      x: this.x,
      y: this.y,
      halfW: this.w / 2 + 4,
      top: this.y - 20,
      bottom: this.y + 16,
    };
  }

  update(dt, input, viewW, floorY, t) {
    this.floorY = floorY;
    const prevX = this.x;

    let keyDir = 0;
    if (input.isDown('ArrowLeft', 'KeyA')) keyDir -= 1;
    if (input.isDown('ArrowRight', 'KeyD')) keyDir += 1;

    if (keyDir !== 0) {
      this.x += keyDir * PLAYER.keySpeed * dt;
      this.vx = keyDir * PLAYER.keySpeed;
    } else if (input.mouseX !== null && performance.now() - input.mouseSeenAt < 4000) {
      // Pointer control: chase the mouse x with a fast exponential follow.
      const target = input.mouseX;
      const step = 1 - Math.exp(-PLAYER.mouseFollow * dt);
      const nx = this.x + (target - this.x) * step;
      this.vx = dt > 0 ? (nx - this.x) / dt : 0;
      this.x = nx;
    } else {
      this.vx = 0;
    }

    const half = this.w / 2;
    if (this.x < half + 6) this.x = half + 6;
    if (this.x > viewW - half - 6) this.x = viewW - half - 6;

    // Lean into the motion.
    const targetTilt = clamp(this.vx / PLAYER.keySpeed, -1, 1) * PLAYER.maxTilt;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 10);

    if (this.invulnT > 0) this.invulnT -= dt;

    // Trail: remember recent spots, fade them out over ~0.3 s.
    this.trail.push({ x: this.x, y: this.y, age: 0 });
    if (this.trail.length > 22) this.trail.shift();
    for (const p of this.trail) p.age += dt;
    this.trail = this.trail.filter((p) => p.age < 0.3);

    void prevX;
    void t;
  }

  draw(ctx, t) {
    // Blink while invulnerable: skip drawing on alternating slices.
    if (this.invulnT > 0 && Math.floor(t * 14) % 2 === 0) {
      drawTrail(ctx, this);
      return;
    }

    drawTrail(ctx, this);

    const hover = Math.sin(t * 3.1 + this.hoverPhase) * 3;
    ctx.save();
    ctx.translate(this.x, this.y + hover);
    ctx.rotate(this.tilt);

    const w = this.w;
    const rimH = PLAYER.rimHeight;

    // Under-glow.
    const glow = ctx.createRadialGradient(0, 16, 4, 0, 16, w * 0.62);
    glow.addColorStop(0, 'rgba(55, 230, 255, 0.4)');
    glow.addColorStop(1, 'rgba(55, 230, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 18, w * 0.62, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Basket body: a trapezoid bowl.
    ctx.shadowColor = COLORS.basket;
    ctx.shadowBlur = 16;
    const body = ctx.createLinearGradient(0, 0, 0, this.h + 12);
    body.addColorStop(0, '#123a5e');
    body.addColorStop(1, '#0a1e3d');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w / 2 - 16, this.h + 10);
    ctx.lineTo(-w / 2 + 16, this.h + 10);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Bowl slats.
    ctx.strokeStyle = 'rgba(55, 230, 255, 0.5)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * (w / 5.4), 3);
      ctx.lineTo(i * (w / 6.4), this.h + 7);
      ctx.stroke();
    }

    // Neon rim.
    ctx.shadowColor = COLORS.basketRim;
    ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.basketRim;
    roundRect(ctx, -w / 2 - 4, -rimH / 2, w + 8, rimH, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    roundRect(ctx, -w / 2 - 4, -rimH / 2, w + 8, 4, 2);
    ctx.fill();

    // Side rotors with spinning arcs.
    for (const side of [-1, 1]) {
      const rx = side * (w / 2 + 8);
      ctx.strokeStyle = COLORS.basket;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(rx, -8, 8, t * 22 * side, t * 22 * side + Math.PI * 1.3);
      ctx.stroke();
      ctx.fillStyle = '#dff7ff';
      ctx.beginPath();
      ctx.arc(rx, -8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawTrail(ctx, player) {
  for (const p of player.trail) {
    const a = 0.16 * (1 - p.age / 0.3);
    ctx.fillStyle = `rgba(55, 230, 255, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 22, player.w * 0.42, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
