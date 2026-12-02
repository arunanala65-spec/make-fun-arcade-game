// Screenshot scenes behind ?shot=cover|title|wave|over. Each scene plays the real
// rules forward with an autopilot lantern, so every frame is a true render of the game.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function autopilot(state, reckless) {
  const player = state.player;
  let nearest = null;
  let nearestDistance = Infinity;
  for (const enemy of state.enemies) {
    const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = enemy;
    }
  }
  let moveX = 0;
  let moveY = 0;
  if (nearest) {
    const awayX = player.x - nearest.x;
    const awayY = player.y - nearest.y;
    const length = Math.hypot(awayX, awayY) || 1;
    const orbit = reckless ? 0.25 : 0.9;
    const flee = reckless ? 0.3 : nearestDistance < 260 ? 1.6 : 0.7;
    moveX = (awayX / length) * flee + (-awayY / length) * orbit;
    moveY = (awayY / length) * flee + (awayX / length) * orbit;
    for (const enemy of state.enemies) {
      const d = Math.hypot(enemy.x - player.x, enemy.y - player.y) || 1;
      if (d < 240) {
        moveX += ((player.x - enemy.x) / d) * (reckless ? 0.1 : 0.8);
        moveY += ((player.y - enemy.y) / d) * (reckless ? 0.1 : 0.8);
      }
    }
    for (const shot of state.enemyShots) {
      const d = Math.hypot(shot.x - player.x, shot.y - player.y) || 1;
      if (d < 150) {
        moveX += (-shot.vy / 260) * 1.2;
        moveY += (shot.vx / 260) * 1.2;
      }
    }
  }
  if (player.x < 260) moveX += 1.6;
  if (player.x > FIELD.width - 260) moveX -= 1.6;
  if (player.y < 260) moveY += 1.6;
  if (player.y > FIELD.height - 260) moveY -= 1.6;
  moveX += (FIELD.width / 2 - player.x) / FIELD.width * 0.5;
  moveY += (FIELD.height / 2 - player.y) / FIELD.height * 0.5;
  const length = Math.hypot(moveX, moveY) || 1;
  return {
    moveX: moveX / length,
    moveY: moveY / length,
    aimX: nearest ? nearest.x + nearest.vx * 0.12 : player.x,
    aimY: nearest ? nearest.y + nearest.vy * 0.12 : player.y - 160,
    firing: true,
    dashPressed: nearestDistance < 150 && !reckless,
    startPressed: false,
    pausePressed: false,
  };
}

function playSeconds(world, seconds, reckless) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world.state, reckless), false);
    if (events & EVENT_OVER) break;
  }
  for (const enemy of world.state.enemies) enemy.flash = 0;
  world.state.player.invulnerable = Math.max(world.state.player.invulnerable, 0);
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    for (let i = 0; i < 4 / STEP; i += 1) {
      world.step(STEP, autopilot(world.state, false), true);
    }
    world.state.score = 0;
    world.state.flash = 0;
    world.state.shake = 0;
    if (Math.floor(world.state.time * 2) % 2 !== 0) world.state.time += 0.5;
    return { screen: SCREEN_TITLE, best: 48250 };
  }
  if (name === 'cover') {
    playSeconds(world, 14, false);
    if (world.state.player.alive) {
      world.state.enemies.length = 0;
      world.state.toSpawn = 0;
      world.startWave(5);
      for (let i = 0; i < 30 / STEP; i += 1) {
        const events = world.step(STEP, autopilot(world.state, false), false);
        if (events & EVENT_OVER) break;
        const boss = world.state.enemies.find((enemy) => enemy.kind === 'boss');
        if (boss && boss.hp < boss.maxHp * 0.65 && world.state.enemies.length >= 3
          && boss.x > 140 && boss.x < FIELD.width - 140 && boss.y > 180 && boss.y < FIELD.height - 140) break;
      }
      for (const enemy of world.state.enemies) enemy.flash = 0;
    }
    world.state.flash = 0;
    world.state.shake = 0;
    return { screen: world.state.player.alive ? SCREEN_PLAY : SCREEN_OVER, best: 48250 };
  }
  if (name === 'wave') {
    playSeconds(world, 16, false);
    if (world.state.player.alive) {
      world.state.enemies.length = 0;
      world.state.toSpawn = 0;
      world.startWave(12);
      world.state.player.triple = 9;
      playSeconds(world, 12, false);
    }
    world.state.flash = 0;
    world.state.shake = 0;
    return { screen: world.state.player.alive ? SCREEN_PLAY : SCREEN_OVER, best: 48250 };
  }
  playSeconds(world, 420, true);
  world.state.flash = 0;
  world.state.shake = 0;
  return { screen: SCREEN_OVER, best: 48250 };
}
