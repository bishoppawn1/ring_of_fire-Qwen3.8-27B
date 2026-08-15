import { Game, STATE } from '../src/game.js';
import { AutoPlayer } from '../src/autoplayer.js';

const DT = 1 / 60;
const seed = Number(process.argv[2] || 1);
const game = new Game({ seed });
const ai = new AutoPlayer();
let lastHit = -100;

for (let t = 0; t < 60 * 90; t++) {
  const hpBefore = game.player.hp;
  ai.think(DT, game);
  const cmd = ai.snapshot();
  game.update(DT, cmd);
  if (game.player.hp < hpBefore && t - lastHit > 40) {
    lastHit = t;
    const p = game.player;
    const near = [];
    for (const b of game.bullets.enemyBullets()) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < 100) near.push(`(dx${Math.round(b.x - p.x)},dy${Math.round(b.y - p.y)},v${Math.round(b.vx)},${Math.round(b.vy)},d${Math.round(d)})`);
    }
    const mv = `${cmd.up ? 'U' : ''}${cmd.down ? 'D' : ''}${cmd.left ? 'L' : ''}${cmd.right ? 'R' : ''}${cmd.dash ? '!' : '-'}`;
    console.log(
      `t=${(t * DT).toFixed(1)} HIT hp=${p.hp} pos(${Math.round(p.x)},${Math.round(p.y)}) mv=${mv} ` +
        `near[${near.join(' ')}] foes[${game.enemies.map((e) => `${e.kind}(${Math.round(e.x)},${Math.round(e.y)})`).join(' ')}]`
    );
  }
  if (game.state === STATE.GAMEOVER) {
    console.log(`DEAD ${(t * DT).toFixed(1)}s floor=${game.floor} kills=${game.kills}`);
    break;
  }
}