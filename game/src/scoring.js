// scoring.js — the run's numbers: score, the combo multiplier and its
// timer, lives, level progression and Fruit Storm scheduling.
// update() and the on* handlers return event strings the main loop turns
// into banners and sounds: 'levelup', 'stormstart', 'stormend', 'gameover'.

import { SCORE, LEVELS } from './config.js';

const BEST_KEY = 'neon-harvest-best';

export class Scoring {
  constructor() {
    this.best = loadBest();
    this.reset();
  }

  reset() {
    this.score = 0;
    this.streak = 0; // consecutive catches without a miss or hit
    this.comboT = 0; // seconds left on the combo timer
    this.lives = SCORE.startLives;
    this.catches = 0;
    this.level = 1;
    this.stormT = 0; // seconds left in the current Fruit Storm
    this.stormedForLevel = 0; // last level that already had its storm
    this.over = false;
  }

  get multiplier() {
    return Math.min(SCORE.maxMultiplier, 1 + Math.floor(this.streak / SCORE.catchesPerStep));
  }

  get comboFraction() {
    return this.comboT > 0 ? this.comboT / SCORE.comboWindow : 0;
  }

  get storming() {
    return this.stormT > 0;
  }

  // A star-fruit was caught. Returns the points awarded.
  onCatch(kind) {
    const events = [];
    this.streak += 1;
    this.catches += 1;
    this.comboT = SCORE.comboWindow;
    const base = kind === 'golden' ? SCORE.goldenPoints : SCORE.fruitPoints;
    const points = base * this.multiplier;
    this.score += points;

    const newLevel = 1 + Math.floor(this.catches / LEVELS.catchesPerLevel);
    if (newLevel > this.level) {
      this.level = newLevel;
      events.push('levelup');
      if (this.level % LEVELS.stormEvery === 0 && this.stormedForLevel !== this.level) {
        this.stormedForLevel = this.level;
        this.stormT = LEVELS.stormDuration;
        events.push('stormstart');
      }
    }
    return { points, events };
  }

  // A heart drop was caught.
  onHeart() {
    this.lives = Math.min(SCORE.maxLives, this.lives + 1);
    this.comboT = SCORE.comboWindow;
  }

  // A fruit hit the ground: the combo dies, nothing else does.
  onMiss() {
    this.streak = 0;
    this.comboT = 0;
  }

  // A glitch block hit the basket.
  onHit() {
    const events = [];
    this.streak = 0;
    this.comboT = 0;
    this.lives -= 1;
    if (this.lives <= 0) {
      this.lives = 0;
      this.over = true;
      if (this.score > this.best) {
        this.best = this.score;
        saveBest(this.best);
      }
      events.push('gameover');
    }
    return events;
  }

  update(dt) {
    const events = [];
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) {
        this.comboT = 0;
        this.streak = 0;
      }
    }
    if (this.stormT > 0) {
      this.stormT -= dt;
      if (this.stormT <= 0) {
        this.stormT = 0;
        events.push('stormend');
      }
    }
    return events;
  }
}

function loadBest() {
  try {
    const v = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  } catch {
    return 0;
  }
}

function saveBest(v) {
  try {
    localStorage.setItem(BEST_KEY, String(v));
  } catch {
    // Storage can be unavailable (private mode, file://); the in-memory
    // best still works for the session.
  }
}
