// Deterministic seeded RNG (mulberry32) so every run is reproducible from its seed.
export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export class Rng {
  constructor(seed) { this.s = (typeof seed === 'string' ? hashSeed(seed) : seed >>> 0) || 1; }
  next() {
    this.s = (this.s + 0x6D2B79F5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  sample(arr, n) { return this.shuffle(arr).slice(0, n); }
}
export function seedWord(rng) {
  const a = ['GLOAM', 'ATLAS', 'EMBER', 'FROST', 'THORN', 'VELVET', 'COPPER', 'SABLE', 'IVORY', 'AMBER'];
  const b = ['FOX', 'MAP', 'KEY', 'STAR', 'MOON', 'PAGE', 'ROAD', 'BELL', 'WING', 'ROOT'];
  return rng.pick(a) + '-' + rng.pick(b) + '-' + rng.int(100, 999);
}
