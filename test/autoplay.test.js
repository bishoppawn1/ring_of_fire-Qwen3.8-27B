import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STATE } from '../src/game.js';
import { AutoPlayer } from '../src/autoplayer.js';

const DT = 1 / 60;
const BUDGET = 60 * 300; // 5 minutes of simulated play
const still = { up: false, down: false, left: false, right: false, shoot: false, dash: false, restart: false };

// Drive a game with an input object. If the input has .think (AutoPlayer),
// call it before each tick. Stops early on a terminal state.
function drive(game, input, maxTicks) {
  for (let t = 0; t < maxTicks; t++) {
    if (typeof input.think === 'function') input.think(DT, game);
    game.update(DT, typeof input.snapshot === 'function' ? input.snapshot() : input);
    if (game.state === STATE.GAMEOVER || game.state === STATE.VICTORY) {
      return { ticks: t + 1, state: game.state };
    }
  }
  return { ticks: maxTicks, state: game.state };
}

test('auto player reaches a terminal state on every seed', (t) => {
  const seeds = [1, 2, 3, 7, 42];
  let victories = 0;
  let totalKills = 0;
  for (const seed of seeds) {
    const game = new Game({ seed });
    const ai = new AutoPlayer();
    const res = drive(game, ai, BUDGET);
    totalKills += game.kills;
    if (res.state === STATE.VICTORY) victories++;
    t.diagnostic(`seed ${seed}: ${res.state} after ${Math.round(res.ticks / 60)}s, kills=${game.kills}, floor=${game.floor}, score=${game.score}`);
    assert.ok(
      res.state === STATE.GAMEOVER || res.state === STATE.VICTORY,
      `seed ${seed}: game must terminate, got ${res.state}`
    );
  }
  assert.ok(victories >= 1, `auto player should win at least once (got ${victories}/${seeds.length})`);
  assert.ok(totalKills > 0, 'auto player should kill at least one enemy');
});

test('auto player can beat the boss on at least one seed', (t) => {
  const wins = [];
  for (const seed of [11, 23, 37, 55, 88]) {
    const game = new Game({ seed });
    const ai = new AutoPlayer();
    const res = drive(game, ai, BUDGET);
    if (res.state === STATE.VICTORY) wins.push(seed);
    t.diagnostic(`seed ${seed}: ${res.state}, floor=${game.floor}, kills=${game.kills}`);
  }
  assert.ok(wins.length >= 1, `expected at least one win among [11,23,37,55,88], got [${wins}]`);
});

test('a player who stands still eventually dies', () => {
  const game = new Game({ seed: 5 });
  game.update(DT, { ...still, shoot: true }); // start the game
  const res = drive(game, still, BUDGET);
  assert.equal(res.state, STATE.GAMEOVER);
  assert.ok(game.events.some((e) => e.type === 'hit'), 'player should have taken hits');
});

test('auto player with restartOnEnd comes back after a terminal state', () => {
  const game = new Game({ seed: 2 });
  const ai = new AutoPlayer({ restartOnEnd: true });
  let sawTerminal = false;
  let restarted = false;
  for (let t = 0; t < BUDGET && !restarted; t++) {
    ai.think(DT, game);
    game.update(DT, ai.snapshot());
    if (game.state === STATE.GAMEOVER || game.state === STATE.VICTORY) {
      sawTerminal = true;
    } else if (sawTerminal && game.state === STATE.PLAYING) {
      restarted = true;
    }
  }
  assert.ok(sawTerminal, 'game must reach a terminal state first');
  assert.ok(restarted, 'game must restart automatically');
  assert.ok(game.events.some((e) => e.type === 'restart'));
});