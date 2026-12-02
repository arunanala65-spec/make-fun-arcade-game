// Boot: fixed-step loop, screen flow (title, play, pause, game over), sound hooks.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { draw, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_DASH, EVENT_HIT, EVENT_HURT, EVENT_OVER, EVENT_PICKUP, EVENT_POP, EVENT_SHOOT, EVENT_WAVE, makeWorld } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = Math.floor(FIELD.width * scale) + 'px';
  canvas.style.height = Math.floor(FIELD.height * scale) + 'px';
  canvas.style.left = Math.floor((window.innerWidth - FIELD.width * scale) / 2) + 'px';
  canvas.style.top = Math.floor((window.innerHeight - FIELD.height * scale) / 2) + 'px';
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7) || 7;
const world = makeWorld(seed);
const audio = makeAudio();
const input = makeInput(canvas, FIELD);
function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}
let best = readBest();
canvas.addEventListener('pointerdown', () => audio.unlock());
let screen = SCREEN_TITLE;
let announced = '';

function announce(message) {
  if (message !== announced) {
    announced = message;
    status.textContent = message;
  }
}

function saveBest() {
  if (world.state.score > best) {
    best = world.state.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Storage off: best lasts this visit only.
    }
  }
}

function playEvents(events) {
  if (events & EVENT_SHOOT) audio.shoot();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_POP) audio.pop();
  if (events & EVENT_PICKUP) audio.pickup();
  if (events & EVENT_DASH) audio.dash();
  if (events & EVENT_HURT) audio.hurt();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_OVER) audio.over();
}

const shotName = params.get('shot');
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = Math.max(best, staged.best);
  let painted = 0;
  function paintShot() {
    draw(ctx, world.state, screen, best);
    painted += 1;
    if (painted < 3) window.requestAnimationFrame(paintShot);
    else window.__emberLanternReady = true;
  }
  window.requestAnimationFrame(paintShot);
} else {
  world.reset();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSE;
      announce('Paused.');
    }
  });
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    accumulator += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const sampled = input.sample();
      if (screen === SCREEN_TITLE) {
        world.step(STEP, sampled, true);
        if (sampled.startPressed) {
          audio.unlock();
          world.reset();
          screen = SCREEN_PLAY;
          announce('Wave 1. Defend the reef.');
        }
      } else if (screen === SCREEN_PLAY) {
        const events = world.step(STEP, sampled, false);
        playEvents(events);
        if (sampled.pausePressed) screen = SCREEN_PAUSE;
        if (!world.state.player.alive) {
          saveBest();
          screen = SCREEN_OVER;
          announce('Game over. Final score ' + world.state.score + '. Press Enter to restart.');
        }
      } else if (screen === SCREEN_PAUSE) {
        if (sampled.pausePressed) screen = SCREEN_PLAY;
        if (sampled.startPressed) {
          world.reset();
          screen = SCREEN_PLAY;
        }
      } else if (screen === SCREEN_OVER) {
        if (sampled.startPressed) {
          world.reset();
          screen = SCREEN_PLAY;
          announce('Wave 1. Defend the reef.');
        }
      }
      input.consume();
    }
    draw(ctx, world.state, screen, best);
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
}
