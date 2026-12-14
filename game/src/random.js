// Seeded randomness for Duskwater: one small generator so a day, its
// scenery and its fish can be replayed exactly (the screenshot presets
// lean on this), plus the handful of helpers the rest of the game uses.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    // A bell-shaped sample in [-1, 1], for weights and wobbles.
    bell() { return (next() + next() + next()) / 1.5 - 1; },
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Smoothstep easing used by cards, splashes and the sun.
export function ease(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}
