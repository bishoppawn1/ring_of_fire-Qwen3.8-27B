# Ring of Fire

A fast, readable bullet hell: a circular arena, a small green player, tight
movement, dash-based survival, floor progression, and a first boss.

## Run it

```bash
npm start        # serves at http://localhost:8000
npm test         # runs the full test suite (no browser, no human needed)
```

Browser:

- **Play:** WASD/arrows move, `SPACE` shoot (auto-aim with lead), `SHIFT` dash,
  `R` restart.
- **Watch the game play itself:** open with `?auto=1` — the built-in auto
  player drives the game from start to finish.
- **Reproducible runs:** `?seed=42`. Same seed + same inputs = identical run.
  `R` restarts with the same seed, so a run is an exact replay.

## Architecture

Modular by design — no giant scene file. Each module has one job and no DOM
dependencies unless it is presentation:

```
index.html            canvas + module entry
src/rng.js            seeded PRNG (mulberry32) — ALL randomness flows here
src/vec.js            vector math helpers
src/arena.js          circular arena (bounds, clamping, rim spawns)
src/input.js          input abstraction: keyboard / scripted snapshots
src/player.js         movement, dash, i-frames, hp
src/bullets.js        bullet manager + pattern helpers (ring, aimed)
src/enemies.js        spinner / strafe archetypes + floor planning
src/boss.js           first boss: spiral / rings / aimed spreads
src/game.js           state machine, waves, collisions, events, serialize()
src/autoplayer.js     dodge AI (dodges bullet trajectories) — the test driver
src/render.js         canvas drawing (reads state, never writes it)
src/main.js           browser entry: rAF loop, fixed 60Hz timestep
test/*.test.js        node --test suite (39 tests)
scripts/serve.mjs     dependency-free static server
scripts/trace.mjs     dev tool: trace what killed the auto player
```

The key seam: **`game.update(dt, input)` is pure logic** (no DOM, no
`Math.random`, fixed timestep). Rendering is a read-only projection of
game state. Input is a per-tick snapshot object. That one boundary is what
makes the whole game testable headlessly.

## Automated testing methodology

The suite (`npm test`, plain `node --test`, zero dependencies) drives the
*real* game — same code path as the browser — with scripted input:

1. **Unit tests** — RNG determinism, keyboard event → input snapshot (synthetic
   events, so "WASD does nothing" is caught here), movement/dash/i-frames,
   bullet patterns and culling.
2. **Game-flow tests** — menu start, floor spawn/clear progression, kill +
   score, player death → game over, boss spawn on floor 4, boss death →
   victory, restart replays the same seed.
3. **Reproducibility tests** — two games with the same seed and the same
   deterministic input stream produce **bit-identical `serialize()` states**
   and identical event streams after 60s of play; different seeds diverge;
   a restarted run equals a fresh run with the same seed.
4. **Full auto-play tests** — a simple dodge AI (`src/autoplayer.js`, which
   dodges perpendicular to bullet trajectories and dashes out of bullet
   clouds) plays entire games headlessly to a terminal state. Verified:
   every seeded run terminates, the AI beats the boss on most seeds, a
   stationary player dies, and auto-restart works.

### Where this works well

- Catches regressions in mechanics, wave flow, and win/lose transitions with
  zero human involvement.
- Proves reproducibility as a first-class property, not an accident.
- The auto player doubles as a living demo (`?auto=1`) and a smoke test of
  *playability* — if a deterministic agent can beat the boss, the difficulty
  is fair and the dodge patterns are survivable.
- Fast: the whole suite runs in under a second.

### Limits

- It tests the logic, not the pixels: rendering, layout, and feel are not
  covered (no DOM/canvas assertions — that needs a browser harness).
- The auto player is a weak proxy for a human. It proves patterns are
  *survivable*, not that the game is *fun*, and its win rate is a rough
  difficulty gauge, not a guarantee of balance.
- Determinism is exact **within one JS engine**. The tests compare runs on
  the same Node build; cross-engine bit-exactness is not claimed (floating
  point can differ across V8/SpiderMonkey builds).
- Audio is intentionally absent, so nothing tests it.
- "Reaches a terminal state" bounds runtime with a tick budget (5 sim-minutes);
  a pathological infinite-stall run would surface as a timeout-style failure.

### Alternatives considered

- **In-browser test page** (run tests in the real page, e.g. via a `?test=1`
  mode or Playwright): needed eventually for rendering coverage; heavier
  (needs a browser binary in CI) and slower. The current design makes this
  additive: point the same scripted inputs at the real page.
- **Headless WebGL/DOM shims (jsdom + fake canvas)**: lets tests touch render
  code, but fake-canvas assertions are brittle and buy little over asserting
  game state.
- **Property-based / fuzzing input streams** (random-but-seeded input
  generators, differential fuzzing of seeds): a cheap upgrade to the existing
  repro tests — generate N random input streams, assert invariants (state
  always valid, bullet count bounded, game terminates) rather than exact
  equality.
- **Record-and-replay**: log a human's input stream to a file, replay it
  through `game.update` for bug repro. The input-snapshot seam already
  supports this; a ~20-line recorder is the whole implementation.
- **Simulation speed-ups**: variable `dt` or big-step integration for
  longer-horizon tests; we keep fixed 1/60 to stay identical to the shipped
  loop.