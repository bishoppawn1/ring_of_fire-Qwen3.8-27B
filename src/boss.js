// The first boss: a large core that orbits the arena center and cycles
// three projectile patterns (spiral / rings / aimed spread).

export const BOSS = {
  r: 26,
  hp: 90,
  orbitOffset: 90,
  angSpeed: 0.45,
  phaseDur: 4.0,
};

export class Boss {
  constructor(game) {
    const g = game;
    this.game = g;
    this.r = BOSS.r;
    this.maxHp = BOSS.hp;
    this.hp = this.maxHp;
    this.orbitR = g.arena.r - BOSS.orbitOffset;
    this.ang = -Math.PI / 2;
    this.t = 0;
    this.phase = 0;
    this.phaseT = 0;
    this.spiralA = g.rng.angle();
    this.spiralT = 0;
    this.ringT = 0.6;
    this.spreadT = 0.4;
    this.vel = { x: 0, y: 0 };
  }

  get pos() {
    return { x: this.x, y: this.y };
  }

  update(dt) {
    const g = this.game;
    const p = g.player;

    this.ang += BOSS.angSpeed * dt;
    this.x = g.arena.cx + Math.cos(this.ang) * this.orbitR;
    this.y = g.arena.cy + Math.sin(this.ang) * this.orbitR;
    this.vel = {
      x: -Math.sin(this.ang) * BOSS.angSpeed * this.orbitR,
      y: Math.cos(this.ang) * BOSS.angSpeed * this.orbitR,
    };
    const speed = BOSS.angSpeed * this.orbitR;
    this.vel = { x: -Math.sin(this.ang) * speed, y: Math.cos(this.ang) * speed };

    this.t += dt;
    this.phaseT += dt;
    if (this.phaseT >= BOSS.phaseDur) {
      this.phaseT = 0;
      this.phase = (this.phase + 1) % 3;
    }

    if (this.phase === 0) {
      // Rotating two-armed spiral.
      this.spiralT -= dt;
      while (this.spiralT <= 0) {
        this.spiralT += 0.11;
        this.spiralA += 0.34;
        const speed = 150;
        g.bullets.spawn(this.x, this.y, Math.cos(this.spiralA) * speed, Math.sin(this.spiralA) * speed, 5, false, 6);
        g.bullets.spawn(this.x, this.y, Math.cos(this.spiralA + Math.PI) * speed, Math.sin(this.spiralA + Math.PI) * speed, 5, false, 6);
        g.stats.shots += 2;
      }
    } else if (this.phase === 1) {
      // Stacked rings with a rotating offset.
      this.ringT -= dt;
      if (this.ringT <= 0) {
        this.ringT = 0.95;
        const n = 16;
        for (let i = 0; i < n; i++) {
          const a = this.t + (i / n) * Math.PI * 2;
          g.bullets.spawn(this.x, this.y, Math.cos(a) * 140, Math.sin(a) * 140, 5, false, 6);
          g.stats.shots += 1;
        }
      }
    } else {
      // Wide aimed spreads.
      this.spreadT -= dt;
      if (this.spreadT <= 0) {
        this.spreadT = 0.75;
        const base = Math.atan2(p.y - this.y, p.x - this.x);
        for (let i = -2; i <= 2; i++) {
          const a = base + i * 0.16;
          g.bullets.spawn(this.x, this.y, Math.cos(a) * 200, Math.sin(a) * 200, 5, false, 6);
          g.stats.shots += 1;
        }
      }
    }
  }
}