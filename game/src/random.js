// A tiny seeded random source (mulberry32), so a screenshot seed always stages the same round.

/** Make a random function from a 32-bit seed. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random integer in [min, max). */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min));
}

/** One random element of an array. */
export function randomPick(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** A shuffled copy of an array (Fisher-Yates, driven by the seeded random). */
export function shuffled(random, items) {
  const copy = items.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = copy[index];
    copy[index] = copy[other];
    copy[other] = held;
  }
  return copy;
}

/** A seed from the page's ?seed= query, or a fresh one from the clock. */
export function seedFromQuery(search) {
  const params = new URLSearchParams(search);
  const raw = params.get('seed');
  const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
  if (Number.isInteger(parsed)) return parsed >>> 0;
  return (Date.now() % 2147483647) >>> 0;
}
