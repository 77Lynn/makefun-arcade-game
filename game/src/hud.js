// hud.js — everything drawn over the field: score, the combo meter with
// its shrinking timer bar, lives, level, floating point popups, banners,
// and the title / game-over / pause screens.

import { COLORS } from './config.js';
import { heartPath } from './entities.js';

const FONT = "'Segoe UI', 'Trebuchet MS', Verdana, sans-serif";
const MONO = "'Consolas', 'Menlo', monospace";

export class Floaters {
  constructor() {
    this.list = [];
  }

  add(x, y, text, color) {
    this.list.push({ x, y, text, color, life: 0, maxLife: 0.85 });
  }

  update(dt) {
    for (const f of this.list) {
      f.life += dt;
      f.y -= 44 * dt;
    }
    this.list = this.list.filter((f) => f.life < f.maxLife);
  }

  draw(ctx) {
    ctx.textAlign = 'center';
    for (const f of this.list) {
      const k = f.life / f.maxLife;
      ctx.globalAlpha = 1 - k * k;
      ctx.font = `700 21px ${MONO}`;
      ctx.fillStyle = f.color;
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 10;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  clear() {
    this.list.length = 0;
  }
}

export function drawHUD(ctx, scoring, w) {
  // Score, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('SCORE', 22, 30);
  ctx.fillStyle = COLORS.textHi;
  ctx.font = `800 34px ${MONO}`;
  ctx.shadowColor = COLORS.fruitCyan;
  ctx.shadowBlur = 12;
  ctx.fillText(String(scoring.score).padStart(6, '0'), 20, 66);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`LEVEL ${scoring.level}`, 22, 90);
  if (scoring.best > 0) {
    ctx.fillText(`BEST ${scoring.best}`, 22, 110);
  }

  drawCombo(ctx, scoring, w);
  drawLives(ctx, scoring, w);
  drawHint(ctx, w, ctx.canvas.height);
}

function drawCombo(ctx, scoring, w) {
  const mult = scoring.multiplier;
  const cx = w / 2;
  ctx.textAlign = 'center';

  if (scoring.storming) {
    ctx.fillStyle = COLORS.fruitGold;
    ctx.font = `800 17px ${FONT}`;
    ctx.shadowColor = COLORS.fruitGold;
    ctx.shadowBlur = 12;
    ctx.fillText('★ FRUIT STORM ★', cx, 28);
    ctx.shadowBlur = 0;
  }

  const active = scoring.streak > 0;
  ctx.globalAlpha = active ? 1 : 0.45;
  ctx.fillStyle = COLORS.combo;
  ctx.font = `800 40px ${MONO}`;
  ctx.shadowColor = COLORS.combo;
  ctx.shadowBlur = active ? 16 : 0;
  ctx.fillText(`×${mult}`, cx, 68);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('COMBO', cx, 86);

  // Timer bar: drains as the combo window closes.
  const barW = 170;
  const frac = active ? scoring.comboFraction : 0;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRectPath(ctx, cx - barW / 2, 94, barW, 7, 3.5);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = frac > 0.35 ? COLORS.combo : COLORS.glitch;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 8;
    roundRectPath(ctx, cx - barW / 2, 94, barW * frac, 7, 3.5);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
}

function drawLives(ctx, scoring, w) {
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('LIVES', w - 22, 30);
  for (let i = 0; i < 3; i++) {
    const x = w - 40 - i * 38;
    const y = 52;
    if (i < scoring.lives) {
      ctx.save();
      ctx.shadowColor = COLORS.heart;
      ctx.shadowBlur = 12;
      ctx.fillStyle = COLORS.heart;
      heartPath(ctx, x, y, 13);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1.6;
      heartPath(ctx, x, y, 13);
      ctx.stroke();
    }
  }
}

function drawHint(ctx, w, h) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(230, 220, 255, 0.55)';
  ctx.font = `500 13px ${FONT}`;
  ctx.fillText('Mouse / ← → / A D — move · P — pause · Enter — start', w / 2, h - 12);
}

// Big centred announcement (level up, fruit storm). alpha in [0, 1].
export function drawBanner(ctx, w, h, text, sub, alpha) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.font = `800 52px ${FONT}`;
  ctx.fillStyle = COLORS.fruitGold;
  ctx.shadowColor = COLORS.fruitGold;
  ctx.shadowBlur = 26;
  ctx.fillText(text, w / 2, h * 0.36);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = `600 19px ${FONT}`;
    ctx.fillStyle = COLORS.textHi;
    ctx.fillText(sub, w / 2, h * 0.36 + 36);
  }
  ctx.restore();
}

export function drawTitle(ctx, w, h, t, best) {
  dim(ctx, w, h, 0.42);
  ctx.textAlign = 'center';

  const pulse = 1 + Math.sin(t * 2.2) * 0.015;
  ctx.save();
  ctx.translate(w / 2, h * 0.3);
  ctx.scale(pulse, pulse);
  ctx.font = `800 74px ${FONT}`;
  ctx.fillStyle = COLORS.fruitPink;
  ctx.shadowColor = COLORS.fruitPink;
  ctx.shadowBlur = 30;
  ctx.fillText('NEON', 0, 0);
  ctx.fillStyle = COLORS.fruitCyan;
  ctx.shadowColor = COLORS.fruitCyan;
  ctx.fillText('HARVEST', 0, 72);
  ctx.restore();
  ctx.shadowBlur = 0;

  ctx.fillStyle = COLORS.textHi;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('Catch the falling star-fruit. Dodge the glitch blocks.', w / 2, h * 0.3 + 122);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `500 16px ${FONT}`;
  ctx.fillText('Chain catches to raise your combo — up to ×8.', w / 2, h * 0.3 + 150);
  ctx.fillText('Golden fruit pays ×50 · a heart gives a life back.', w / 2, h * 0.3 + 174);
  ctx.fillText('Every 15 catches the sky speeds up. Every 3rd level: FRUIT STORM.', w / 2, h * 0.3 + 198);

  ctx.fillStyle = COLORS.combo;
  ctx.font = `700 19px ${FONT}`;
  ctx.shadowColor = COLORS.combo;
  ctx.shadowBlur = 10 + Math.sin(t * 4) * 5;
  ctx.fillText('Click or press Enter to play', w / 2, h * 0.3 + 248);
  ctx.shadowBlur = 0;

  ctx.fillStyle = COLORS.textDim;
  ctx.font = `500 14px ${FONT}`;
  ctx.fillText('Move: mouse / ← → / A D · Pause: P', w / 2, h * 0.3 + 278);
  if (best > 0) {
    ctx.fillStyle = COLORS.textHi;
    ctx.font = `700 16px ${MONO}`;
    ctx.fillText(`BEST ${best}`, w / 2, h * 0.3 + 308);
  }
}

export function drawGameOver(ctx, w, h, scoring) {
  dim(ctx, w, h, 0.6);
  ctx.textAlign = 'center';
  ctx.font = `800 58px ${FONT}`;
  ctx.fillStyle = COLORS.glitch;
  ctx.shadowColor = COLORS.glitch;
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', w / 2, h * 0.34);
  ctx.shadowBlur = 0;

  ctx.fillStyle = COLORS.textDim;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('FINAL SCORE', w / 2, h * 0.34 + 44);
  ctx.fillStyle = COLORS.textHi;
  ctx.font = `800 46px ${MONO}`;
  ctx.shadowColor = COLORS.fruitCyan;
  ctx.shadowBlur = 14;
  ctx.fillText(String(scoring.score), w / 2, h * 0.34 + 94);
  ctx.shadowBlur = 0;

  ctx.font = `600 18px ${FONT}`;
  ctx.fillStyle = COLORS.textHi;
  ctx.fillText(`Level reached: ${scoring.level} · Fruit caught: ${scoring.catches}`, w / 2, h * 0.34 + 134);
  ctx.fillStyle = COLORS.combo;
  ctx.font = `700 18px ${MONO}`;
  ctx.fillText(`BEST ${scoring.best}`, w / 2, h * 0.34 + 164);

  ctx.fillStyle = COLORS.textHi;
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('Press Enter or click to play again', w / 2, h * 0.34 + 214);
}

export function drawPaused(ctx, w, h) {
  dim(ctx, w, h, 0.55);
  ctx.textAlign = 'center';
  ctx.font = `800 46px ${FONT}`;
  ctx.fillStyle = COLORS.textHi;
  ctx.shadowColor = COLORS.fruitCyan;
  ctx.shadowBlur = 18;
  ctx.fillText('⏸ Paused', w / 2, h * 0.44);
  ctx.shadowBlur = 0;
  ctx.font = `500 16px ${FONT}`;
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('Press P to resume', w / 2, h * 0.44 + 32);
}

function dim(ctx, w, h, alpha) {
  ctx.fillStyle = `rgba(5, 2, 16, ${alpha})`;
  ctx.fillRect(0, 0, w, h);
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}
