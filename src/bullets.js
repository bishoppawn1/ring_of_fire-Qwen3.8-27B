// Bullets: a manager plus pattern helpers. All movement is plain arithmetic
// so runs stay bit-identical for a given seed and input.

export class Bullet {
  constructor(x, y, vx, vy, r, fromPlayer, ttl) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.r = r;
    this.fromPlayer = fromPlayer;
    this.ttl = ttl;
    this.dead = false;
  }
}

export class BulletManager {
  constructor(arena) {
    this.arena = arena;
    this.bullets = [];
  }

  spawn(x, y, vx, vy, r = 5, fromPlayer = false, ttl = 6) {
    this.bullets.push(new Bullet(x, y, vx, vy, r, fromPlayer, ttl));
  }

  update(dt) {
    const a = this.arena;
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.ttl -= dt;
      const d = Math.hypot(b.x - a.cx, b.y - a.cy);
      if (b.ttl <= 0 || d > a.r + 24) b.dead = true;
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
  }

  enemyBullets() {
    return this.bullets.filter((b) => !b.fromPlayer);
  }
}

// N bullets in a full circle.
export function spawnRing(bm, x, y, count, speed, angle0 = 0, opts = {}) {
  for (let i = 0; i < count; i++) {
    const a = angle0 + (i / count) * Math.PI * 2;
    bm.spawn(x, y, Math.cos(a) * speed, Math.sin(a) * speed, opts.r ?? 5, false, opts.ttl ?? 6);
  }
}

// `count` bullets aimed at (tx, ty), spread by `spread` radians total.
export function spawnAimed(bm, x, y, tx, ty, speed, spread = 0, count = 1, opts = {}) {
  const base = Math.atan2(ty - y, tx - x);
  for (let i = 0; i < count; i++) {
    const off = count === 1 ? 0 : -spread / 2 + (spread * i) / (count - 1);
    const a = base + off;
    bm.spawn(x, y, Math.cos(a) * speed, Math.sin(a) * speed, opts.r ?? 5, false, opts.ttl ?? 6);
  }
}

export function circlesHit(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy <= r * r;
}