// background.js — the synthwave backdrop: gradient sky, twinkling
// starfield, a striped sun disc, skyline silhouettes and the glowing
// perspective grid floor that scrolls toward the viewer.

import { COLORS, FLOOR_FRACTION } from './config.js';
import { makeRng, randRange } from './random.js';

// Pre-rolled scenery so the backdrop is identical every run for a seed.
export function createBackground(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng(), // fractions of the view, scaled at draw time
      y: rng() * 0.72,
      r: randRange(rng, 0.6, 2.1),
      phase: rng() * Math.PI * 2,
    });
  }
  const skylineFar = makeSkyline(rng, 26, 0.05, 0.13);
  const skylineNear = makeSkyline(rng, 18, 0.08, 0.2);
  return { stars, skylineFar, skylineNear };
}

function makeSkyline(rng, count, minH, maxH) {
  const buildings = [];
  let x = 0;
  for (let i = 0; i < count; i++) {
    const w = randRange(rng, 0.03, 0.085);
    buildings.push({ x, w, h: randRange(rng, minH, maxH), antenna: rng() < 0.3 });
    x += w + randRange(rng, 0.002, 0.014);
  }
  return buildings;
}

export function drawBackground(ctx, bg, w, h, t) {
  const floorY = h * FLOOR_FRACTION;

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.55, COLORS.skyMid);
  sky.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, floorY + 1);

  // Stars (gentle twinkle).
  ctx.fillStyle = COLORS.star;
  for (const s of bg.stars) {
    const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.7 + s.phase));
    ctx.globalAlpha = tw;
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawSun(ctx, w, floorY, t);
  drawSkyline(ctx, bg.skylineFar, w, floorY, COLORS.skylineFar, 0.8);
  drawSkyline(ctx, bg.skylineNear, w, floorY, COLORS.skyline, 1);
  drawGrid(ctx, w, h, floorY, t);
}

// The classic banded sun: a glowing disc whose lower half is sliced by
// sky-coloured gaps that drift slowly downward.
function drawSun(ctx, w, floorY, t) {
  const cx = w * 0.5;
  const r = Math.min(w, floorY * 2) * 0.21;
  const cy = floorY - r * 0.42;

  ctx.save();
  ctx.shadowColor = COLORS.sunEdge;
  ctx.shadowBlur = 46;
  const grad = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  grad.addColorStop(0, COLORS.sunCore);
  grad.addColorStop(0.55, '#ff9a3d');
  grad.addColorStop(1, COLORS.sunEdge);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Slices across the lower half.
  ctx.fillStyle = COLORS.skyLow;
  const sliceGap = r * 0.16;
  const drift = (t * 6) % sliceGap;
  for (let i = 0; i < 5; i++) {
    const y = cy + r * 0.08 + i * sliceGap + drift - sliceGap;
    if (y > cy + r) continue;
    const thickness = 1.5 + i * 1.6;
    // Clip to the disc so slices never spill outside it.
    const dy = y - cy;
    const half = Math.sqrt(Math.max(0, r * r - dy * dy));
    ctx.fillRect(cx - half, y, half * 2, thickness);
  }
}

function drawSkyline(ctx, buildings, w, floorY, color, scale) {
  ctx.fillStyle = color;
  for (const b of buildings) {
    const bw = b.w * w;
    const bh = b.h * floorY * scale * 2.2;
    const bx = b.x * w;
    ctx.fillRect(bx, floorY - bh, bw, bh);
    if (b.antenna) {
      ctx.fillRect(bx + bw / 2 - 1, floorY - bh - 12 * scale, 2, 12 * scale);
    }
  }
}

// Perspective grid: verticals fan out from a vanishing point, horizontals
// rush toward the viewer (their spacing eases in with a power curve).
function drawGrid(ctx, w, h, floorY, t) {
  const depth = h - floorY;
  ctx.fillStyle = '#0d0424';
  ctx.fillRect(0, floorY, w, depth);

  ctx.strokeStyle = COLORS.gridLine;
  ctx.lineWidth = 1.4;
  ctx.shadowColor = COLORS.gridLine;
  ctx.shadowBlur = 7;

  const vpx = w / 2;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  for (let i = -14; i <= 14; i++) {
    const bx = vpx + i * (w / 9);
    ctx.moveTo(vpx + i * (w / 60), floorY);
    ctx.lineTo(bx, h);
  }
  ctx.stroke();

  const rows = 11;
  const speed = (t * 0.55) % 1;
  ctx.beginPath();
  for (let i = 0; i < rows; i++) {
    const p = ((i + speed) / rows) ** 2.2;
    const y = floorY + p * depth;
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;

  // Horizon glow line.
  const glow = ctx.createLinearGradient(0, floorY - 2, 0, floorY + 10);
  glow.addColorStop(0, 'rgba(255, 41, 117, 0)');
  glow.addColorStop(0.5, COLORS.gridGlow);
  glow.addColorStop(1, 'rgba(255, 41, 117, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, floorY - 2, w, 12);
}
