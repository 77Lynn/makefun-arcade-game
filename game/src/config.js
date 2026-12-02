// config.js — every tuning constant for Neon Harvest in one place:
// speeds, spawn rates, combo rules, the level curve and the palette.

export const COLORS = {
  skyTop: '#0b0620',
  skyMid: '#1c0b3d',
  skyLow: '#3d1158',
  sunCore: '#ffd319',
  sunEdge: '#ff2975',
  gridLine: '#ff2975',
  gridGlow: 'rgba(255, 41, 117, 0.35)',
  skyline: '#12082b',
  skylineFar: '#1d0d42',
  star: '#cfd8ff',
  fruitPink: '#ff5da2',
  fruitCyan: '#37e6ff',
  fruitLime: '#b6ff4d',
  fruitGold: '#ffd319',
  glitch: '#ff3355',
  glitchDark: '#8f1030',
  heart: '#ff4d6d',
  basket: '#37e6ff',
  basketRim: '#ff5da2',
  textHi: '#ffffff',
  textDim: '#b9a8e8',
  combo: '#ffd319',
};

// The floor (top of the synthwave grid) sits this fraction down the screen.
export const FLOOR_FRACTION = 0.8;

// Player basket.
export const PLAYER = {
  width: 124,
  height: 30,
  rimHeight: 14,
  keySpeed: 760, // px per second on keyboard
  mouseFollow: 14, // exponential follow rate toward the pointer
  maxTilt: 0.28, // radians at full speed
  invulnTime: 1.4, // seconds of blink after a hit
};

// Falling objects.
export const FALL = {
  radius: 17,
  baseSpeed: 265, // px per second at level 1
  speedPerLevel: 26, // added per level
  maxSpeed: 640,
  baseSpawn: 0.92, // seconds between spawns at level 1
  spawnPerLevel: 0.055, // subtracted per level
  minSpawn: 0.34,
  stormSpawn: 0.16, // seconds between spawns during a Fruit Storm
  goldenChance: 0.055,
  heartChance: 0.02,
  glitchBase: 0.16, // share of spawns that are glitch blocks at level 1
  glitchPerLevel: 0.02,
  glitchMax: 0.42,
};

// Scoring and combo.
export const SCORE = {
  fruitPoints: 10,
  goldenPoints: 50,
  comboWindow: 2.6, // seconds before the combo timer runs out
  catchesPerStep: 2, // catches needed to raise the multiplier by 1
  maxMultiplier: 8,
  startLives: 3,
  maxLives: 3,
};

// Levels and the Fruit Storm.
export const LEVELS = {
  catchesPerLevel: 15,
  stormEvery: 3, // every Nth level opens a Fruit Storm
  stormDuration: 5, // seconds
};

// Level curve helpers (kept here so every module reads the same numbers).
export function fallSpeedForLevel(level) {
  return Math.min(FALL.maxSpeed, FALL.baseSpeed + (level - 1) * FALL.speedPerLevel);
}

export function spawnIntervalForLevel(level) {
  return Math.max(FALL.minSpawn, FALL.baseSpawn - (level - 1) * FALL.spawnPerLevel);
}

export function glitchChanceForLevel(level) {
  return Math.min(FALL.glitchMax, FALL.glitchBase + (level - 1) * FALL.glitchPerLevel);
}
