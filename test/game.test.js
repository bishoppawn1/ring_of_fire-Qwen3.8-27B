import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STATE, BOSS_FLOOR } from '../src/game.js';
import { makeArena } from '../src/arena.js';

const DT = 1 / 60;
const still = { up: false, down: false, left: false, right: false, shoot: false, dash: false, restart: false };

function run(game, input, ticks) {
  for (let i = 0; i < ticks; i++) game.update(DT, input);
}

function until(game, input, cond, maxTicks = 60 * 300) {
  for (let i = 0; i < maxTicks; i++) {
    game.update(DT, input);
    if (cond()) return i + 1;
  }
  return -1;
}

function newStartedGame(seed = 1) {
  const g = new Game({ seed });
  g.update(DT, { ...still, up: true });
  assert.equal(g.state, STATE.PLAYING);
  return g;
}

test('game starts in menu and begins on movement or shoot', () => {
  const g = new Game({ seed: 1 });
  assert.equal(g.state, STATE.MENU);
  run(g, still, 60);
  assert.equal(g.state, STATE.MENU, 'no input, still in menu');
  g.update(DT, { ...still, up: true });
  assert.equal(g.state, STATE.PLAYING);
});

test('floor 1 spawns enemies after the opening break', () => {
  const g = newStartedGame(1);
  const ticks = until(g, still, () => g.enemies.length > 0);
  assert.ok(ticks > 0, 'enemies should spawn');
  assert.equal(g.floor, 1);
  assert.ok(g.events.some((e) => e.type === 'floor' && e.floor === 1));
});

test('auto-aim shooting kills enemies and awards score', () => {
  const g = newStartedGame(1);
  until(g, still, () => g.enemies.length > 0);
  g.player.hp = 99; // focus on the kill logic
  for (const e of g.enemies) {
    e.hp = 1;
    e.x = g.arena.cx + 50;
    e.y = g.arena.cy;
  }
  const ticks = until(g, { ...still, shoot: true }, () => g.kills >= 1, 60 * 30);
  assert.ok(ticks > 0, 'should kill the enemy');
  assert.ok(g.score >= 10);
  assert.ok(g.events.some((e) => e.type === 'kill'));
});

test('clearing a floor advances to the next floor', () => {
  const g = newStartedGame(1);
  g.player.hp = 999;
  const ticks = until(g, { ...still, shoot: true }, () => g.floor >= 2);
  assert.ok(ticks > 0, 'floor 1 should be clearable');
  assert.ok(g.events.some((e) => e.type === 'floorCleared' && e.floor === 1));
});

test('player death ends the game', () => {
  const g = newStartedGame(1);
  g.enemies = [];
  g.spawnQueue = [];
  g.player.hp = 1;
  g.player.invuln = 0;
  g.bullets.spawn(g.player.x, g.player.y, 0, 0, 5, false, 5);
  run(g, still, 2);
  assert.equal(g.state, STATE.GAMEOVER);
  assert.ok(g.events.some((e) => e.type === 'gameover'));
  assert.equal(g.player.alive, false);
});

test('boss appears on the boss floor', () => {
  const g = newStartedGame(1);
  g.floor = BOSS_FLOOR - 1;
  g.enemies = [];
  g.spawnQueue = [];
  g.betweenFloors = false;
  const ticks = until(g, still, () => g.boss !== null);
  assert.ok(ticks > 0, 'boss should appear');
  assert.equal(g.floor, BOSS_FLOOR);
  assert.ok(g.events.some((e) => e.type === 'boss'));
});

test('boss death wins the game', () => {
  const g = newStartedGame(1);
  g.floor = BOSS_FLOOR - 1;
  g.enemies = [];
  g.spawnQueue = [];
  g.betweenFloors = false;
  g.player.hp = 9999;
  until(g, still, () => g.boss !== null);
  g.boss.hp = 1;
  const ticks = until(g, { ...still, shoot: true }, () => g.state === STATE.VICTORY, 60 * 120);
  assert.ok(ticks > 0, 'boss should be defeatable');
  assert.ok(g.events.some((e) => e.type === 'victory'));
});

test('restart after game over replays the same seed from scratch', () => {
  const g = newStartedGame(42);
  g.enemies = [];
  g.spawnQueue = [];
  g.player.hp = 1;
  g.player.invuln = 0;
  g.bullets.spawn(g.player.x, g.player.y, 0, 0, 5, false, 5);
  run(g, still, 2);
  assert.equal(g.state, STATE.GAMEOVER);

  g.update(DT, { ...still, restart: true });
  assert.equal(g.state, STATE.PLAYING);
  assert.ok(g.time < 0.05);
  assert.equal(g.floor, 0);
  assert.equal(g.player.hp, 3);
  assert.ok(g.events.some((e) => e.type === 'restart'));
});

test('menu to victory event order is sane on a forced win', () => {
  const g = newStartedGame(7);
  g.floor = BOSS_FLOOR - 1;
  g.enemies = [];
  g.spawnQueue = [];
  g.betweenFloors = false;
  g.player.hp = 9999;
  until(g, still, () => g.boss !== null);
  g.boss.hp = 1;
  until(g, { ...still, shoot: true }, () => g.state === STATE.VICTORY, 60 * 120);
  const types = g.events.map((e) => e.type);
  assert.ok(types.indexOf('boss') < types.indexOf('victory'));
});