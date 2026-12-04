// The ladder itself: which words join to which, the shortest path between two words, and how
// a round is picked. Two words are one step apart when they differ in exactly one letter.
import { WORDS } from './words.js';
import { randomPick, shuffled } from './random.js';

export const WORD_SET = new Set(WORDS);

/** Every word one letter away from `word` that is in the list. */
export function neighbours(word) {
  const out = [];
  for (let index = 0; index < 5; index += 1) {
    for (let code = 65; code <= 90; code += 1) {
      const next = word.slice(0, index) + String.fromCharCode(code) + word.slice(index + 1);
      if (next !== word && WORD_SET.has(next)) out.push(next);
    }
  }
  return out;
}

/** How many letters differ between two words. */
export function letterDiff(a, b) {
  let count = 0;
  for (let index = 0; index < 5; index += 1) if (a[index] !== b[index]) count += 1;
  return count;
}

/** The shortest ladder from `from` to `to` (both ends included), or null when unjoined. */
export function shortestPath(from, to) {
  if (from === to) return [from];
  const cameFrom = new Map([[from, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const next of neighbours(current)) {
      if (cameFrom.has(next)) continue;
      cameFrom.set(next, current);
      if (next === to) {
        const path = [to];
        let step = to;
        while (cameFrom.get(step) !== null) {
          step = cameFrom.get(step);
          path.unshift(step);
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

/** The biggest connected web of the list, found once at load; every round is drawn from it. */
export function biggestComponent() {
  const seen = new Set();
  let biggest = [];
  for (const word of WORDS) {
    if (seen.has(word)) continue;
    const stack = [word];
    seen.add(word);
    const component = [];
    while (stack.length > 0) {
      const current = stack.pop();
      component.push(current);
      for (const next of neighbours(current)) {
        if (!seen.has(next)) {
          seen.add(next);
          stack.push(next);
        }
      }
    }
    if (component.length > biggest.length) biggest = component;
  }
  return biggest;
}

const WEB = biggestComponent();

/**
 * Pick one round: a start and a target 3–5 steps apart on the shortest path, the par for the
 * round, and two vault letters — letters the player must steal by playing a word that holds
 * them, taken from the shortest path's middle words and never from the target itself.
 */
export function pickRound(random, usedTargets) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const start = randomPick(random, WEB);
    const distances = new Map([[start, 0]]);
    const queue = [start];
    while (queue.length > 0) {
      const current = queue.shift();
      for (const next of neighbours(current)) {
        if (!distances.has(next)) {
          distances.set(next, distances.get(current) + 1);
          queue.push(next);
        }
      }
    }
    const candidates = [];
    for (const [word, distance] of distances) {
      if (distance >= 3 && distance <= 5 && !usedTargets.has(word)) candidates.push(word);
    }
    if (candidates.length === 0) continue;
    const target = randomPick(random, candidates);
    const path = shortestPath(start, target);
    if (path === null) continue;
    const par = path.length - 1;
    // Vault letters: letters on the path's middle words that the target does not hold.
    const middle = path.slice(1, -1);
    const counts = new Map();
    for (const word of middle) {
      for (const letter of new Set(word)) {
        if (!target.includes(letter)) counts.set(letter, (counts.get(letter) ?? 0) + 1);
      }
    }
    const vault = shuffled(random, [...counts.entries()])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([letter]) => letter);
    if (vault.length < 2) continue;
    return { start, target, par, path, vault };
  }
  // The web is big enough that the loop above always lands; this is only a guard.
  return { start: 'LIGHT', target: 'NIGHT', par: 1, path: ['LIGHT', 'NIGHT'], vault: ['G', 'H'] };
}
