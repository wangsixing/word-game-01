// The game's state: screens, rounds, moves, the clock and the score. Pure logic — no drawing
// and no input here, so the rules can be driven by the keyboard, the mouse, or a test.
import { MOVE_SLACK, RARE_LETTERS, ROUNDS_PER_GAME, ROUND_SECONDS, SCORE } from './config.js';
import { WORD_SET, letterDiff, pickRound } from './ladder.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** A fresh game: three vaults to crack, one after the other. Nothing is dealt yet — the title
 * screen shows first, and the first round is dealt when the player presses Start. */
export function newGame(random) {
  return {
    screen: SCREEN_TITLE,
    random,
    round: 0,
    totalScore: 0,
    rounds: [],
    best: 0,
    current: '',
    target: '',
    par: 0,
    vault: [],
    vaultStolen: new Set(),
    trail: [],
    typed: '',
    movesUsed: 0,
    movesLeft: 0,
    timeLeft: ROUND_SECONDS,
    roundScore: 0,
    rareBonus: 0,
    feedback: { kind: 'info', text: '' },
    roundOver: null,
  };
}

/** Deal the next round (or, past the last one, leave the game on its end screen). */
export function startRound(game) {
  if (game.round >= ROUNDS_PER_GAME) {
    game.screen = SCREEN_OVER;
    return;
  }
  const usedTargets = new Set(game.rounds.map((round) => round.target));
  const deal = pickRound(game.random, usedTargets);
  game.round += 1;
  game.current = deal.start;
  game.target = deal.target;
  game.par = deal.par;
  game.vault = deal.vault;
  game.vaultStolen = new Set();
  game.trail = [{ word: deal.start, changed: -1 }];
  game.typed = '';
  game.movesUsed = 0;
  game.rareBonus = 0;
  game.movesLeft = deal.par + MOVE_SLACK;
  game.timeLeft = ROUND_SECONDS;
  game.roundScore = 0;
  game.feedback = { kind: 'info', text: `Crack vault ${game.round} of ${ROUNDS_PER_GAME}: walk ${deal.start} to ${deal.target} in ${deal.par} moves.` };
  game.roundOver = null;
  game.screen = SCREEN_PLAY;
}

/** Points the round is worth right now: the base, less the wasted moves, plus the loot. */
export function currentRoundScore(game) {
  const extra = Math.max(0, game.movesUsed - game.par);
  const loot = game.vaultStolen.size * SCORE.perVaultLetter + game.rareBonus;
  return Math.max(0, SCORE.roundBase - extra * SCORE.perExtraMove) + loot;
}

/** Points the round is worth right now: the base, less the wasted moves, plus the loot. */
function roundScoreSoFar(game) {
  return currentRoundScore(game);
}

/**
 * Try to play `word` from the word the player stands on. Returns the feedback to show, and
 * ends the round when the vault opens or the moves (or the clock) run out.
 */
export function submitWord(game, word) {
  const upper = word.toUpperCase();
  if (game.screen !== SCREEN_PLAY || game.roundOver !== null) {
    return { kind: 'info', text: 'Start a round first.' };
  }
  if (upper.length !== 5) {
    game.feedback = { kind: 'info', text: 'Type all five letters, then press Enter.' };
    return game.feedback;
  }
  if (upper === game.current) {
    game.feedback = { kind: 'bad', text: 'That is the word you are standing on — change one letter.' };
    return game.feedback;
  }
  const changed = letterDiff(upper, game.current);
  if (changed !== 1) {
    game.feedback = { kind: 'bad', text: `Changed ${changed} letters — change exactly one.` };
    return game.feedback;
  }
  if (!WORD_SET.has(upper)) {
    game.feedback = { kind: 'bad', text: `${upper} is not a real word — the vault only takes real words.` };
    return game.feedback;
  }
  // A legal step: walk the ladder.
  const changedIndex = [...upper].findIndex((letter, index) => letter !== game.current[index]);
  game.trail.push({ word: upper, changed: changedIndex });
  game.current = upper;
  game.movesUsed += 1;
  game.movesLeft -= 1;
  let rare = 0;
  for (const letter of upper) if (RARE_LETTERS.has(letter)) rare += 1;
  game.rareBonus += rare * SCORE.perRareLetter;
  const newlyStolen = [];
  for (const letter of upper) {
    if (game.vault.includes(letter) && !game.vaultStolen.has(letter)) {
      game.vaultStolen.add(letter);
      newlyStolen.push(letter);
    }
  }
  if (game.current === game.target && game.vaultStolen.size === game.vault.length) {
    return finishRound(game, true);
  }
  if (game.movesLeft <= 0) {
    return finishRound(game, false, 'Out of moves — the vault slammed shut.');
  }
  if (game.current === game.target) {
    game.feedback = {
      kind: 'vault',
      text: `You reached ${game.target} — but a vault letter is still locked. Walk away and steal it, then come back.`,
    };
    return game.feedback;
  }
  const stolenNote = newlyStolen.length > 0 ? ` 🔒 Stole vault letter ${newlyStolen.join(' + ')} (+${newlyStolen.length * SCORE.perVaultLetter})!` : '';
  const rareNote = rare > 0 ? ` Rare letters +${rare * SCORE.perRareLetter}.` : '';
  game.feedback = { kind: 'good', text: `${upper} — a clean step.${stolenNote}${rareNote}` };
  return game.feedback;
}

/** Tick the round clock; a round ends when it hits zero. */
export function tick(game, seconds) {
  if (game.screen !== SCREEN_PLAY || game.roundOver !== null) return;
  game.timeLeft = Math.max(0, game.timeLeft - seconds);
  if (game.timeLeft <= 0) finishRound(game, false, 'Time ran out — the vault slammed shut.');
}

/** Close a round out, bank its score, and move on (or end the game after the last vault). */
export function finishRound(game, won, reason) {
  const timeBonus = won ? Math.ceil(game.timeLeft) * SCORE.perSecondLeft : 0;
  game.roundScore = roundScoreSoFar(game) + timeBonus;
  game.totalScore += game.roundScore;
  const record = {
    start: game.trail[0].word,
    target: game.target,
    par: game.par,
    moves: game.movesUsed,
    vault: game.vault.slice(),
    stolen: game.vaultStolen.size,
    won,
    score: game.roundScore,
    reason: won ? 'Vault cracked!' : reason ?? 'Round over.',
  };
  game.rounds.push(record);
  game.roundOver = record;
  game.feedback = won
    ? { kind: 'good', text: `Vault cracked! ${game.roundScore} points — ${timeBonus} of them for the ${Math.ceil(game.timeLeft)} seconds to spare.` }
    : { kind: 'bad', text: record.reason };
  if (game.round >= ROUNDS_PER_GAME) {
    game.screen = SCREEN_OVER;
  }
  return game.feedback;
}

/** What the end screen shows: the three rounds, the total, and whether it beats the best. */
export function endSummary(game) {
  return {
    total: game.totalScore,
    rounds: game.rounds,
    vaults: game.rounds.filter((round) => round.won).length,
  };
}
