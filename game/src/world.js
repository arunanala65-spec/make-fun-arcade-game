// The reef simulation: player lantern, ember crabs, bullets, shards and waves.
// Pure fixed-step logic with no DOM access, so screenshot scenes can replay it headlessly.

import { ENEMY, FIELD, PLAYER, POWERUP, SCORE, WAVE } from './config.js';
import { makeRandom, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_SHOOT = 1;
export const EVENT_POP = 2;
export const EVENT_HURT = 4;
export const EVENT_PICKUP = 8;
export const EVENT_WAVE = 16;
export const EVENT_OVER = 32;
export const EVENT_DASH = 64;
export const EVENT_HIT = 128;

const DEATH_CAUSES = {
  chaser: 'PINCHED BY AN EMBER CRAB',
  dasher: 'RAMMED BY A DASHER',
  spitter: 'SCORCHED BY SPITTER FIRE',
  tank: 'CRUSHED BY A REEF TANK',
  boss: 'CRUSHED BY THE BOSS CLAW',
  bullet: 'SCORCHED BY SPITTER FIRE',
};

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function makeWorld(seed) {
  const random = makeRandom(seed);
  const state = {
    time: 0,
    score: 0,
    lives: PLAYER.lives,
    credits: 1,
    wave: 0,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    grazes: 0,
    shards: 0,
    deathCause: '',
    shake: 0,
    flash: 0,
    waveBanner: 0,
    player: {
      x: FIELD.width / 2,
      y: FIELD.height / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fireTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      invulnerable: 0,
      triple: 0,
      rapid: 0,
      shield: 0,
      alive: true,
    },
    enemies: [],
    bullets: [],
    enemyShots: [],
    pickups: [],
    particles: [],
    floaters: [],
    toSpawn: 0,
    spawnTimer: 0,
    bossAlive: false,
  };

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const velocity = range(random, speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: range(random, 0.25, 0.7),
        maxLife: 0.7,
        color,
        size: range(random, 2, 6),
      });
    }
  }

  function floater(x, y, text, color, size) {
    state.floaters.push({ x, y, text, color, size: size || 22, life: 1.1 });
  }

  function addScore(base, x, y, label) {
    const gained = Math.round(base * state.combo);
    state.score += gained;
    if (label) floater(x, y, label + ' +' + gained, '#ffe45e', 24);
    return gained;
  }

  function spawnEnemy(kind) {
    const spec = ENEMY[kind];
    const side = Math.floor(random() * 4);
    let x = 0;
    let y = 0;
    if (side === 0) { x = range(random, 0, FIELD.width); y = -spec.radius - 10; }
    if (side === 1) { x = FIELD.width + spec.radius + 10; y = range(random, 0, FIELD.height); }
    if (side === 2) { x = range(random, 0, FIELD.width); y = FIELD.height + spec.radius + 10; }
    if (side === 3) { x = -spec.radius - 10; y = range(random, 0, FIELD.height); }
    const hpScale = 1 + Math.floor(state.wave / 6);
    state.enemies.push({
      kind, x, y, vx: 0, vy: 0,
      radius: spec.radius,
      hp: spec.hp * (kind === 'boss' ? 1 : hpScale),
      maxHp: spec.hp * (kind === 'boss' ? 1 : hpScale),
      speed: spec.speed * range(random, 0.85, 1.15) * (1 + state.wave * 0.02),
      phase: random() * Math.PI * 2,
      shootTimer: range(random, 1.2, 2.6),
      dashTimer: range(random, 0.8, 1.8),
      dashing: 0,
      flash: 0,
      grazed: false,
    });
    if (kind === 'boss') state.bossAlive = true;
  }

  function startWave(wave) {
    state.wave = wave;
    state.waveBanner = 2.2;
    if (wave % WAVE.bossEvery === 0) {
      state.toSpawn = 0;
      spawnEnemy('boss');
      for (let i = 0; i < 4; i += 1) spawnEnemy('chaser');
    } else {
      state.toSpawn = WAVE.baseCount + WAVE.perWave * (wave - 1);
    }
    state.spawnTimer = 0.4;
  }

  function waveKind() {
    const roll = random();
    if (state.wave >= 4 && roll < 0.12) return 'tank';
    if (state.wave >= 3 && roll < 0.34) return 'spitter';
    if (state.wave >= 2 && roll < 0.58) return 'dasher';
    return 'chaser';
  }

  function hurtPlayer(causeKind) {
    const player = state.player;
    if (player.invulnerable > 0 || player.dashTimer > 0 || !player.alive) return EVENT_NONE;
    if (player.shield > 0) {
      player.shield = 0;
      player.invulnerable = 1.2;
      burst(player.x, player.y, '#3dff9e', 22, 260);
      floater(player.x, player.y - 44, 'SHIELD DOWN', '#3dff9e', 26);
      return EVENT_HURT;
    }
    state.lives -= 1;
    state.combo = 1;
    state.comboTimer = 0;
    state.shake = 14;
    state.flash = 0.35;
    burst(player.x, player.y, '#ffd94d', 34, 340);
    if (state.lives <= 0) {
      player.alive = false;
      state.deathCause = DEATH_CAUSES[causeKind] || DEATH_CAUSES.chaser;
      return EVENT_OVER | EVENT_HURT;
    }
    player.invulnerable = PLAYER.invulnerable;
    floater(player.x, player.y - 48, 'LANTERN CRACKED', '#ff3355', 28);
    return EVENT_HURT;
  }

  function killEnemy(enemy) {
    state.kills += 1;
    state.combo = Math.min(SCORE.comboMax, state.combo + SCORE.comboStep);
    state.comboTimer = SCORE.comboWindow;
    addScore(ENEMY[enemy.kind].score, enemy.x, enemy.y - enemy.radius, enemy.kind === 'boss' ? 'BOSS DOWN' : 'POP');
    burst(enemy.x, enemy.y, ENEMY[enemy.kind].color, enemy.kind === 'boss' ? 90 : 24, enemy.kind === 'boss' ? 420 : 280);
    state.shake = Math.max(state.shake, enemy.kind === 'boss' ? 18 : 5);
    if (enemy.kind === 'boss') state.bossAlive = false;
    if (random() < 0.55) {
      state.pickups.push({ kind: 'shard', x: enemy.x, y: enemy.y, vx: range(random, -60, 60), vy: range(random, -60, 60), life: 8, radius: 13 });
    }
    if (random() < POWERUP.dropChance) {
      state.pickups.push({ kind: pick(random, ['triple', 'rapid', 'shield']), x: enemy.x, y: enemy.y, vx: range(random, -40, 40), vy: range(random, -40, 40), life: POWERUP.life, radius: 18 });
    }
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.lives = PLAYER.lives;
    state.credits = 1;
    state.combo = 1;
    state.comboTimer = 0;
    state.kills = 0;
    state.grazes = 0;
    state.shards = 0;
    state.deathCause = '';
    state.shake = 0;
    state.flash = 0;
    state.enemies.length = 0;
    state.bullets.length = 0;
    state.enemyShots.length = 0;
    state.pickups.length = 0;
    state.particles.length = 0;
    state.floaters.length = 0;
    const player = state.player;
    player.x = FIELD.width / 2;
    player.y = FIELD.height / 2;
    player.vx = 0;
    player.vy = 0;
    player.fireTimer = 0;
    player.dashTimer = 0;
    player.dashCooldown = 0;
    player.invulnerable = 0;
    player.triple = 0;
    player.rapid = 0;
    player.shield = 0;
    player.alive = true;
    startWave(1);
  }

  function step(dt, input, attract) {
    let events = EVENT_NONE;
    state.time += dt;
    const player = state.player;
    state.shake = Math.max(0, state.shake - dt * 40);
    state.flash = Math.max(0, state.flash - dt);
    state.waveBanner = Math.max(0, state.waveBanner - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    if (player.alive && !attract) {
      const dashing = player.dashTimer > 0;
      const speed = dashing ? PLAYER.dashSpeed : PLAYER.speed;
      player.vx = input.moveX * speed;
      player.vy = input.moveY * speed;
      player.x = clamp(player.x + player.vx * dt, PLAYER.radius, FIELD.width - PLAYER.radius);
      player.y = clamp(player.y + player.vy * dt, PLAYER.radius + 56, FIELD.height - PLAYER.radius);
      player.angle = Math.atan2(input.aimY - player.y, input.aimX - player.x);
      player.dashTimer = Math.max(0, player.dashTimer - dt);
      player.dashCooldown = Math.max(0, player.dashCooldown - dt);
      player.invulnerable = Math.max(0, player.invulnerable - dt);
      player.triple = Math.max(0, player.triple - dt);
      player.rapid = Math.max(0, player.rapid - dt);
      player.shield = Math.max(0, player.shield - dt);
      if (input.dashPressed && player.dashCooldown <= 0 && (input.moveX !== 0 || input.moveY !== 0)) {
        player.dashTimer = PLAYER.dashTime;
        player.dashCooldown = PLAYER.dashCooldown;
        burst(player.x, player.y, '#7df9ff', 12, 180);
        events |= EVENT_DASH;
      }
      player.fireTimer -= dt;
      if (input.firing && player.fireTimer <= 0) {
        player.fireTimer = player.rapid > 0 ? PLAYER.fireInterval * 0.45 : PLAYER.fireInterval;
        const angles = player.triple > 0 ? [-0.16, 0, 0.16] : [0];
        for (const offset of angles) {
          const angle = player.angle + offset;
          state.bullets.push({
            x: player.x + Math.cos(angle) * (PLAYER.radius + 6),
            y: player.y + Math.sin(angle) * (PLAYER.radius + 6),
            vx: Math.cos(angle) * PLAYER.bulletSpeed,
            vy: Math.sin(angle) * PLAYER.bulletSpeed,
            life: 1.1,
          });
        }
        events |= EVENT_SHOOT;
      }
    }

    if (state.toSpawn > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        state.spawnTimer = Math.max(WAVE.minInterval, WAVE.spawnInterval - state.wave * 0.05);
        state.toSpawn -= 1;
        spawnEnemy(waveKind());
      }
    }

    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = state.bullets[i];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (bullet.life <= 0 || bullet.x < -20 || bullet.x > FIELD.width + 20 || bullet.y < -20 || bullet.y > FIELD.height + 20) {
        state.bullets.splice(i, 1);
      }
    }

    for (let i = state.enemyShots.length - 1; i >= 0; i -= 1) {
      const shot = state.enemyShots[i];
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.life -= dt;
      if (shot.life <= 0 || shot.x < -24 || shot.x > FIELD.width + 24 || shot.y < -24 || shot.y > FIELD.height + 24) {
        state.enemyShots.splice(i, 1);
        continue;
      }
      if (player.alive && !attract && Math.hypot(shot.x - player.x, shot.y - player.y) < shot.radius + PLAYER.radius) {
        state.enemyShots.splice(i, 1);
        events |= hurtPlayer('bullet');
      }
    }

    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = state.enemies[i];
      enemy.flash = Math.max(0, enemy.flash - dt);
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy) || 1;
      const ux = dx / distance;
      const uy = dy / distance;
      if (enemy.kind === 'dasher') {
        enemy.dashTimer -= dt;
        if (enemy.dashing > 0) {
          enemy.dashing -= dt;
        } else if (enemy.dashTimer <= 0 && distance < 420) {
          enemy.dashing = 0.42;
          enemy.dashTimer = range(random, 1.4, 2.4);
          enemy.vx = ux * ENEMY.dasher.dashSpeed;
          enemy.vy = uy * ENEMY.dasher.dashSpeed;
        } else {
          enemy.vx = ux * enemy.speed;
          enemy.vy = uy * enemy.speed;
        }
      } else if (enemy.kind === 'spitter') {
        const keep = distance > 300 ? 1 : distance < 220 ? -0.6 : 0;
        enemy.vx = ux * enemy.speed * keep + Math.cos(state.time * 1.3 + enemy.phase) * 36;
        enemy.vy = uy * enemy.speed * keep + Math.sin(state.time * 1.1 + enemy.phase) * 36;
        enemy.shootTimer -= dt;
        if (enemy.shootTimer <= 0 && !attract) {
          enemy.shootTimer = range(random, 1.8, 3);
          state.enemyShots.push({ x: enemy.x, y: enemy.y, vx: ux * 260, vy: uy * 260, life: 3.4, radius: 9 });
        }
      } else if (enemy.kind === 'boss') {
        enemy.vx = ux * enemy.speed + Math.cos(state.time * 0.7 + enemy.phase) * 30;
        enemy.vy = uy * enemy.speed + Math.sin(state.time * 0.9 + enemy.phase) * 30;
        enemy.shootTimer -= dt;
        if (enemy.shootTimer <= 0 && !attract) {
          enemy.shootTimer = 1.5;
          for (let ring = 0; ring < 8; ring += 1) {
            const angle = (ring / 8) * Math.PI * 2 + state.time;
            state.enemyShots.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * 190, vy: Math.sin(angle) * 190, life: 3.6, radius: 9 });
          }
          if (state.enemies.length < 9) spawnEnemy('chaser');
        }
      } else {
        enemy.vx = ux * enemy.speed + Math.cos(state.time * 2 + enemy.phase) * 24;
        enemy.vy = uy * enemy.speed + Math.sin(state.time * 2 + enemy.phase) * 24;
      }
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;

      for (let b = state.bullets.length - 1; b >= 0; b -= 1) {
        const bullet = state.bullets[b];
        if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) < enemy.radius + PLAYER.bulletRadius) {
          state.bullets.splice(b, 1);
          enemy.hp -= 1;
          enemy.flash = 0.12;
          burst(bullet.x, bullet.y, '#7df9ff', 4, 160);
          events |= EVENT_HIT;
          if (enemy.hp <= 0) {
            killEnemy(enemy);
            state.enemies.splice(i, 1);
            events |= EVENT_POP;
            break;
          }
        }
      }
      if (enemy.hp <= 0) continue;

      if (player.alive && !attract) {
        const touch = Math.hypot(player.x - enemy.x, player.y - enemy.y);
        if (touch < enemy.radius + PLAYER.radius) {
          events |= hurtPlayer(enemy.kind);
          enemy.x -= ux * 26;
          enemy.y -= uy * 26;
        } else if (!enemy.grazed && touch < enemy.radius + SCORE.grazeRange && player.dashTimer > 0) {
          enemy.grazed = true;
          state.grazes += 1;
          addScore(SCORE.graze, player.x, player.y - 40, 'GRAZE');
        }
      }
    }

    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pickup = state.pickups[i];
      pickup.life -= dt;
      if (player.alive && !attract) {
        const magnetDistance = Math.hypot(player.x - pickup.x, player.y - pickup.y);
        if (magnetDistance < 130 && magnetDistance > 1) {
          pickup.vx += ((player.x - pickup.x) / magnetDistance) * 900 * dt;
          pickup.vy += ((player.y - pickup.y) / magnetDistance) * 900 * dt;
        }
      }
      pickup.x += pickup.vx * dt;
      pickup.y += pickup.vy * dt;
      pickup.vx *= 0.92;
      pickup.vy *= 0.92;
      if (pickup.life <= 0) {
        state.pickups.splice(i, 1);
        continue;
      }
      if (player.alive && !attract && Math.hypot(pickup.x - player.x, pickup.y - player.y) < pickup.radius + PLAYER.radius + 8) {
        state.pickups.splice(i, 1);
        events |= EVENT_PICKUP;
        if (pickup.kind === 'shard') {
          state.shards += 1;
          addScore(SCORE.shard, pickup.x, pickup.y - 16, '');
          burst(pickup.x, pickup.y, '#ffe45e', 8, 160);
        } else if (pickup.kind === 'triple') {
          player.triple = POWERUP.tripleTime;
          floater(player.x, player.y - 52, 'TRIPLE LANTERN', '#7df9ff', 30);
        } else if (pickup.kind === 'rapid') {
          player.rapid = POWERUP.rapidTime;
          floater(player.x, player.y - 52, 'RAPID FLAME', '#ffb02e', 30);
        } else {
          player.shield = POWERUP.shieldTime;
          floater(player.x, player.y - 52, 'REEF SHIELD', '#3dff9e', 30);
        }
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const particle = state.particles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt;
      if (particle.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const floaterItem = state.floaters[i];
      floaterItem.y -= dt * 46;
      floaterItem.life -= dt;
      if (floaterItem.life <= 0) state.floaters.splice(i, 1);
    }

    if (player.alive && state.toSpawn <= 0 && state.enemies.length === 0 && !state.bossAlive) {
      addScore(WAVE.clearBonus, FIELD.width / 2, FIELD.height / 2 + 60, 'WAVE CLEAR');
      startWave(state.wave + 1);
      events |= EVENT_WAVE;
    }
    return events;
  }

  return { state, step, reset, startWave, spawnEnemy };
}
