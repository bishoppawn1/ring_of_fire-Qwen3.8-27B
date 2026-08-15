// Game orchestrator: state machine, floor/wave flow, collisions, events.
// Pure logic — no DOM, no Math.random — so the test suite can drive a full
// run headlessly and reproducibly.

import { RNG } from './rng.js';
import { makeArena } from './arena.js';
import { Player, PLAYER } from './player.js';
import { BulletManager, circlesHit } from './bullets.js';
import { planFloor } from './enemies.js';
import { Boss } from './boss.js';
import { sub, norm } from './vec.js';

export const STATE = {
  MENU: 'menu',
  PLAYING: 'playing',
  GAMEOVER: 'gameover',
  VICTORY: 'victory',
};

export const BOSS_FLOOR = 4;
export const TOTAL_FLOORS = BOSS_FLOOR;

export class Game {
  constructor(opts = {}) {
    this.seed = opts.seed ?? 1;
    this.arena = opts.arena ?? makeArena();
    this.events = [];
    this.reset();
  }

  reset() {
    this.rng = new RNG(this.seed);
    this.state = STATE.MENU;
    this.time = 0;
    this.totalFloors = TOTAL_FLOORS;
    this.floor = 0;
    this.score = 0;
    this.kills = 0;
    this.stats = { shots: 0, playerShots: 0 };
    this.player = new Player(this.arena);
    this.bullets = new BulletManager(this.arena);
    this.enemies = [];
    this.boss = null;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.betweenFloors = true;
    this.floorBreak = 1.2;
    this.events = [];
    this.emit('reset');
  }

  start() {
    if (this.state !== STATE.MENU) return;
    this.state = STATE.PLAYING;
    this.emit('start');
  }

  emit(type, extra = {}) {
    this.events.push({ type, ...extra });
  }

  nextFloor() {
    this.floor += 1;
    if (this.floor >= BOSS_FLOOR) {
      this.boss = new Boss(this);
      this.emit('boss', { floor: this.floor });
    } else {
      this.spawnQueue = planFloor(this, this.floor);
      this.spawnTimer = 0.4;
      this.emit('floor', { floor: this.floor });
    }
  }

  update(dt, input) {
    this.time += dt;
    switch (this.state) {
      case STATE.MENU:
        if (input.shoot || input.up || input.down || input.left || input.right) {
          this.start();
        }
        break;
      case STATE.PLAYING:
        this.updatePlaying(dt, input);
        break;
      case STATE.GAMEOVER:
      case STATE.VICTORY:
        if (input.restart) {
          this.reset();
          this.start();
          this.emit('restart');
        }
        break;
    }
  }

  updatePlaying(dt, input) {
    const p = this.player;
    p.update(dt, input);
    if (!p.alive) {
      this.state = STATE.GAMEOVER;
      this.emit('gameover');
      return;
    }

    // Between floors: short break, then spawn the next wave.
    if (this.betweenFloors) {
      this.floorBreak -= dt;
      if (this.floorBreak <= 0) {
        this.betweenFloors = false;
        this.nextFloor();
      }
    } else if (!this.boss && this.enemies.length === 0 && this.spawnQueue.length === 0) {
      this.betweenFloors = true;
      this.floorBreak = 1.2;
      this.emit('floorCleared', { floor: this.floor });
    }

    // Spawn queued enemies in small groups.
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 1.0;
        this.enemies.push(this.spawnQueue.shift());
        if (this.spawnQueue.length > 0 && this.rng.next() < 0.5) {
          this.enemies.push(this.spawnQueue.shift());
        }
      }
    }

    // Player fire: auto-aims at the nearest target while shooting.
    if (p.shootHeld && p.fireCd <= 0) {
      const target = this.nearestTarget();
      if (target) {
        p.fireCd = PLAYER.fireRate;
        // Lead moving targets: aim where the target will be at time of flight.
        const d0 = Math.hypot(target.x - p.x, target.y - p.y);
        const tof = d0 / PLAYER.bulletSpeed;
        const aimX = target.x + target.vx * tof;
        const aimY = target.y + target.vy * tof;
        const d = norm(sub({ x: aimX, y: aimY }, p.pos));
        this.bullets.spawn(p.x, p.y, d.x * PLAYER.bulletSpeed, d.y * PLAYER.bulletSpeed, 3, true, PLAYER.bulletTtl);
        this.stats.playerShots += 1;
      }
    }

    for (const e of this.enemies) e.update(dt);
    if (this.boss) this.boss.update(dt);
    this.bullets.update(dt);

    this.collidePlayerBullets();
    if (this.state !== STATE.PLAYING) return;
    this.collideEnemyBullets();
    if (this.state !== STATE.PLAYING) return;
    this.collideBodies();
    if (this.state !== STATE.PLAYING) return;

    if (this.boss && this.boss.hp <= 0) {
      this.score += 100;
      this.state = STATE.VICTORY;
      this.emit('victory');
    }
  }

  nearestTarget() {
    let best = null;
    let bestD = Infinity;
    const p = this.player.pos;
    const consider = (e) => {
      const d = (e.x - p.x) * (e.x - p.x) + (e.y - p.y) * (e.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = { x: e.x, y: e.y, vx: e.vel ? e.vel.x : 0, vy: e.vel ? e.vel.y : 0 };
      }
    };
    for (const e of this.enemies) consider(e);
    if (this.boss) consider(this.boss);
    return best;
  }

  killEnemy(e) {
    const i = this.enemies.indexOf(e);
    if (i >= 0) this.enemies.splice(i, 1);
    this.score += 10;
    this.kills += 1;
    this.emit('kill', { kind: e.kind });
  }

  collidePlayerBullets() {
    const bullets = this.bullets.bullets;
    for (const b of bullets) {
      if (!b.fromPlayer || b.dead) continue;
      for (const e of this.enemies.slice()) {
        if (circlesHit(b.x, b.y, b.r, e.x, e.y, e.r)) {
          e.hp -= 1;
          b.dead = true;
          if (e.hp <= 0) this.killEnemy(e);
          break;
        }
      }
      if (b.dead) continue;
      if (this.boss && circlesHit(b.x, b.y, b.r, this.boss.x, this.boss.y, this.boss.r)) {
        this.boss.hp -= 1;
        b.dead = true;
      }
    }
  }

  collideEnemyBullets() {
    const p = this.player;
    for (const b of this.bullets.bullets) {
      if (b.fromPlayer || b.dead) continue;
      if (circlesHit(b.x, b.y, b.r, p.x, p.y, p.r)) {
        b.dead = true;
        if (p.hit()) {
          this.emit('hit', { hp: p.hp });
          if (!p.alive) {
            this.state = STATE.GAMEOVER;
            this.emit('gameover');
            return;
          }
        }
      }
    }
  }

  collideBodies() {
    const p = this.player;
    const targets = this.boss ? [...this.enemies, this.boss] : this.enemies;
    for (const e of targets) {
      if (circlesHit(p.x, p.y, p.r, e.x, e.y, e.r)) {
        if (p.hit()) {
          this.emit('hit', { hp: p.hp });
          if (!p.alive) {
            this.state = STATE.GAMEOVER;
            this.emit('gameover');
            return;
          }
        }
      }
    }
  }

  // Deterministic snapshot for reproducibility checks.
  serialize() {
    const f = (n) => Number(n.toFixed(6));
    return {
      state: this.state,
      time: f(this.time),
      floor: this.floor,
      score: this.score,
      kills: this.kills,
      rngState: this.rng.state,
      player: { x: f(this.player.x), y: f(this.player.y), hp: this.player.hp, alive: this.player.alive },
      enemies: this.enemies.map((e) => ({ kind: e.kind, x: f(e.x), y: f(e.y), hp: e.hp })),
      boss: this.boss ? { x: f(this.boss.x), y: f(this.boss.y), hp: this.boss.hp } : null,
      bullets: this.bullets.bullets.length,
    };
  }
}