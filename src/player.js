import { arenaClamp } from './arena.js';
import { norm, scale, len } from './vec.js';

export const PLAYER = {
  radius: 7,
  speed: 250,
  dashSpeed: 640,
  dashTime: 0.16,
  dashCooldown: 0.7,
  invulnOnHit: 1.1,
  invulnOnDash: 0.24,
  maxHp: 3,
  fireRate: 0.12,
  bulletSpeed: 430,
  bulletTtl: 1.1,
};

export class Player {
  constructor(arena) {
    this.arena = arena;
    this.reset();
  }

  reset() {
    this.x = this.arena.cx;
    this.y = this.arena.cy;
    this.r = PLAYER.radius;
    this.hp = PLAYER.maxHp;
    this.invuln = 0;
    this.dashTime = 0;
    this.dashCd = 0;
    this.dashDir = { x: 0, y: -1 };
    this.fireCd = 0;
    this.alive = true;
    this.shootHeld = false;
  }

  get pos() {
    return { x: this.x, y: this.y };
  }

  update(dt, input) {
    this.invuln = Math.max(0, this.invuln - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.fireCd = Math.max(0, this.fireCd - dt);
    this.shootHeld = !!input.shoot;

    const dir = {
      x: (input.right ? 1 : 0) - (input.left ? 1 : 0),
      y: (input.down ? 1 : 0) - (input.up ? 1 : 0),
    };
    const moving = len(dir) > 0;
    if (moving) norm(dir);

    if (input.dash && this.dashCd <= 0) {
      this.dashDir = moving ? dir : { x: 0, y: -1 };
      this.dashTime = PLAYER.dashTime;
      this.dashCd = PLAYER.dashCooldown;
      this.invuln = Math.max(this.invuln, PLAYER.invulnOnDash);
    }

    let v;
    if (this.dashTime > 0) {
      this.dashTime = Math.max(0, this.dashTime - dt);
      v = scale(this.dashDir, PLAYER.dashSpeed);
    } else {
      v = scale(dir, PLAYER.speed);
    }

    this.x += v.x * dt;
    this.y += v.y * dt;
    const pos = { x: this.x, y: this.y };
    arenaClamp(this.arena, pos, this.r);
    this.x = pos.x;
    this.y = pos.y;
  }

  // Returns true if damage was actually taken.
  hit() {
    if (!this.alive || this.invuln > 0) return false;
    this.hp -= 1;
    this.invuln = PLAYER.invulnOnHit;
    this.dashTime = 0;
    if (this.hp <= 0) this.alive = false;
    return true;
  }
}