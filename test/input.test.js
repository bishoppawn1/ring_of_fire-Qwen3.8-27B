import test from 'node:test';
import assert from 'node:assert/strict';
import { KeyboardInput, ScriptedInput } from '../src/input.js';

// Fake event target so we can test keyboard handling without a DOM.
function makeTarget() {
  const listeners = {};
  return {
    addEventListener(type, fn) {
      (listeners[type] = listeners[type] || []).push(fn);
    },
    removeEventListener(type, fn) {
      listeners[type] = (listeners[type] || []).filter((f) => f !== fn);
    },
    dispatch(type, event) {
      for (const fn of listeners[type] || []) fn(event);
    },
  };
}

function key(code, extra = {}) {
  return { code, repeat: false, preventDefault() {}, ...extra };
}

test('WASD key events produce movement input', () => {
  const target = makeTarget();
  const input = new KeyboardInput();
  input.attach(target);

  target.dispatch('keydown', key('KeyW'));
  let snap = input.snapshot();
  assert.equal(snap.up, true);
  assert.equal(snap.down, false);

  target.dispatch('keydown', key('KeyA'));
  snap = input.snapshot();
  assert.equal(snap.up, true);
  assert.equal(snap.left, true);

  target.dispatch('keyup', key('KeyW'));
  snap = input.snapshot();
  assert.equal(snap.up, false);
  assert.equal(snap.left, true);

  target.dispatch('keyup', key('KeyA'));
  snap = input.snapshot();
  assert.equal(snap.left, false);
});

test('arrow keys map the same as WASD', () => {
  const target = makeTarget();
  const input = new KeyboardInput();
  input.attach(target);

  target.dispatch('keydown', key('ArrowDown'));
  target.dispatch('keydown', key('ArrowRight'));
  const snap = input.snapshot();
  assert.equal(snap.down, true);
  assert.equal(snap.right, true);
});

test('space is shoot; repeat keydowns do not re-trigger edges', () => {
  const target = makeTarget();
  const input = new KeyboardInput();
  input.attach(target);

  target.dispatch('keydown', key('Space'));
  assert.equal(input.snapshot().shoot, true);

  target.dispatch('keydown', key('ShiftLeft'));
  assert.equal(input.snapshot().dash, true); // edge consumed
  assert.equal(input.snapshot().dash, false); // not re-asserted

  target.dispatch('keydown', key('ShiftLeft', { repeat: true }));
  assert.equal(input.snapshot().dash, false); // repeat ignored
});

test('R is an edge-triggered restart', () => {
  const target = makeTarget();
  const input = new KeyboardInput();
  input.attach(target);

  assert.equal(input.snapshot().restart, false);
  target.dispatch('keydown', key('KeyR'));
  assert.equal(input.snapshot().restart, true);
  assert.equal(input.snapshot().restart, false);
});

test('unmapped keys are ignored', () => {
  const target = makeTarget();
  const input = new KeyboardInput();
  input.attach(target);

  target.dispatch('keydown', key('KeyX'));
  target.dispatch('keydown', key('Enter'));
  const snap = input.snapshot();
  assert.deepEqual(snap, {
    up: false, down: false, left: false, right: false,
    shoot: false, dash: false, restart: false,
  });
});

test('blur clears held keys', () => {
  const target = makeTarget();
  const input = new KeyboardInput();
  input.attach(target);

  target.dispatch('keydown', key('KeyW'));
  assert.equal(input.snapshot().up, true);
  target.dispatch('blur', {});
  assert.equal(input.snapshot().up, false);
});

test('ScriptedInput edges clear after snapshot', () => {
  const input = new ScriptedInput();
  input.set({ dash: true, up: true });
  const snap = input.snapshot();
  assert.equal(snap.dash, true);
  assert.equal(snap.up, true);
  const snap2 = input.snapshot();
  assert.equal(snap2.dash, false);
  assert.equal(snap2.up, true);
});