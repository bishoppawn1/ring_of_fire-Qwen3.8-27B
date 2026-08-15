// Input abstraction. The game only ever sees a per-tick snapshot:
//   { up, down, left, right, shoot, dash, restart }
// Movement/shoot are held state; dash/restart are edge-triggered (one tick).
// KeyboardInput reads real key events; ScriptedInput is driven by code
// (tests, auto player) so nothing requires a human at the keyboard.

export function emptyInput() {
  return {
    up: false, down: false, left: false, right: false,
    shoot: false, dash: false, restart: false,
  };
}

const KEY_MAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'shoot', KeyJ: 'shoot',
  ShiftLeft: 'dash', ShiftRight: 'dash', KeyK: 'dash',
  KeyR: 'restart',
};

export class KeyboardInput {
  constructor() {
    this.held = emptyInput();
    this.edges = { dash: false, restart: false };
    this.target = null;
    this.handlers = {
      down: (e) => this.onDown(e),
      up: (e) => this.onUp(e),
      blur: () => { this.held = emptyInput(); },
    };
  }

  attach(target) {
    this.target = target;
    target.addEventListener('keydown', this.handlers.down);
    target.addEventListener('keyup', this.handlers.up);
    target.addEventListener('blur', this.handlers.blur);
  }

  detach() {
    if (!this.target) return;
    this.target.removeEventListener('keydown', this.handlers.down);
    this.target.removeEventListener('keyup', this.handlers.up);
    this.target.removeEventListener('blur', this.handlers.blur);
    this.target = null;
  }

  onDown(e) {
    const k = KEY_MAP[e.code];
    if (!k) return;
    if (e.preventDefault) e.preventDefault();
    if (k === 'dash' || k === 'restart') {
      if (!e.repeat) this.edges[k] = true;
      return;
    }
    this.held[k] = true;
  }

  onUp(e) {
    const k = KEY_MAP[e.code];
    if (!k || k === 'dash' || k === 'restart') return;
    this.held[k] = false;
  }

  // Call once per tick; reads dash/restart edges consume them.
  snapshot() {
    const snap = { ...this.held, dash: this.edges.dash, restart: this.edges.restart };
    this.edges.dash = false;
    this.edges.restart = false;
    return snap;
  }
}

export class ScriptedInput {
  constructor() {
    this.cmd = emptyInput();
  }

  set(partial) {
    Object.assign(this.cmd, partial);
  }

  snapshot() {
    const snap = { ...this.cmd };
    this.cmd.dash = false;
    this.cmd.restart = false;
    return snap;
  }
}