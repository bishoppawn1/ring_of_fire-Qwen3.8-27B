// Circular arena (see index.html canvas size for the default layout).

export const ARENA_CX = 360;
export const ARENA_CY = 360;
export const ARENA_R = 300;

export function makeArena() {
  return {
    cx: ARENA_CX,
    cy: ARENA_CY,
    r: ARENA_R,
    center: { x: ARENA_CX, y: ARENA_CY },
  };
}

// Is a body of radius r fully inside the arena?
export function arenaContains(arena, p, r) {
  return Math.hypot(p.x - arena.cx, p.y - arena.cy) + r <= arena.r;
}

// Push a body of radius r back inside the arena boundary (mutates p).
export function arenaClamp(arena, p, r) {
  const dx = p.x - arena.cx;
  const dy = p.y - arena.cy;
  const d = Math.hypot(dx, dy);
  const max = arena.r - r;
  if (d > max && d > 1e-9) {
    p.x = arena.cx + (dx / d) * max;
    p.y = arena.cy + (dy / d) * max;
  }
  return p;
}

// Point on the rim (offset inward by r), angle from RNG.
export function arenaRimPoint(arena, rng, r) {
  const a = rng.angle();
  return {
    x: arena.cx + Math.cos(a) * (arena.r - r - 10),
    y: arena.cy + Math.sin(a) * (arena.r - r - 10),
  };
}