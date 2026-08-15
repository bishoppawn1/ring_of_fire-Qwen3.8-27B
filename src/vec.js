// Minimal 2D vector helpers. Vectors are plain {x, y} objects.

export function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
export function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
export function scale(a, s) { return { x: a.x * s, y: a.y * s }; }
export function len(a) { return Math.hypot(a.x, a.y); }
export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function dot(a, b) { return a.x * b.x + a.y * b.y; }

export function norm(a) {
  const l = len(a);
  if (l < 1e-9) return { x: 0, y: 0 };
  return { x: a.x / l, y: a.y / l };
}

export function fromAngle(theta) {
  return { x: Math.cos(theta), y: Math.sin(theta) };
}

export function angleOf(a) {
  return Math.atan2(a.y, a.x);
}

export function rotate(a, theta) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return { x: a.x * c - a.y * s, y: a.x * s + a.y * c };
}

export function clampLen(a, max) {
  const l = len(a);
  if (l <= max || l < 1e-9) return a;
  return scale(a, max / l);
}