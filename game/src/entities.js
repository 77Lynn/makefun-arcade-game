// entities.js — the falling objects: star-fruit, golden fruit, glitch
// blocks and heart drops. Spawning, falling/tumbling motion, landing
// detection and all drawing (every kind glows).

import { COLORS, FALL, fallSpeedForLevel, glitchChanceForLevel } from './config.js';
import { randRange, pick } from './random.js';

export const FRUIT_COLORS = [COLORS.fruitPink, COLORS.fruitCyan, COLORS.fruitLime];

// Decide what the next spawn is. During a Fruit Storm only fruit fall.
export function chooseKind(rng, level, storm) {
  if (storm) {
    return rng() < 0.14 ? 'golden' : 'starfruit';
  }
  const roll = rng();
  if (roll < FALL.heartChance) return 'heart';
  if (roll < FALL.heartChance + FALL.goldenChance) return 'golden';
  if (roll < FALL.heartChance + FALL.goldenChance + glitchChanceForLevel(level)) return 'glitch';
  return 'starfruit';
}

export function createEntity(kind, x, speed, rng) {
  return {
    kind,
    x,
    y: -FALL.radius - 6,
    vy: speed * randRange(rng, 0.88, 1.12),
    swayPhase: rng() * Math.PI * 2,
    swayAmp: kind === 'glitch' ? 0 : randRange(rng, 4, 13),
    rot: randRange(rng, 0, Math.PI * 2),
    vr: randRange(rng, -1.4, 1.4),
    r: kind === 'glitch' ? FALL.radius + 3 : FALL.radius,
    color: kind === 'starfruit' ? pick(rng, FRUIT_COLORS) : null,
    seed: rng() * 1000,
    dead: false,
    landed: false,
  };
}

export function spawnEntity(rng, viewW, level, storm) {
  const kind = chooseKind(rng, level, storm);
  const x = randRange(rng, 34, Math.max(60, viewW - 34));
  return createEntity(kind, x, fallSpeedForLevel(level), rng);
}

// Advance every entity; mark the ones that reached the floor as landed.
export function updateEntities(list, dt, floorY, t) {
  for (const e of list) {
    e.y += e.vy * dt;
    e.rot += e.vr * dt;
    if (e.swayAmp > 0) {
      e.x += Math.sin(t * 2.1 + e.swayPhase) * e.swayAmp * dt;
    }
    if (e.y + e.r >= floorY) {
      e.landed = true;
    }
  }
}

export function drawEntity(ctx, e, t) {
  ctx.save();
  ctx.translate(e.x, e.y);
  switch (e.kind) {
    case 'starfruit':
      drawStarfruit(ctx, e, e.color, 1);
      break;
    case 'golden':
      drawGolden(ctx, e, t);
      break;
    case 'glitch':
      drawGlitch(ctx, e, t);
      break;
    case 'heart':
      drawHeartDrop(ctx, e, t);
      break;
  }
  ctx.restore();
}

// A glowing orb with a five-point star core and two leaves.
function drawStarfruit(ctx, e, color, glowScale) {
  const r = e.r;
  ctx.shadowColor = color;
  ctx.shadowBlur = 20 * glowScale;
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, color);
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Star core.
  ctx.save();
  ctx.rotate(e.rot * 0.4);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  starPath(ctx, 0, 0, 5, r * 0.52, r * 0.24);
  ctx.fill();
  ctx.restore();

  // Leaves.
  ctx.fillStyle = '#57e389';
  ctx.save();
  ctx.rotate(-0.5);
  ctx.beginPath();
  ctx.ellipse(r * 0.28, -r * 0.95, r * 0.34, r * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGolden(ctx, e, t) {
  const pulse = 1 + Math.sin(t * 6 + e.seed) * 0.07;
  // Halo ring.
  ctx.save();
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = 'rgba(255, 211, 25, 0.65)';
  ctx.lineWidth = 2.4;
  ctx.shadowColor = COLORS.fruitGold;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, 0, e.r + 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawStarfruit(ctx, e, COLORS.fruitGold, 1.5);
}

// A jagged magenta cube with static-noise flicker and crack lines.
function drawGlitch(ctx, e, t) {
  const s = e.r * 1.55;
  const flicker = Math.sin(t * 31 + e.seed * 7) > 0.72;
  ctx.save();
  ctx.rotate(Math.sin(e.rot) * 0.35);
  ctx.shadowColor = COLORS.glitch;
  ctx.shadowBlur = 18;
  ctx.fillStyle = flicker ? '#ff6b8a' : COLORS.glitch;
  jaggedRect(ctx, -s / 2, -s / 2, s, s, e.seed);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Darker inner panel + cracks.
  ctx.fillStyle = COLORS.glitchDark;
  jaggedRect(ctx, -s * 0.3, -s * 0.3, s * 0.6, s * 0.6, e.seed + 40);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, -s * 0.1);
  ctx.lineTo(-s * 0.05, s * 0.05);
  ctx.lineTo(s * 0.16, -s * 0.02);
  ctx.lineTo(s * 0.28, s * 0.2);
  ctx.stroke();

  // RGB-split ghost when the flicker fires.
  if (flicker) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#37e6ff';
    jaggedRect(ctx, -s / 2 + 4, -s / 2, s, s, e.seed);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHeartDrop(ctx, e, t) {
  const beat = 1 + Math.max(0, Math.sin(t * 5 + e.seed)) * 0.12;
  ctx.save();
  ctx.scale(beat, beat);
  ctx.shadowColor = COLORS.heart;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.heart;
  heartPath(ctx, 0, 0, e.r);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(-e.r * 0.32, -e.r * 0.34, e.r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function heartPath(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.85);
  ctx.bezierCurveTo(x - r * 1.25, y + r * 0.05, x - r * 0.72, y - r * 0.95, x, y - r * 0.32);
  ctx.bezierCurveTo(x + r * 0.72, y - r * 0.95, x + r * 1.25, y + r * 0.05, x, y + r * 0.85);
  ctx.closePath();
}

function starPath(ctx, x, y, points, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// A rectangle whose edges wobble deterministically from a seed.
function jaggedRect(ctx, x, y, w, h, seed) {
  const j = (n) => Math.sin(seed * 12.9898 + n * 78.233) * 3.2;
  ctx.beginPath();
  ctx.moveTo(x + j(1), y + j(2));
  ctx.lineTo(x + w / 2 + j(3), y + j(4));
  ctx.lineTo(x + w + j(5), y + j(6));
  ctx.lineTo(x + w + j(7), y + h / 2 + j(8));
  ctx.lineTo(x + w + j(9), y + h + j(10));
  ctx.lineTo(x + w / 2 + j(11), y + h + j(12));
  ctx.lineTo(x + j(13), y + h + j(14));
  ctx.lineTo(x + j(15), y + h / 2 + j(16));
  ctx.closePath();
}
