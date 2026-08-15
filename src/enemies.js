// Enemy archetypes. Each enemy updates itself and fires into game.bullets.
// All randomness comes from game.rng (seeded), so spawns and patterns are
// reproducible.

import { arenaClamp, arenaRimPoint } from './arena.js';
import { norm, scale, sub, dist } from './vec.js';
import { spawnRing, spawnAimed } from './bullets.js';

export class Spinner {
  // Drifts toward the player and fires full rings of bullets.
  constructor(game) {
    const g = game;
    this.game = g;
    const p = arenaRimPoint(g.arena, g.rng, 12);
    this.x = p.x;
    this.y = p.y;
    this.r = 12;
    this.kind = 'spinner';
    this.maxHp = 4;
    this.hp = this.maxHp;
    this.t = 0;
    this.vel = { x: 0, y: 0 };
    this.fireCd = g.rng.range(0.5, 1.1);
  }

  get pos() {
    return { x: this.x, y: this.y };
  }

  update(dt) {
    const g = this.game;
    const p = g.player;
    const oldX = this.x;
    const oldY = this.y;
    const d = dist(this.pos, p.pos);
    let v;
    if (d > 250) v = scale(norm(sub(p.pos, this.pos)), 55);
    else if (d < 160) v = scale(norm(sub(p.pos, this.pos)), -32);
    else v = { x: 0, y: 0 };
    this.vel = v;
    this.x += v.x * dt;
    this.y += v.y * dt;
    const pos = { x: this.x, y: this.y };
    arenaClamp(g.arena, pos, this.r);
    this.x = pos.x;
    this.y = pos.y;
    this.vel = { x: dt > 0 ? (this.x - oldX) / dt : 0, y: dt > 0 ? (this.y - oldY) / dt : 0 };

    this.t += dt;
    this.fireCd -= dt;
    if (this.fireCd <= 0) {
      this.fireCd = 1.7;
      spawnRing(g.bullets, this.x, this.y, 10, 135, g.rng.angle());
      g.stats.shots += 10;
    }
  }
}

export class Strafer {
  // Orbits the arena center and fires aimed 3-shot bursts.
  constructor(game) {
    const g = game;
    const p = arenaRimPoint(g.arena, g.rng, 10);
    this.game = g;
    this.x = p.x;
    this.y = p.y;
    this.r = 10;
    this.kind = 'strafe';
    this.maxHp = 3;
    this.hp = this.maxHp;
    this.t = 0;
    this.vel = { x: 0, y: 0 };
    this.orbitR = Math.hypot(p.x - g.arena.cx, p.y - g.arena.cy);
    this.dir = g.rng.sign();
    this.angSpeed = 0.9 + g.rng.next() * 0.5;
    this.burstCd = g.rng.range(0.7, 1.3);
    this.burstLeft = 0;
    this.burstTimer = 0;
  }

  get pos() {
    return { x: this.x, y: this.y };
  }

  update(dt) {
    const g = this.game;
    const p = g.player;

    const a = Math.atan2(this.y - g.arena.cy, this.x - g.arena.cx);
    const na = a + this.dir * this.angSpeed * dt;
    this.x = g.arena.cx + Math.cos(na) * this.orbitR;
    this.y = g.arena.cy + Math.sin(na) * this.orbitR;
    const speed = this.angSpeed * this.orbitR;
    this.vel = { x: -Math.sin(na) * this.dir * speed, y: Math.cos(na) * this.dir * speed };

    this.t += dt;
    if (this.burstLeft > 0) {
      this.burstTimer -= dt;
      if (this.burstTimer <= 0) {
        this.burstTimer = 0.09;
        spawnAimed(g.bullets, this.x, this.y, p.x, p.y, 185, 0.22, 3);
        g.stats.shots += 3;
        this.burstLeft -= 1;
      }
    } else {
      this.burstCd -= dt;
      if (this.burstCd <= 0) {
        this.burstCd = 1.9;
        this.burstLeft = 3;
        this.burstTimer = 0;
      }
    }
  }
}

export function makeEnemy(game, kind) {
  return kind === 'strafe' ? new Strafer(game) : new Spinner(game);
}

export function planFloor(game, floor) {
  const count = 3 + floor; // floor 1: 4, floor 2: 5, floor 3: 6
  const queue = [];
  let strafers = 0;
  for (let i = 0; i < count; i++) {
    const strafeChance = floor >= 2 ? 0.3 + 0.1 * floor : 0;
    let kind = game.rng.next() < strafeChance ? 'strafe' : 'spinner';
    if (kind === 'strafe' && strafers >= 2) kind = 'spinner'; // no 3-strafe pile-ons
    if (kind === 'strafe') strafers += 1;
    queue.push(makeEnemy(game, kind));
  }
  // Deterministic shuffle.
  for (let i = queue.length - 1; i > 0; i--) {
    const j = game.rng.int(0, i);
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  return queue;
}