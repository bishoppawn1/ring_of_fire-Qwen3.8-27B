// Browser entry point: wires canvas, input, fixed-timestep loop, rendering.
// All game logic lives in src/game.js and friends; this file only presents.

import { Game } from './game.js';
import { KeyboardInput, ScriptedInput } from './input.js';
import { AutoPlayer } from './autoplayer.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
const auto = params.has('auto');

const game = new Game({ seed });
let input;
let ai = null;

if (auto) {
  ai = new AutoPlayer({ restartOnEnd: true });
  input = ai; // AutoPlayer extends ScriptedInput
} else {
  input = new KeyboardInput();
  input.attach(window);
}

const DT = 1 / 60;
let last = performance.now();
let acc = 0;

function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= DT) {
    if (ai) ai.think(DT, game);
    game.update(DT, input.snapshot());
    acc -= DT;
  }
  render(ctx, game, { auto, seed });
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);