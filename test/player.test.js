import test from 'node:test';
import assert from 'node:assert/strict';
import { makeArena } from '../src/arena.js';
import { Player } from '../src/player.js';

const DT = 1 / 60;
const still = { up: false, down: false, left: false, right: false, shoot: false, dash: false, restart: false };

test('player responds to WASD through the update loop', () => {
  const arena = makeArena();
  const p = new Player(arena);
  for (let i = 0; i < 60; i++) p.update(DT, { ...still, up: true });
  for (let i = 0; i < 60; i++) p.update(DT, { ...still, right: true });
  assert.ok(p.y < arena.cy - 100);
  assert.ok(p.x > arena.cx + 100);
});

test('i-frames: a hit gives invulnerability; a second hit right after is ignored', () => {
  const p = new Player(makeArena());
  assert.equal(p.hit(), true);
  assert.equal(p.hp, 2);
  assert.equal(p.hit(), false, 'should be invulnerable');
  assert.equal(p.hp, 2);
});

test('player dies after 3 hits', () => {
  const p = new Player(makeArena());
  p.hit();
  p.invuln = 0;
  p.hit();
  p.invuln = 0;
  p.hit();
  assert.equal(p.alive, false);
  assert.equal(p.hp, 0);
  assert.equal(p.hit(), false, 'dead player cannot be hit again');
});

test('dash invulnerability blocks a hit during the dash window', () => {
  const p = new Player(makeArena());
  p.update(DT, { ...still, up: true, dash: true });
  assert.ok(p.invuln > 0);
  assert.equal(p.hit(), false);
  assert.equal(p.hp, 3);
});

test('holding shoot keeps shootHeld true for the game to consume', () => {
  const p = new Player(makeArena());
  p.update(DT, { ...still, shoot: true });
  assert.equal(p.shootHeld, true);
  p.update(DT, still);
  assert.equal(p.shootHeld, false);
});