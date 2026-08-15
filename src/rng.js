// Deterministic PRNG (mulberry32). All game randomness flows through here
// so that a run is fully reproducible from a seed.

export class RNG {
  constructor(seed = 1) {
    this.seed = seed >>> 0;
    this.state = this.seed;
  }

  // uniform float in [0, 1)
  next() {
    let a = (this.state += 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + (max - min) * this.next();
  }

  // inclusive integer in [min, max]
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  pick(arr) {
    return arr[this.int(0, arr.length - 1)];
  }

  angle() {
    return this.next() * Math.PI * 2;
  }

  sign() {
    return this.next() < 0.5 ? -1 : 1;
  }

  clone() {
    const r = new RNG(this.seed);
    r.state = this.state;
    return r;
  }
}