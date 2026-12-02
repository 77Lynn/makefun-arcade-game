// shots.js — deterministic screenshot scenes for the judge's contact
// sheet. With ?shot=<name>&seed=<n> the main loop freezes gameplay input
// and stages one of these scenes; only light animation (twinkle, glow,
// particles) keeps running so the render is alive but reproducible.

import { COLORS } from './config.js';
import { createEntity, FRUIT_COLORS } from './entities.js';

// Place a staged entity at a fraction of the view (fx, fy in 0..1).
function place(game, kind, fx, fy, color) {
  const e = createEntity(kind, fx * game.w, 0, game.rng);
  e.x = fx * game.w;
  e.y = fy * game.h;
  e.vy = 0;
  if (color) e.color = color;
  game.entities.push(e);
  return e;
}

export function applyShotScene(name, game) {
  const s = game.scoring;
  game.entities.length = 0;
  game.particles.clear();
  game.floaters.clear();

  switch (name) {
    case 'start': {
      game.mode = 'title';
      game.player.x = game.w * 0.5;
      place(game, 'starfruit', 0.16, 0.22, FRUIT_COLORS[0]);
      place(game, 'starfruit', 0.34, 0.48, FRUIT_COLORS[1]);
      place(game, 'starfruit', 0.55, 0.16, FRUIT_COLORS[2]);
      place(game, 'golden', 0.71, 0.4);
      place(game, 'starfruit', 0.86, 0.26, FRUIT_COLORS[1]);
      place(game, 'starfruit', 0.45, 0.66, FRUIT_COLORS[0]);
      break;
    }

    case 'play': {
      game.mode = 'playing';
      s.score = 2340;
      s.best = 5200;
      s.streak = 8; // multiplier ×5
      s.comboT = 1.7;
      s.catches = 22;
      s.level = 2;
      s.lives = 3;
      game.player.x = game.w * 0.46;
      // The catch happening right now, over the basket.
      const caught = place(game, 'starfruit', 0.46, (game.player.y - 4) / game.h, FRUIT_COLORS[0]);
      game.particles.burst(caught.x, caught.y, caught.color, 16, 280);
      game.particles.ring(game.player.x, game.player.y, caught.color);
      game.floaters.add(caught.x, caught.y - 30, '+50', caught.color);
      // Fruit and danger in the air.
      place(game, 'starfruit', 0.14, 0.2, FRUIT_COLORS[1]);
      place(game, 'starfruit', 0.3, 0.44, FRUIT_COLORS[2]);
      place(game, 'golden', 0.58, 0.13);
      place(game, 'starfruit', 0.64, 0.32, FRUIT_COLORS[0]);
      place(game, 'starfruit', 0.8, 0.52, FRUIT_COLORS[1]);
      place(game, 'starfruit', 0.91, 0.24, FRUIT_COLORS[2]);
      place(game, 'glitch', 0.7, 0.58);
      place(game, 'glitch', 0.22, 0.62);
      break;
    }

    case 'storm': {
      game.mode = 'playing';
      s.score = 5170;
      s.best = 5200;
      s.streak = 15; // multiplier ×8
      s.comboT = 2.2;
      s.catches = 38;
      s.level = 3;
      s.lives = 2;
      s.stormT = 3.4;
      s.stormedForLevel = 3;
      game.player.x = game.w * 0.52;
      game.banner = { text: 'FRUIT STORM!', sub: 'Catch everything!', t: 0.5, dur: 99 };
      // A sky full of fruit.
      const cols = 7;
      for (let i = 0; i < cols; i++) {
        const fx = 0.08 + (i / (cols - 1)) * 0.84;
        place(game, 'starfruit', fx, 0.14 + (i % 3) * 0.13, FRUIT_COLORS[i % 3]);
        place(game, 'starfruit', fx + 0.045, 0.34 + (i % 2) * 0.16, FRUIT_COLORS[(i + 1) % 3]);
      }
      place(game, 'golden', 0.3, 0.55);
      place(game, 'golden', 0.76, 0.18);
      const near = place(game, 'starfruit', 0.52, (game.player.y - 4) / game.h, FRUIT_COLORS[1]);
      game.particles.burst(near.x, near.y, near.color, 14, 260);
      break;
    }

    case 'over': {
      game.mode = 'over';
      s.score = 8640;
      s.best = 8640;
      s.catches = 63;
      s.level = 5;
      s.lives = 0;
      s.over = true;
      game.player.x = game.w * 0.3;
      place(game, 'starfruit', 0.18, 0.3, FRUIT_COLORS[1]);
      place(game, 'glitch', 0.82, 0.36);
      place(game, 'starfruit', 0.66, 0.58, FRUIT_COLORS[0]);
      place(game, 'glitch', 0.44, 0.2);
      break;
    }

    default:
      game.mode = 'title';
      break;
  }

  void COLORS;
}
