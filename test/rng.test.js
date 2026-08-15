import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../src/rng.js';

test('same seed produces the same sequence', () => {
  const a = new RNG(42);
  const b = new RNG(42);
  for (let i = 0; i < 1000; i++) {
    assert.equal(a.next(), b.next());
  }
});

test('different seeds produce different sequences', () => {
  const a = new RNG(1);
  const b = new RNG(2);
  let diffs = 0;
  for (let i = 0; i < 100; i++) {
    if (a.next() !== b.next()) diffs++;
  }
  assert.ok(diffs > 90);
});

test('next() is in [0, 1)', () => {
  const r = new RNG(7);
  for (let i = 0; i < 10000; i++) {
    const v = r.next();
    assert.ok(v >= 0 && v < 1);
  }
});

test('range and int respect bounds', () => {
  const r = new RNG(3);
  for (let i = 0; i < 1000; i++) {
    const v = r.range(-5, 5);
    assert.ok(v >= -5 && v <= 5);
    const n = r.int(1, 3);
    assert.ok(n >= 1 && n <= 3 && Number.isInteger(n));
  }
});

test('clone continues from the same state', () => {
  const a = new RNG(99);
  for (let i = 0; i < 50; i++) a.next();
  const b = a.clone();
  for (let i = 0; i < 100; i++) {
    assert.equal(a.next(), b.next());
  }
});

test('pick/sign/angle stay in range', () => {
  const r = new RNG(5);
  const arr = ['x', 'y', 'z'];
  for (let i = 0; i < 200; i++) {
    assert.ok(arr.includes(r.pick(arr)));
    const s = r.sign();
    assert.ok(s === 1 || s === -1);
    const a = r.angle();
    assert.ok(a >= 0 && a < Math.PI * 2);
  }
});