// main.js — wiring for Neon Harvest: canvas setup, the game state, the
// frame loop, spawning, collisions, mode transitions (title / playing /
// paused / game over), banners and sounds. Every other module does one
// job; this one conducts.

import { COLORS, FALL, FLOOR_FRACTION, PLAYER, spawnIntervalForLevel } from './config.js';
import { makeRng, randRange } from './random.js';
import { Input } from './input.js';
import { createBackground, drawBackground } from './background.js';
import { spawnEntity, updateEntities, drawEntity } from './entities.js';
import { Player } from './player.js';
import { Particles, Shake } from './particles.js';
import { Scoring } from './scoring.js';
import { SoundFX } from './audio.js';
import { Floaters, drawHUD, drawBanner, drawTitle, drawGameOver, drawPaused } from './hud.js';
import { applyShotScene } from './shots.js';

// The largest physics step the game ever takes, in seconds. Frame times
// longer than this (a hidden tab, a sleeping machine, a long GC pause)
// are clamped to it, so entities move at most one small step per frame
// and can never teleport across the screen when the tab wakes up.
const MAX_DT = 1 / 20;

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  mode: 'title', // 'title' | 'playing' | 'paused' | 'over'
  w: 0,
  h: 0,
  floorY: 0,
  time: 0,
  seed,
  shotMode: Boolean(shotName),
  rng: makeRng(seed),
  bg: createBackground(seed),
  scoring: new Scoring(),
  player: null,
  entities: [],
  particles: null,
  floaters: new Floaters(),
  shake: null,
  sfx: new SoundFX(),
  spawnT: 0.5,
  banner: null,
  flashT: 0,
};
game.particles = new Particles(game.rng);
game.shake = new Shake(game.rng);
game.player = new Player(0, 0);

const input = new Input(canvas);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const oldW = game.w || window.innerWidth;
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  game.w = canvas.width;
  game.h = canvas.height;
  game.floorY = Math.round(game.h * FLOOR_FRACTION);
  // Keep the basket at the same relative spot across resizes.
  game.player.x = game.player.x * (game.w / oldW);
  game.player.floorY = game.floorY;
}
window.addEventListener('resize', resize);
resize();

function resetRun() {
  game.scoring.reset();
  game.entities.length = 0;
  game.particles.clear();
  game.floaters.clear();
  game.player.reset(game.w, game.floorY);
  game.spawnT = 0.45;
  game.banner = null;
  game.flashT = 0;
}

function startGame() {
  game.sfx.ensure();
  resetRun();
  game.mode = 'playing';
}

function setBanner(text, sub, dur) {
  game.banner = { text, sub, t: 0, dur };
}

function processEvents(events) {
  for (const ev of events) {
    if (ev === 'levelup') {
      setBanner(`LEVEL ${game.scoring.level}`, 'The sky speeds up…', 1.4);
      game.sfx.levelUp();
    } else if (ev === 'stormstart') {
      setBanner('FRUIT STORM!', 'Catch everything — no glitch blocks!', 1.8);
      game.sfx.storm();
    } else if (ev === 'gameover') {
      game.mode = 'over';
      game.sfx.gameOver();
    }
  }
}

function updatePlaying(dt) {
  const s = game.scoring;

  game.player.update(dt, input, game.w, game.floorY, game.time);

  // Spawning.
  game.spawnT -= dt;
  if (game.spawnT <= 0) {
    game.entities.push(spawnEntity(game.rng, game.w, s.level, s.storming));
    const base = s.storming ? FALL.stormSpawn : spawnIntervalForLevel(s.level);
    game.spawnT = base * randRange(game.rng, 0.72, 1.28);
  }

  updateEntities(game.entities, dt, game.floorY, game.time);

  // Collisions with the basket, then landings.
  const zone = game.player.catchZone();
  for (const e of game.entities) {
    if (e.dead || e.landed) continue;
    const overBasket = Math.abs(e.x - zone.x) <= zone.halfW + e.r * 0.35;
    const inBand = e.y + e.r * 0.4 >= zone.top && e.y - e.r * 0.4 <= zone.bottom;
    if (overBasket && inBand) {
      resolveCatch(e);
    }
  }
  for (const e of game.entities) {
    if (!e.dead && e.landed) {
      resolveLanding(e);
      e.dead = true;
    }
  }
  game.entities = game.entities.filter((e) => !e.dead);

  processEvents(s.update(dt));

  if (game.banner) {
    game.banner.t += dt;
    if (game.banner.t >= game.banner.dur) game.banner = null;
  }
  if (game.flashT > 0) game.flashT -= dt;
}

function resolveCatch(e) {
  const s = game.scoring;
  if (e.kind === 'glitch') {
    if (game.player.invulnT > 0) return; // passes through while blinking
    e.dead = true;
    const events = s.onHit();
    game.sfx.hit();
    game.shake.add(0.55);
    game.flashT = 0.35;
    game.player.invulnT = PLAYER.invulnTime;
    game.particles.burst(e.x, e.y, COLORS.glitch, 18, 300);
    game.floaters.add(e.x, e.y - 26, 'OUCH!', COLORS.glitch);
    processEvents(events);
    return;
  }

  e.dead = true;
  if (e.kind === 'heart') {
    s.onHeart();
    game.sfx.heart();
    game.particles.burst(e.x, e.y, COLORS.heart, 14, 240);
    game.floaters.add(e.x, e.y - 26, '+1 LIFE', COLORS.heart);
    return;
  }

  // starfruit or golden
  const { points, events } = s.onCatch(e.kind);
  if (e.kind === 'golden') game.sfx.golden();
  else game.sfx.catchBlip(s.multiplier);
  const color = e.kind === 'golden' ? COLORS.fruitGold : e.color;
  game.particles.burst(e.x, e.y, color, e.kind === 'golden' ? 22 : 14, 270);
  game.particles.ring(game.player.x, game.player.y, color);
  game.floaters.add(e.x, e.y - 26, `+${points}`, color);
  processEvents(events);
}

function resolveLanding(e) {
  if (e.kind === 'starfruit' || e.kind === 'golden') {
    game.scoring.onMiss();
    game.sfx.miss();
    const color = e.kind === 'golden' ? COLORS.fruitGold : e.color;
    game.particles.splash(e.x, game.floorY, color);
  } else if (e.kind === 'glitch') {
    game.particles.splash(e.x, game.floorY, '#5a5470');
  } else if (e.kind === 'heart') {
    game.particles.splash(e.x, game.floorY, COLORS.heart);
  }
}

function draw() {
  const { w, h } = game;
  ctx.save();
  const off = game.shake.offset();
  ctx.translate(off.x, off.y);

  drawBackground(ctx, game.bg, w, h, game.time);
  for (const e of game.entities) drawEntity(ctx, e, game.time);
  game.player.draw(ctx, game.time);
  game.particles.draw(ctx);

  // Red flash on a hit.
  if (game.flashT > 0) {
    ctx.fillStyle = `rgba(255, 40, 70, ${(game.flashT * 0.45).toFixed(3)})`;
    ctx.fillRect(-off.x, -off.y, w, h);
  }
  ctx.restore();

  game.floaters.draw(ctx);

  if (game.mode === 'playing' || game.mode === 'paused') {
    drawHUD(ctx, game.scoring, w);
  }
  if (game.banner && game.mode === 'playing') {
    const b = game.banner;
    const alpha = Math.min(1, b.t / 0.16, (b.dur - b.t) / 0.3);
    drawBanner(ctx, w, h, b.text, b.sub, alpha);
  }
  if (game.mode === 'title') {
    drawTitle(ctx, w, h, game.time, game.scoring.best);
  } else if (game.mode === 'over') {
    drawGameOver(ctx, w, h, game.scoring);
  } else if (game.mode === 'paused') {
    drawPaused(ctx, w, h);
  }
}

// Screenshot staging: freeze input, stage the scene, keep only the
// ambient animation (background, glow, particles) running.
if (game.shotMode) {
  applyShotScene(shotName, game);
}

window.addEventListener('blur', () => {
  if (game.mode === 'playing' && !game.shotMode) game.mode = 'paused';
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = (now - last) / 1000;
  last = now;
  // Timing guard: clamp the frame delta into [0, MAX_DT]. However long
  // the gap since the last frame was, the world advances by at most one
  // bounded step, so falling fruit keep their spacing and the basket
  // never jumps.
  const dt = Math.min(Math.max(rawDt, 0), MAX_DT);
  game.time += dt;

  if (game.shotMode) {
    game.particles.update(dt);
    game.floaters.update(dt);
    draw();
    input.endFrame();
    return;
  }

  if (game.mode === 'title') {
    if (input.consumePress('Enter') || input.consumeClick()) startGame();
  } else if (game.mode === 'over') {
    if (input.consumePress('Enter') || input.consumeClick()) startGame();
  } else if (game.mode === 'playing') {
    if (input.consumePress('KeyP')) {
      game.mode = 'paused';
    } else {
      updatePlaying(dt);
    }
  } else if (game.mode === 'paused') {
    if (input.consumePress('KeyP')) game.mode = 'playing';
  }

  if (game.mode !== 'paused') {
    game.particles.update(dt);
    game.floaters.update(dt);
  }
  game.shake.update(dt);
  draw();
  input.endFrame();
}
requestAnimationFrame(frame);
