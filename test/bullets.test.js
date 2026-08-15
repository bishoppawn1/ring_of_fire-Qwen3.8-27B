import test from 'node:test';
import assert from 'node:assert/strict';
import { makeArena } from '../src/arena.js';
import { BulletManager, spawnRing, spawnAimed, circlesHit } from '../src/bullets.js';

const DT = 1 / 60;

test('spawnRing creates N bullets at the right speed', () => {
  const bm = new BulletManager(makeArena());
  spawnRing(bm, 360, 360, 8, 100);
  assert.equal(bm.bullets.length, 8);
  for (const b of bm.bullets) {
    const speed = Math.hypot(b.vx, b.vy);
    assert.ok(Math.abs(speed - 100) < 1e-9);
    assert.equal(b.fromPlayer, false);
  }
});

test('spawnAimed points at the target', () => {
  const bm = new BulletManager(makeArena());
  spawnAimed(bm, 0, 0, 100, 0, 100, 0, 1);
  const b = bm.bullets[0];
  assert.ok(b.vx > 99 && b.vx < 101);
  assert.ok(Math.abs(b.vy) < 1e-9);
});

test('spawnAimed spreads symmetrically', () => {
  const bm = new BulletManager(makeArena());
  spawnAimed(bm, 0, 0, 100, 0, 100, 0.4, 3);
  const angles = bm.bullets.map((b) => Math.atan2(b.vy, b.vx)).sort((a, b) => a - b);
  assert.ok(angles[0] < 0);
  assert.ok(angles[1] === 0 || Math.abs(angles[1]) < 1e-9);
  assert.ok(angles[2] > 0);
  assert.ok(Math.abs(angles[2] + angles[0]) < 1e-9, 'symmetric spread');
});

test('bullets move and are culled outside the arena or on ttl', () => {
  const arena = makeArena();
  const bm = new BulletManager(arena);
  bm.spawn(arena.cx, arena.cy, 400, 0, 5, false, 10);
  const ticksToExit = Math.ceil((arena.r + 24) / (400 * DT));
  for (let i = 0; i < ticksToExit + 10; i++) bm.update(DT);
  assert.equal(bm.bullets.length, 0, 'bullet should be culled after leaving arena');

  const bm2 = new BulletManager(arena);
  bm2.spawn(arena.cx, arena.cy, 0, 0, 5, false, 0.1);
  for (let i = 0; i < 10; i++) bm2.update(DT);
  assert.equal(bm2.bullets.length, 0, 'bullet should expire on ttl');
});

test('circlesHit', () => {
  assert.equal(circlesHit(0, 0, 5, 0, 0, 5), true);
  assert.equal(circlesHit(0, 0, 5, 9, 0, 5), true);
  assert.equal(circlesHit(0, 0, 5, 11, 0, 5), false);
});