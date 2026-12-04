// Boot and game loop: a fixed-step update (60 a second) and a canvas that scales to the
// window while the game itself always plays on a 1280x720 logical field.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { makeRandom, seedFromQuery } from './random.js';
import { SCREEN_OVER, newGame, startRound, tick } from './world.js';
import { render } from './render.js';
import { handleClick, handleKey } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = seedFromQuery(location.search);
const shot = params.get('shot');

let game = newGame(makeRandom(seed));
game.best = readBest();

if (shot !== null) {
  stageShot(shot, game);
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(game.best));
  } catch {
    // Private mode or a file URL: the best score simply does not persist.
  }
}

/** Fit the canvas to the window; the game draws in logical 1280x720 coordinates. */
function resize() {
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}

function draw() {
  render(ctx, game);
  const line =
    game.screen === 'title'
      ? 'Letter Thief. Change one letter at a time to walk from the start word to the target word and steal the vault letters.'
      : game.screen === 'play'
        ? `${game.feedback.text} Moves left ${game.movesLeft}. ${Math.ceil(game.timeLeft)} seconds left.`
        : `Game over. Total score ${game.totalScore}.`;
  if (statusLine.textContent !== line) statusLine.textContent = line;
}

function act(action) {
  if (action === 'start' || action === 'next') {
    startRound(game);
  } else if (action === 'restart') {
    game = newGame(makeRandom((Date.now() % 2147483647) >>> 0));
    game.best = readBest();
  }
  if (game.screen === SCREEN_OVER && game.totalScore > game.best) {
    game.best = game.totalScore;
    saveBest();
  }
  draw();
}

window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
  act(handleKey(game, event.key));
});

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
  const y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
  act(handleClick(game, x, y));
});

window.addEventListener('resize', () => {
  resize();
  draw();
});

resize();
draw();

// In a screenshot scene the frame is frozen: the clock never runs, so the same seed always
// gives the same picture. In normal play the fixed-step loop ticks the round clock.
if (shot === null) {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    accumulator += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (accumulator >= STEP) {
      tick(game, STEP);
      accumulator -= STEP;
    }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// For local testing and debugging from the console.
window.__letterThief = { get game() { return game; } };
