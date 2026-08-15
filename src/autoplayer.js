// A simple dodge AI implementing the same input interface as the keyboard.
// Used by the test suite to drive full runs headlessly, and by the browser
// (?auto=1) so a human can watch the game play itself.
//
// Strategy: dodge perpendicular to enemy bullet trajectories. A bullet is
// dangerous along its line of travel, so we push ourselves to the side of
// that line, and dash when a bullet is about to pass through us or when we
// are sitting in a dense bullet cloud.

import { ScriptedInput, emptyInput } from './input.js';

function setAxis(cmd, dir) {
  if (dir.x > 0.2) cmd.right = true;
  else if (dir.x < -0.2) cmd.left = true;
  if (dir.y > 0.2) cmd.down = true;
  else if (dir.y < -0.2) cmd.up = true;
}

export class AutoPlayer extends ScriptedInput {
  constructor(opts = {}) {
    super();
    this.aggressive = opts.aggressive ?? true;
    this.restartOnEnd = opts.restartOnEnd ?? false;
    this.dashCdLocal = 0;
  }

  // Inspect the game and set this.cmd. Call once per tick, before game.update.
  think(dt, game) {
    this.dashCdLocal = Math.max(0, this.dashCdLocal - dt);
    const cmd = emptyInput();

    if (game.state === 'menu') {
      cmd.shoot = true;
      this.cmd = cmd;
      return cmd;
    }
    if (game.state === 'gameover' || game.state === 'victory') {
      if (this.restartOnEnd) cmd.restart = true;
      this.cmd = cmd;
      return cmd;
    }

    const p = game.player;
    let threat = null;
    const field = { x: 0, y: 0 };
    const cloudDir = { x: 0, y: 0 };
    let cloud = 0;

    for (const b of game.bullets.enemyBullets()) {
      const speed = Math.hypot(b.vx, b.vy);
      if (speed < 1) continue;
      const nx = b.vx / speed;
      const ny = b.vy / speed;
      const rx = p.x - b.x;
      const ry = p.y - b.y;
      const ahead = rx * nx + ry * ny;

      if (ahead > 0 && ahead < 320) {
        const cross = nx * ry - ny * rx;
        const side = Math.abs(cross);
        if (side < 90) {
          const s = cross >= 0 ? 1 : -1;
          const weight = (1 - side / 90) * (1 - ahead / 320) * 1.3;
          field.x += -ny * s * weight;
          field.y += nx * s * weight;
        }
        if (ahead < 60 && side < 45 && (!threat || ahead < threat.ahead)) {
          threat = { ahead, cross, nx, ny };
        }
      }

      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 60) {
        const w = ((1 - d / 60) * 2) / Math.max(d, 12);
        field.x -= (dx / d) * w;
        field.y -= (dy / d) * w;
        cloudDir.x += dx / d;
        cloudDir.y += dy / d;
        cloud += 1;
      }
    }

    let dashDir = null;
    if (this.dashCdLocal <= 0 && p.dashCd <= 0) {
      if (cloud >= 3) {
        const l = Math.hypot(cloudDir.x, cloudDir.y);
        if (l > 0.5) dashDir = { x: -cloudDir.x / l, y: -cloudDir.y / l };
      } else if (threat) {
        const s = threat.cross >= 0 ? 1 : -1;
        dashDir = { x: -threat.ny * s, y: threat.nx * s };
      }
    }

    if (dashDir) {
      cmd.dash = true;
      this.dashCdLocal = 0.7;
      setAxis(cmd, dashDir);
    } else {
      const toCx = game.arena.cx - p.x;
      const toCy = game.arena.cy - p.y;
      const toCl = Math.hypot(toCx, toCy) || 1;
      const move = {
        x: field.x + (toCx / toCl) * 0.45,
        y: field.y + (toCy / toCl) * 0.45,
      };
      const ml = Math.hypot(move.x, move.y);
      if (ml > 1e-6) setAxis(cmd, { x: move.x / ml, y: move.y / ml });
    }

    cmd.shoot = this.aggressive;
    this.cmd = cmd;
    return cmd;
  }
}