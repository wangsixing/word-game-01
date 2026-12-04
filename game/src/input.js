// Keyboard and mouse: what a press or a click does to the game. The clickable rectangles
// (buttons, on-screen keys) live in render.js so the picture and the hit test never drift apart.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, submitWord } from './world.js';
import { buttonRects } from './render.js';

/** The action main.js should take after a key: start, next round, restart, or nothing. */
export function handleKey(game, key) {
  if (game.screen === SCREEN_TITLE) {
    if (key === 'Enter' || key === ' ') return 'start';
    return 'none';
  }
  if (game.screen === SCREEN_OVER) {
    if (key === 'Enter' || key === 'r' || key === 'R') return 'restart';
    return 'none';
  }
  if (game.screen !== SCREEN_PLAY) return 'none';
  if (game.roundOver !== null) {
    if (key === 'Enter' || key === ' ') return 'next';
    return 'none';
  }
  if (key === 'Enter') {
    submitWord(game, game.typed);
    game.typed = '';
    return 'none';
  }
  if (key === 'Backspace') {
    game.typed = game.typed.slice(0, -1);
    return 'none';
  }
  if (key === 'Escape') {
    game.typed = '';
    return 'none';
  }
  if (/^[a-zA-Z]$/.test(key) && game.typed.length < 5) {
    game.typed += key.toUpperCase();
  }
  return 'none';
}

/** The action main.js should take after a click at logical canvas coordinates (x, y). */
export function handleClick(game, x, y) {
  for (const button of buttonRects(game)) {
    if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) {
      return pressButton(game, button.id);
    }
  }
  return 'none';
}

/** What pressing a named button does. On-screen keys type; the rest mirror the keyboard. */
function pressButton(game, id) {
  if (id === 'start') return 'start';
  if (id === 'next') return 'next';
  if (id === 'restart') return 'restart';
  if (id === 'enter') {
    submitWord(game, game.typed);
    game.typed = '';
    return 'none';
  }
  if (id === 'backspace') {
    game.typed = game.typed.slice(0, -1);
    return 'none';
  }
  if (id.startsWith('key-')) {
    const letter = id.slice(4);
    if (game.screen === SCREEN_PLAY && game.roundOver === null && game.typed.length < 5) {
      game.typed += letter;
    }
    return 'none';
  }
  return 'none';
}
