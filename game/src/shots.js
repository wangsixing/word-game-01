// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh game, so every frame is what a short game really looks like and the same seed
// always gives the same frame. The play scene stops two steps into a round; the end scene
// plays a whole winning round (a small search finds the shortest ladder that also steals
// every vault letter) and leaves the round-result panel up.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, finishRound, newGame, startRound, submitWord } from './world.js';
import { neighbours, shortestPath } from './ladder.js';

/** The shortest ladder from the round's start that ends on the target with every vault letter stolen. */
function solveWin(game) {
  const allMask = (1 << game.vault.length) - 1;
  const maskOf = (word) => {
    let mask = 0;
    game.vault.forEach((letter, index) => {
      if (word.includes(letter)) mask |= 1 << index;
    });
    return mask;
  };
  const startKey = `${game.current}|0`;
  const cameFrom = new Map([[startKey, null]]);
  const queue = [[game.current, 0]];
  let goal = null;
  while (queue.length > 0) {
    const [word, mask] = queue.shift();
    if (word === game.target && mask === allMask) {
      goal = [word, mask];
      break;
    }
    for (const next of neighbours(word)) {
      const nextMask = mask | maskOf(next);
      const key = `${next}|${nextMask}`;
      if (cameFrom.has(key)) continue;
      cameFrom.set(key, [word, mask]);
      queue.push([next, nextMask]);
    }
  }
  if (goal === null) return null;
  const words = [];
  let step = goal;
  while (step !== null) {
    words.unshift(step[0]);
    step = cameFrom.get(`${step[0]}|${step[1]}`);
  }
  return words.slice(1);
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }
  // Deal a round only when the game has not started one yet (a fresh game on its title
  // screen); otherwise play on the round already in progress.
  if (game.round === 0) startRound(game);
  if (name === 'play') {
    const path = shortestPath(game.current, game.target);
    if (path !== null && path.length > 3) {
      submitWord(game, path[1]);
      submitWord(game, path[2]);
      game.typed = path[3].slice(0, 3);
    } else if (path !== null && path.length > 2) {
      submitWord(game, path[1]);
      game.typed = path[2].slice(0, 2);
    }
    return { screen: SCREEN_PLAY };
  }
  const winning = solveWin(game);
  if (winning !== null) {
    for (const word of winning) submitWord(game, word);
  } else {
    // No ladder steals every vault letter (rare): end the round on the clock instead, so the
    // frame still shows a real end-of-round panel.
    finishRound(game, false, 'Time ran out — the vault slammed shut.');
  }
  return { screen: game.screen };
}

// Re-exported so main.js can tell the title screen from a staged one without importing world.
export { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE };
