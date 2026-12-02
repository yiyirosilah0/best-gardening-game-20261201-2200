// Sproutwick — a four-season gardening game.
// A tiny seeded RNG (mulberry32) so shot scenes and tests stage identically every run.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick an integer in [min, max) from a seeded RNG.
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min));
}

// Shuffle a copy of an array with a seeded RNG (Fisher–Yates).
export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
