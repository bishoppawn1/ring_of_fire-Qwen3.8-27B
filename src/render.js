// Canvas rendering. Presentation only — reads game state, never writes it.

import { PLAYER } from './player.js';

const W = 720;
const H = 720;

function drawCircle(ctx, x, y, r, fill, stroke, lineWidth = 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawEnemy(ctx, e) {
  const color = e.kind === 'strafe' ? '#ffb020' : '#ff5d3a';
  drawCircle(ctx, e.x, e.y, e.r, color);
  drawCircle(ctx, e.x, e.y, e.r * 0.45, 'rgba(0,0,0,0.35)');
}

function drawBoss(ctx, boss) {
  drawCircle(ctx, boss.x, boss.y, boss.r, '#c44dff');
  drawCircle(ctx, boss.x, boss.y, boss.r * 0.6, '#5a1d8a');
  // HP bar above the boss.
  const w = 90;
  const frac = Math.max(0, boss.hp / boss.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(boss.x - w / 2, boss.y - boss.r - 18, w, 7);
  ctx.fillStyle = '#c44dff';
  ctx.fillRect(boss.x - w / 2, boss.y - boss.r - 18, w * frac, 7);
}

function drawPlayer(ctx, game) {
  const p = game.player;
  if (!p.alive) return;
  const blink = p.invuln > 0 && Math.floor(game.time * 18) % 2 === 0;
  if (blink) return;
  if (p.dashTime > 0) {
    drawCircle(ctx, p.x - p.dashDir.x * 14, p.y - p.dashDir.y * 14, p.r * 0.7, 'rgba(61,255,136,0.35)');
  }
  drawCircle(ctx, p.x, p.y, p.r, '#3dff88');
  drawCircle(ctx, p.x, p.y, p.r * 0.45, 'rgba(0,0,0,0.4)');
}

function drawHearts(ctx, game) {
  const p = game.player;
  for (let i = 0; i < PLAYER.maxHp; i++) {
    const x = 22 + i * 26;
    const y = 26;
    const on = i < p.hp;
    ctx.fillStyle = on ? '#ff4d6d' : 'rgba(255,77,109,0.25)';
    ctx.beginPath();
    ctx.arc(x - 4, y - 2, 6, 0, Math.PI * 2);
    ctx.arc(x + 4, y - 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 9.5, y);
    ctx.lineTo(x, y + 10);
    ctx.lineTo(x + 9.5, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawOverlay(ctx, title, lines) {
  ctx.fillStyle = 'rgba(5,7,12,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8eefc';
  ctx.font = 'bold 40px monospace';
  ctx.fillText(title, W / 2, H / 2 - 60);
  ctx.font = '16px monospace';
  ctx.fillStyle = '#9fb4d8';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 - 10 + i * 24));
}

export function render(ctx, game, opts = {}) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, W, H);

  const a = game.arena;
  drawCircle(ctx, a.cx, a.cy, a.r, null, '#26334f', 3);
  drawCircle(ctx, a.cx, a.cy, a.r * 0.62, null, 'rgba(38,51,79,0.5)', 1);
  drawCircle(ctx, a.cx, a.cy, a.r * 0.31, null, 'rgba(38,51,79,0.35)', 1);

  if (game.state === 'menu') {
    drawOverlay(ctx, 'RING OF FIRE', [
      'WASD / arrows  move',
      'SPACE  shoot (auto-aim)',
      'SHIFT  dash',
      '',
      'press any key to start',
    ]);
    return;
  }

  for (const e of game.enemies) drawEnemy(ctx, e);
  if (game.boss) drawBoss(ctx, game.boss);

  for (const b of game.bullets.bullets) {
    if (b.fromPlayer) {
      drawCircle(ctx, b.x, b.y, b.r, '#57e6ff');
    } else {
      drawCircle(ctx, b.x, b.y, b.r + 3, 'rgba(255,61,110,0.25)');
      drawCircle(ctx, b.x, b.y, b.r, '#ff3d6e');
    }
  }

  drawPlayer(ctx, game);
  drawHearts(ctx, game);

  ctx.fillStyle = '#e8eefc';
  ctx.font = '16px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`floor ${Math.min(game.floor, 4)}/4`, 18, H - 18);
  ctx.textAlign = 'right';
  ctx.fillText(`score ${game.score}`, W - 18, 30);

  if (opts.auto) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#57e6ff';
    ctx.fillText('AUTO PILOT — the game is playing itself', W / 2, H - 18);
  }
  if (opts.seed) {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(159,180,216,0.6)';
    ctx.fillText(`seed ${opts.seed}`, W - 18, H - 18);
  }

  if (game.state === 'gameover') {
    drawOverlay(ctx, 'YOU FELL', ['the ring consumed you', '', 'R to try again (same seed)']);
  } else if (game.state === 'victory') {
    drawOverlay(ctx, 'RING CLEARED', ['the first boss is down', '', 'R to play again (same seed)']);
  }
}