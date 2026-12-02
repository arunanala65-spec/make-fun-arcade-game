// Ember Lantern tuning: every number, colour and name in one place.
// The arena is a fixed 1280x720 logical field; the renderer scales it to the window.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 26,
  speed: 330,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 0.9,
  fireInterval: 0.14,
  bulletSpeed: 720,
  bulletRadius: 6,
  invulnerable: 1.6,
  lives: 3,
};

export const ENEMY = {
  chaser: { radius: 30, speed: 118, hp: 2, score: 100, color: '#ff5a3c' },
  dasher: { radius: 24, speed: 96, dashSpeed: 430, hp: 1, score: 150, color: '#ff2e88' },
  spitter: { radius: 32, speed: 74, hp: 3, score: 200, color: '#ffb02e' },
  tank: { radius: 48, speed: 52, hp: 10, score: 400, color: '#c94bff' },
  boss: { radius: 92, speed: 44, hp: 65, score: 5000, color: '#ff2244' },
};

export const WAVE = {
  baseCount: 6,
  perWave: 3,
  spawnInterval: 0.85,
  minInterval: 0.3,
  bossEvery: 5,
  clearBonus: 500,
};

export const SCORE = {
  shard: 50,
  graze: 25,
  comboWindow: 2.4,
  comboStep: 0.5,
  comboMax: 8,
  grazeRange: 64,
};

export const POWERUP = {
  dropChance: 0.16,
  life: 9,
  tripleTime: 10,
  rapidTime: 8,
  shieldTime: 12,
};

export const PALETTE = {
  deep: '#070b18',
  reef: '#0d1b33',
  reefLine: '#16305c',
  lantern: '#ffd94d',
  lanternCore: '#fff3b0',
  bullet: '#7df9ff',
  shard: '#ffe45e',
  text: '#f4f7ff',
  muted: '#93a5c8',
  danger: '#ff3355',
  good: '#3dff9e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'ember-lantern.best';
export const TITLE = 'EMBER LANTERN';
export const SUBTITLE = 'REEF DEFENSE';
