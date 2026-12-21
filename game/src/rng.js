// Deterministic seeded PRNG (Mulberry32 + FNV-1a tuple hashing) and 1D value noise.

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function hashTuple(...values) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    const n = typeof v === 'string' ? hashString(v) : (Number(v) | 0);
    h ^= (n & 0xff);
    h = Math.imul(h, 16777619) >>> 0;
    h ^= ((n >>> 8) & 0xff);
    h = Math.imul(h, 16777619) >>> 0;
    h ^= ((n >>> 16) & 0xff);
    h = Math.imul(h, 16777619) >>> 0;
    h ^= ((n >>> 24) & 0xff);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function sortieSeed(routeIdx, seasonIdx, contractIdx, extraSeed = 1) {
  return hashTuple('BALLAST_LANTERNS_V1', routeIdx, seasonIdx, contractIdx, extraSeed);
}

export class SeededRng {
  constructor(seed = 1) {
    this.seed = (seed >>> 0) || 1;
    this.state = this.seed;
  }

  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + (max - min) * this.next();
  }

  int(min, maxInclusive) {
    return Math.floor(this.range(min, maxInclusive + 1));
  }

  chance(probability) {
    return this.next() < probability;
  }

  pick(list) {
    if (!list || list.length === 0) return undefined;
    return list[Math.floor(this.next() * list.length)];
  }

  weightedPick(list, weightFn) {
    let total = 0;
    for (let i = 0; i < list.length; i++) {
      total += Math.max(0, weightFn(list[i], i));
    }
    if (total <= 0) return this.pick(list);
    let roll = this.next() * total;
    for (let i = 0; i < list.length; i++) {
      roll -= Math.max(0, weightFn(list[i], i));
      if (roll <= 0) return list[i];
    }
    return list[list.length - 1];
  }

  shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  fork(salt) {
    return new SeededRng(hashTuple(this.seed, salt, (this.state >>> 0)));
  }
}

export function noise1D(x, seed = 1337) {
  const xi = Math.floor(x);
  const xf = x - xi;
  const u = xf * xf * (3 - 2 * xf);
  const a = (hashTuple(xi, seed) & 0xffff) / 65535;
  const b = (hashTuple(xi + 1, seed) & 0xffff) / 65535;
  return (a + (b - a) * u) * 2 - 1;
}

export function fbm1D(x, seed = 1337, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise1D(x * freq, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / (norm || 1);
}
