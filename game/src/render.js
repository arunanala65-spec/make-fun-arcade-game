// Canvas renderer: big readable sprites, arcade HUD with score on top,
// lives in the corner, wave number, and a game-over panel with the final score.

import { ENEMY, FIELD, FONT, PALETTE, PLAYER, SUBTITLE, TITLE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function text(ctx, value, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || 800) + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function outlinedText(ctx, value, x, y, size, fill, stroke, width) {
  ctx.font = '900 ' + size + 'px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = width || 10;
  ctx.strokeStyle = stroke;
  ctx.strokeText(value, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(value, x, y);
}

function drawReef(ctx, time) {
  ctx.fillStyle = PALETTE.deep;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const glow = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 80, FIELD.width / 2, FIELD.height / 2, 720);
  glow.addColorStop(0, '#12264d');
  glow.addColorStop(0.55, PALETTE.reef);
  glow.addColorStop(1, PALETTE.deep);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.strokeStyle = PALETTE.reefLine;
  ctx.lineWidth = 2;
  for (let x = 80; x < FIELD.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x, FIELD.height);
    ctx.stroke();
  }
  for (let y = 144; y < FIELD.height; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(125,249,255,0.5)';
  for (let i = 0; i < 26; i += 1) {
    const x = ((i * 173 + Math.sin(time * 0.4 + i) * 14) % FIELD.width + FIELD.width) % FIELD.width;
    const y = 90 + ((i * 97) % (FIELD.height - 130));
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2b5cff';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 68, FIELD.width - 8, FIELD.height - 72);
  drawCoral(ctx, 30, FIELD.height - 6, 1, time);
  drawCoral(ctx, FIELD.width - 30, FIELD.height - 6, -1, time + 2);
}

function drawCoral(ctx, x, y, flip, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.strokeStyle = 'rgba(255,90,140,0.55)';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  for (let branch = 0; branch < 4; branch += 1) {
    const sway = Math.sin(time * 1.4 + branch) * 5;
    ctx.beginPath();
    ctx.moveTo(branch * 18, 0);
    ctx.quadraticCurveTo(branch * 18 + 10 + sway, -46 - branch * 8, branch * 26 + sway, -84 - branch * 14);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(61,255,158,0.4)';
  ctx.lineWidth = 9;
  for (let weed = 0; weed < 3; weed += 1) {
    const sway = Math.sin(time * 1.8 + weed * 2) * 9;
    ctx.beginPath();
    ctx.moveTo(90 + weed * 16, 0);
    ctx.quadraticCurveTo(90 + weed * 16 + sway, -40, 90 + weed * 16 + sway * 1.6, -78 - weed * 12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrab(ctx, enemy, time) {
  const spec = ENEMY[enemy.kind];
  const wobble = Math.sin(time * 6 + enemy.phase) * 4;
  ctx.save();
  ctx.translate(enemy.x, enemy.y + wobble * 0.3);
  ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : spec.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, enemy.radius, enemy.radius * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, enemy.radius * 0.16, enemy.radius * 0.72, enemy.radius * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = enemy.flash > 0 ? '#ffffff' : spec.color;
  ctx.lineWidth = Math.max(5, enemy.radius * 0.16);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let leg = 0; leg < 3; leg += 1) {
      const lift = Math.sin(time * 9 + enemy.phase + leg * 1.3) * enemy.radius * 0.16;
      ctx.beginPath();
      ctx.moveTo(side * enemy.radius * 0.7, enemy.radius * 0.2 + leg * enemy.radius * 0.18);
      ctx.lineTo(side * enemy.radius * 1.35, enemy.radius * 0.55 + leg * enemy.radius * 0.22 + lift);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(side * enemy.radius * 1.18, -enemy.radius * 0.42, enemy.radius * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : spec.color;
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-enemy.radius * 0.3, -enemy.radius * 0.28, enemy.radius * 0.17, 0, Math.PI * 2);
  ctx.arc(enemy.radius * 0.3, -enemy.radius * 0.28, enemy.radius * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#12060a';
  ctx.beginPath();
  ctx.arc(-enemy.radius * 0.3, -enemy.radius * 0.28, enemy.radius * 0.08, 0, Math.PI * 2);
  ctx.arc(enemy.radius * 0.3, -enemy.radius * 0.28, enemy.radius * 0.08, 0, Math.PI * 2);
  ctx.fill();
  if (enemy.kind === 'boss') {
    ctx.fillStyle = '#ffe45e';
    ctx.beginPath();
    ctx.moveTo(-34, -enemy.radius * 0.82);
    ctx.lineTo(-20, -enemy.radius * 1.18);
    ctx.lineTo(-6, -enemy.radius * 0.86);
    ctx.lineTo(8, -enemy.radius * 1.22);
    ctx.lineTo(22, -enemy.radius * 0.86);
    ctx.lineTo(36, -enemy.radius * 1.14);
    ctx.lineTo(44, -enemy.radius * 0.78);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  if (enemy.maxHp >= 6) {
    const width = enemy.radius * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(enemy.x - enemy.radius, enemy.y - enemy.radius - 18, width, 10);
    ctx.fillStyle = spec.color;
    ctx.fillRect(enemy.x - enemy.radius, enemy.y - enemy.radius - 18, width * Math.max(0, enemy.hp / enemy.maxHp), 10);
  }
}

function drawLantern(ctx, player, time) {
  if (!player.alive) return;
  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.shield > 0) {
    ctx.strokeStyle = 'rgba(61,255,158,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius + 14 + Math.sin(time * 5) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 84);
  halo.addColorStop(0, 'rgba(255,217,77,0.5)');
  halo.addColorStop(1, 'rgba(255,217,77,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 84, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(player.angle);
  ctx.fillStyle = '#8a5a12';
  ctx.fillRect(PLAYER.radius - 4, -6, 26, 12);
  ctx.rotate(-player.angle);
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-PLAYER.radius * 0.5, -PLAYER.radius * 0.86);
  ctx.lineTo(-PLAYER.radius * 0.5, PLAYER.radius * 0.86);
  ctx.moveTo(PLAYER.radius * 0.5, -PLAYER.radius * 0.86);
  ctx.lineTo(PLAYER.radius * 0.5, PLAYER.radius * 0.86);
  ctx.stroke();
  ctx.restore();
}

function drawPickup(ctx, pickup, time) {
  const bob = Math.sin(time * 5 + pickup.x * 0.05) * 4;
  ctx.save();
  ctx.translate(pickup.x, pickup.y + bob);
  if (pickup.kind === 'shard') {
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    const colors = { triple: '#7df9ff', rapid: '#ffb02e', shield: '#3dff9e' };
    const letters = { triple: '3', rapid: 'R', shield: 'S' };
    ctx.fillStyle = colors[pickup.kind];
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071224';
    ctx.font = '900 22px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letters[pickup.kind], 0, 1);
  }
  ctx.restore();
}

function drawHud(ctx, state, best) {
  ctx.fillStyle = 'rgba(4,8,20,0.82)';
  ctx.fillRect(0, 0, FIELD.width, 64);
  text(ctx, 'SCORE', FIELD.width / 2, 16, 17, PALETTE.muted, 'center', 800);
  outlinedText(ctx, String(state.score).padStart(6, '0'), FIELD.width / 2, 42, 34, PALETTE.text, '#0a1e4d', 6);
  text(ctx, 'BEST ' + Math.max(best, state.score), FIELD.width / 2 + 190, 40, 18, PALETTE.muted, 'left', 700);
  let hearts = '';
  for (let i = 0; i < PLAYER.lives; i += 1) hearts += i < state.lives ? '♥' : '·';
  text(ctx, 'LIVES ' + hearts + ' x' + state.lives, 18, 32, 30, state.lives > 0 ? PALETTE.danger : PALETTE.muted, 'left', 900);
  text(ctx, 'CREDIT ' + state.credits, 18, 54, 15, PALETTE.muted, 'left', 700);
  text(ctx, 'WAVE ' + state.wave, FIELD.width - 18, 32, 32, PALETTE.lantern, 'right', 900);
  text(ctx, 'KILLS ' + state.kills, FIELD.width - 18, 54, 15, PALETTE.muted, 'right', 700);
  if (state.combo > 1) {
    outlinedText(ctx, 'COMBO x' + state.combo.toFixed(1), FIELD.width / 2, 96, 30, '#ffe45e', '#4d2c00', 6);
    ctx.fillStyle = 'rgba(255,228,94,0.9)';
    ctx.fillRect(FIELD.width / 2 - 90, 114, 180 * Math.max(0, state.comboTimer / 2.4), 6);
  }
  const player = state.player;
  const badges = [];
  if (player.triple > 0) badges.push(['TRIPLE', '#7df9ff']);
  if (player.rapid > 0) badges.push(['RAPID', '#ffb02e']);
  if (player.shield > 0) badges.push(['SHIELD', '#3dff9e']);
  badges.forEach((badge, index) => {
    text(ctx, badge[0], 18, 96 + index * 28, 20, badge[1], 'left', 900);
  });
  const dashReady = player.dashCooldown <= 0;
  text(ctx, dashReady ? 'DASH READY' : 'DASH…', 18, FIELD.height - 40, 18, dashReady ? '#7df9ff' : PALETTE.muted, 'left', 900);
  ctx.fillStyle = 'rgba(125,249,255,0.25)';
  ctx.fillRect(18, FIELD.height - 28, 130, 7);
  ctx.fillStyle = '#7df9ff';
  ctx.fillRect(18, FIELD.height - 28, 130 * (dashReady ? 1 : 1 - player.dashCooldown / 0.9), 7);
  if (state.waveBanner > 0 && state.player.alive) {
    const alpha = Math.min(1, state.waveBanner);
    ctx.globalAlpha = alpha;
    outlinedText(ctx, state.wave % 5 === 0 ? 'BOSS WAVE ' + state.wave : 'WAVE ' + state.wave, FIELD.width / 2, FIELD.height / 2 - 120, 58, '#ffffff', '#7a1020', 10);
    ctx.globalAlpha = 1;
  }
}

function panel(ctx, width, height, yOffset) {
  const x = (FIELD.width - width) / 2;
  const y = (FIELD.height - height) / 2 + (yOffset || 0);
  ctx.fillStyle = 'rgba(4,8,20,0.88)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = '#2b5cff';
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, width, height);
  return { x, y };
}

function drawTitle(ctx, state, best, time) {
  const blink = Math.floor(time * 2) % 2 === 0;
  outlinedText(ctx, TITLE, FIELD.width / 2, 168, 92, PALETTE.lantern, '#4d2c00', 14);
  text(ctx, SUBTITLE, FIELD.width / 2, 232, 34, '#7df9ff', 'center', 900);
  text(ctx, 'One lantern. Rising ember crabs. Graze danger for bonus.', FIELD.width / 2, 272, 24, PALETTE.text, 'center', 700);
  const box = panel(ctx, 760, 180, 36);
  text(ctx, 'WASD / ARROWS — MOVE', FIELD.width / 2, box.y + 40, 26, PALETTE.text, 'center', 800);
  text(ctx, 'MOUSE AIM — HOLD CLICK / SPACE TO FIRE', FIELD.width / 2, box.y + 80, 26, PALETTE.text, 'center', 800);
  text(ctx, 'SHIFT — DASH THROUGH DANGER (GRAZE = +SCORE)', FIELD.width / 2, box.y + 120, 26, PALETTE.text, 'center', 800);
  text(ctx, 'BEST ' + best, FIELD.width / 2, box.y + 154, 20, PALETTE.muted, 'center', 700);
  if (blink) outlinedText(ctx, 'INSERT COIN — PRESS ENTER', FIELD.width / 2, 632, 40, '#ffffff', '#7a1020', 8);
  text(ctx, 'CREDIT 1', 18, FIELD.height - 24, 18, PALETTE.muted, 'left', 700);
}

function drawOver(ctx, state, best, time) {
  const blink = Math.floor(time * 2) % 2 === 0;
  outlinedText(ctx, 'GAME OVER', FIELD.width / 2, 160, 96, PALETTE.danger, '#2a0208', 14);
  text(ctx, state.deathCause || 'THE LANTERN WENT DARK', FIELD.width / 2, 228, 28, '#ffb3c0', 'center', 900);
  const box = panel(ctx, 700, 230, 44);
  text(ctx, 'FINAL SCORE', FIELD.width / 2, box.y + 44, 24, PALETTE.muted, 'center', 800);
  outlinedText(ctx, String(state.score).padStart(6, '0'), FIELD.width / 2, box.y + 96, 62, '#ffffff', '#0a1e4d', 10);
  text(ctx, 'WAVE ' + state.wave + '   KILLS ' + state.kills + '   GRAZES ' + state.grazes + '   SHARDS ' + state.shards, FIELD.width / 2, box.y + 152, 22, PALETTE.text, 'center', 800);
  text(ctx, 'BEST ' + Math.max(best, state.score), FIELD.width / 2, box.y + 190, 20, PALETTE.muted, 'center', 700);
  if (blink) outlinedText(ctx, 'PRESS ENTER — INSTANT RESTART', FIELD.width / 2, 616, 38, '#ffffff', '#7a1020', 8);
}

export function draw(ctx, state, screen, best) {
  const time = state.time;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate(Math.sin(time * 71) * state.shake, Math.cos(time * 83) * state.shake);
  }
  drawReef(ctx, time);
  for (const enemy of state.enemies) {
    if (enemy.x < 0 || enemy.x > FIELD.width || enemy.y < 64 || enemy.y > FIELD.height) {
      const warnX = Math.min(FIELD.width - 24, Math.max(24, enemy.x));
      const warnY = Math.min(FIELD.height - 24, Math.max(88, enemy.y));
      ctx.fillStyle = ENEMY[enemy.kind].color;
      ctx.beginPath();
      ctx.moveTo(warnX, warnY - 14);
      ctx.lineTo(warnX + 12, warnY + 10);
      ctx.lineTo(warnX - 12, warnY + 10);
      ctx.closePath();
      ctx.fill();
      text(ctx, '!', warnX, warnY + 1, 18, '#ffffff', 'center', 900);
    }
  }
  for (const pickup of state.pickups) drawPickup(ctx, pickup, time);
  for (const enemy of state.enemies) drawCrab(ctx, enemy, time);
  ctx.fillStyle = '#ff7a2e';
  for (const shot of state.enemyShots) {
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, shot.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, shot.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7a2e';
  }
  ctx.strokeStyle = 'rgba(125,249,255,0.45)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const bullet of state.bullets) {
    ctx.beginPath();
    ctx.moveTo(bullet.x - bullet.vx * 0.035, bullet.y - bullet.vy * 0.035);
    ctx.lineTo(bullet.x, bullet.y);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.bullet;
  for (const bullet of state.bullets) {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, PLAYER.bulletRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.player.alive && state.player.fireTimer > 0.09) {
    const muzzleX = state.player.x + Math.cos(state.player.angle) * (PLAYER.radius + 24);
    const muzzleY = state.player.y + Math.sin(state.player.angle) * (PLAYER.radius + 24);
    ctx.fillStyle = 'rgba(255,243,176,0.9)';
    ctx.beginPath();
    ctx.arc(muzzleX, muzzleY, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  drawLantern(ctx, state.player, time);
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.min(1, floater.life);
    outlinedText(ctx, floater.text, floater.x, floater.y, floater.size, floater.color, '#071224', 5);
  }
  ctx.globalAlpha = 1;
  if (state.flash > 0) {
    ctx.fillStyle = 'rgba(255,40,70,' + (state.flash * 0.55) + ')';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
  drawHud(ctx, state, best);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state, best, time);
  if (screen === SCREEN_OVER) drawOver(ctx, state, best, time);
  if (screen === SCREEN_PAUSE) {
    outlinedText(ctx, 'PAUSED', FIELD.width / 2, FIELD.height / 2 - 40, 64, '#ffffff', '#0a1e4d', 10);
    text(ctx, 'P — RESUME    ENTER — RESTART', FIELD.width / 2, FIELD.height / 2 + 24, 26, PALETTE.text, 'center', 800);
  }
}
