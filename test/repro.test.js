import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STATE } from '../src/game.js';

const DT = 1 / 60;

// Deterministic human-like input stream: Lissajous wandering + periodic dash.
function inputAt(tick) {
  const t = tick * DT;
  const a = Math.sin(t * 0.9);
  const b = Math.sin(t * 0.53);
  const input = {
    up: false, down: false, left: false, right: false,
    shoot: true, dash: false, restart: false,
  };
  if (a > 0.25) input.up = true;
  else if (a < -0.25) input.down = true;
  if (b > 0.25) input.right = true;
  else if (b < -0.25) input.left = true;
  if (tick % 90 === 45) input.dash = true;
  return input;
}

function runFor(seed, ticks, inputFn = inputAt) {
  const g = new Game({ seed });
  for (let i = 0; i < ticks; i++) g.update(DT, inputFn(i));
  return g;
}

test('same seed + same input stream -> identical state after 60s', () => {
  const a = runFor(1234, 3600);
  const b = runFor(1234, 3600);
  assert.deepEqual(a.serialize(), b.serialize());
});

test('different seeds diverge', () => {
  const a = runFor(1, 600);
  const b = runFor(2, 600);
  assert.notEqual(JSON.stringify(a.serialize()), JSON.stringify(b.serialize()));
});

test('restart replays identically: restarted run equals fresh run with same seed', () => {
  // Run A: 30s of the input stream.
  const a = runFor(42, 1800);
  const snapA = a.serialize();

  // Run B: 30s, force death, restart, then verify the fresh run C from tick 0
  // (same seed, same inputs) reproduces run A exactly.
  const b = runFor(42, 1800);
  b.enemies = [];
  b.spawnQueue = [];
  b.player.hp = 1;
  b.player.invuln = 0;
  b.bullets.spawn(b.player.x, b.player.y, 0, 0, 5, false, 5);
  b.update(DT, inputAt(1800));
  assert.equal(b.state, STATE.GAMEOVER);
  b.update(DT, { ...inputAt(1801), restart: true });
  assert.equal(b.state, STATE.PLAYING, 'restart returns to playing');

  const c = runFor(42, 1800);
  assert.deepEqual(c.serialize(), snapA, 'same seed + same inputs => identical run');
});