// random.js — a tiny seeded random generator (mulberry32) so a ?seed=N run
// stages the same kampung scene every time: same crowd, same laundry, same
// cracks in the dust. The match itself stays live; only the scene layout and
// the staged screenshot states are seeded.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Picks one item from an array with the seeded generator.
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Returns a value in [min, max) from the seeded generator.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Reads ?seed=N from the page URL; falls back to a fixed seed so a plain
// open of the game is deterministic too.
export function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = Number.parseInt(params.get('seed') ?? '1', 10);
  return Number.isFinite(raw) ? Math.abs(raw) || 1 : 1;
}

// Reads ?shot=start|play|end from the page URL; anything else means "play
// the match from the title screen".
export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  return shot === 'start' || shot === 'play' || shot === 'end' ? shot : null;
}
