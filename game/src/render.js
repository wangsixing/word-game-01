// Everything the player sees, drawn on one canvas. Every screen is built to read at a glance:
// the title screen carries the rules, the play screen carries the ladder and the feedback, and
// the end screen carries the score. The clickable rectangles are exported for input.js.
import { FIELD, FONT, PALETTE } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, currentRoundScore } from './world.js';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const KEY_W = 44;
const KEY_H = 44;
const KEY_GAP = 5;
const KEY_Y = [556, 605, 654];

/** Rounded rectangle path (works everywhere; ctx.roundRect is newer). */
function roundRectPath(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fillRoundRect(ctx, x, y, w, h, radius, color) {
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight ?? 600} ${size}px ${FONT}`;
  ctx.textAlign = align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** Five letter tiles in a row; `changed` (0–4) is drawn in teal, the rest in tile colours. */
function wordTiles(ctx, word, x, y, size, changed, dim) {
  const gap = 5;
  const total = 5 * size + 4 * gap;
  let left = x - total / 2;
  for (let index = 0; index < 5; index += 1) {
    const letter = word[index] ?? '';
    const isChanged = index === changed;
    fillRoundRect(ctx, left, y, size, size, 7, isChanged ? PALETTE.tileCurrent : PALETTE.tile);
    ctx.strokeStyle = isChanged ? PALETTE.teal : PALETTE.tileEdge;
    ctx.lineWidth = isChanged ? 2.5 : 1.5;
    roundRectPath(ctx, left, y, size, size, 7);
    ctx.stroke();
    if (letter !== '') {
      text(ctx, letter, left + size / 2, y + size / 2 + 1, Math.round(size * 0.58), dim ? PALETTE.muted : PALETTE.text, 700);
    }
    left += size + gap;
  }
}

/** A labelled button; returns nothing — its rectangle is recomputed by buttonRects. */
function button(ctx, rect, label, fill, labelColor) {
  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12, fill);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 22, labelColor ?? '#14100a', 700);
}

function header(ctx, game) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, '🔒 LETTER THIEF', 60, 30, 26, PALETTE.gold, 800, 'left');
  if (game.screen === SCREEN_PLAY) {
    text(ctx, `VAULT ${game.round} / 3`, 640, 30, 20, PALETTE.muted, 700);
    text(ctx, `SCORE ${game.totalScore}`, 1000, 30, 20, PALETTE.text, 700, 'right');
    const seconds = Math.ceil(game.timeLeft);
    const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    text(ctx, `⏱ ${clock}`, 1220, 30, 20, game.timeLeft <= 15 ? PALETTE.red : PALETTE.text, 700, 'right');
  }
}

/** The vault letters: gold padlocks while locked, green ticks once stolen. */
function vaultPanel(ctx, game, x, y) {
  text(ctx, 'VAULT LETTERS — steal them by playing a word that holds them', x, y, 15, PALETTE.muted, 600);
  const size = 34;
  const gap = 10;
  const total = game.vault.length * (size + gap) - gap;
  let left = x - total / 2;
  for (const letter of game.vault) {
    const stolen = game.vaultStolen.has(letter);
    fillRoundRect(ctx, left, y + 16, size, size, 8, stolen ? '#1d3a28' : '#3a2f10');
    ctx.strokeStyle = stolen ? PALETTE.green : PALETTE.gold;
    ctx.lineWidth = 2;
    roundRectPath(ctx, left, y + 16, size, size, 8);
    ctx.stroke();
    text(ctx, (stolen ? '✓ ' : '🔒 ') + letter, left + size / 2, y + 16 + size / 2 + 1, 19, stolen ? PALETTE.green : PALETTE.gold, 700);
    left += size + gap;
  }
}

function drawTitle(ctx, game) {
  header(ctx, game);
  text(ctx, '🔒 LETTER THIEF 🔒', 640, 100, 56, PALETTE.gold, 800);
  text(ctx, 'A word-ladder heist in three vaults', 640, 148, 22, PALETTE.text, 600);
  fillRoundRect(ctx, 290, 180, 700, 290, 16, PALETTE.panel);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, 290, 180, 700, 290, 16);
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 208, 20, PALETTE.teal, 700);
  const rules = [
    'Walk the ladder: change exactly ONE letter to reach the next word.',
    'Every step must be a real English word — LIGHT → NIGHT → MIGHT …',
    'Crack the vault: reach the TARGET word in the fewest moves.',
    'Twist: steal the gold VAULT LETTERS first, by playing a word that holds them.',
    'Score: 1000 a vault, less for wasted moves, +25 a stolen letter, +5 a second spared.',
  ];
  rules.forEach((rule, index) => {
    text(ctx, rule, 640, 246 + index * 34, 17, PALETTE.text, 500);
  });
  text(ctx, 'Type letters · Enter to play a word · Backspace to fix it · or click the keys below', 640, 496, 17, PALETTE.muted, 600);
  button(ctx, { x: 510, y: 530, w: 260, h: 60 }, '▶  START THE HEIST', PALETTE.gold);
  if (game.best > 0) text(ctx, `Best score: ${game.best}`, 640, 626, 18, PALETTE.muted, 600);
  text(ctx, 'Three vaults · 120 seconds each · no moves wasted', 640, 668, 15, PALETTE.muted, 500);
}

function drawPlay(ctx, game) {
  header(ctx, game);
  // Target strip.
  text(ctx, 'TARGET', 640, 76, 16, PALETTE.muted, 700);
  wordTiles(ctx, game.target, 640, 92, 44, -1, false);
  vaultPanel(ctx, game, 640, 150);
  // The ladder, left: every word played, the changed letter lit up.
  text(ctx, 'THE LADDER', 80, 214, 16, PALETTE.muted, 700, 'left');
  const rowHeight = 30;
  const top = 222;
  game.trail.forEach((step, index) => {
    const y = top + index * rowHeight;
    const isCurrent = index === game.trail.length - 1;
    text(ctx, String(index + 1).padStart(2, '0'), 206, y + 13, 14, PALETTE.muted, 600, 'right');
    wordTiles(ctx, step.word, 300, y, 26, step.changed, !isCurrent);
    if (isCurrent) text(ctx, '◀ you are here', 390, y + 13, 14, PALETTE.teal, 600, 'left');
  });
  // Info cards, right.
  const cards = [
    ['START', game.trail[0]?.word ?? ''],
    ['PAR', `${game.par} moves`],
    ['MOVES LEFT', String(Math.max(0, game.movesLeft))],
    ['VAULT LETTERS STOLEN', `${game.vaultStolen.size} / ${game.vault.length}`],
    ['THIS VAULT', `${currentRoundScore(game)} pts so far`],
  ];
  cards.forEach(([label, value], index) => {
    const y = 222 + index * 44;
    fillRoundRect(ctx, 660, y, 560, 36, 9, PALETTE.panel);
    text(ctx, label, 678, y + 18, 15, PALETTE.muted, 600, 'left');
    text(ctx, value, 1202, y + 18, 18, label === 'MOVES LEFT' && game.movesLeft <= 2 ? PALETTE.red : PALETTE.text, 700, 'right');
  });
  // Feedback banner.
  const feedback = game.feedback;
  const feedbackColor = feedback.kind === 'good' ? PALETTE.green : feedback.kind === 'bad' ? PALETTE.red : feedback.kind === 'vault' ? PALETTE.gold : PALETTE.muted;
  text(ctx, feedback.text, 640, 478, 19, feedbackColor, 600);
  // Typed word slots.
  wordTiles(ctx, game.typed.padEnd(5, ' '), 640, 496, 46, -1, false);
  drawKeyboard(ctx, game);
  if (game.roundOver !== null && game.round < 3) drawRoundOver(ctx, game);
}

function drawKeyboard(ctx, game) {
  const dimmed = game.roundOver !== null;
  KEY_ROWS.forEach((row, rowIndex) => {
    const width = row.length * KEY_W + (row.length - 1) * KEY_GAP;
    let left = (FIELD.width - width) / 2;
    for (const letter of row) {
      fillRoundRect(ctx, left, KEY_Y[rowIndex], KEY_W, KEY_H, 8, dimmed ? '#141b29' : PALETTE.tile);
      ctx.strokeStyle = PALETTE.tileEdge;
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, left, KEY_Y[rowIndex], KEY_W, KEY_H, 8);
      ctx.stroke();
      text(ctx, letter, left + KEY_W / 2, KEY_Y[rowIndex] + KEY_H / 2 + 1, 20, dimmed ? PALETTE.muted : PALETTE.text, 700);
      left += KEY_W + KEY_GAP;
    }
  });
  const row3Width = KEY_ROWS[2].length * KEY_W + (KEY_ROWS[2].length - 1) * KEY_GAP;
  const row3Left = (FIELD.width - row3Width) / 2;
  fillRoundRect(ctx, row3Left - 118, KEY_Y[2], 108, KEY_H, 8, dimmed ? '#141b29' : '#2e4a6e');
  text(ctx, 'ENTER ⏎', row3Left - 64, KEY_Y[2] + KEY_H / 2 + 1, 16, dimmed ? PALETTE.muted : PALETTE.text, 700);
  fillRoundRect(ctx, row3Left + row3Width + 10, KEY_Y[2], 108, KEY_H, 8, dimmed ? '#141b29' : '#2e4a6e');
  text(ctx, '⌫ DEL', row3Left + row3Width + 64, KEY_Y[2] + KEY_H / 2 + 1, 16, dimmed ? PALETTE.muted : PALETTE.text, 700);
}

function drawRoundOver(ctx, game) {
  const record = game.roundOver;
  ctx.fillStyle = 'rgba(8, 12, 20, 0.82)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  fillRoundRect(ctx, 340, 150, 600, 400, 18, PALETTE.panel);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRectPath(ctx, 340, 150, 600, 400, 18);
  ctx.stroke();
  text(ctx, record.won ? '🔓 VAULT CRACKED!' : '🔒 VAULT SHUT', 640, 200, 34, record.won ? PALETTE.green : PALETTE.red, 800);
  text(ctx, `${record.start} → ${record.target} in ${record.moves} moves (par ${record.par})`, 640, 250, 20, PALETTE.text, 600);
  text(ctx, `Vault letters stolen: ${record.stolen} / ${record.vault.length}  ·  Round score: ${record.score}`, 640, 290, 19, PALETTE.text, 600);
  text(ctx, record.reason, 640, 330, 18, PALETTE.muted, 600);
  text(ctx, `Total score: ${game.totalScore}`, 640, 380, 22, PALETTE.gold, 700);
  button(ctx, { x: 490, y: 430, w: 300, h: 60 }, 'NEXT VAULT  ▶', PALETTE.gold);
  text(ctx, 'or press Enter', 640, 516, 15, PALETTE.muted, 500);
}

function drawOver(ctx, game) {
  header(ctx, game);
  const vaults = game.rounds.filter((round) => round.won).length;
  text(ctx, vaults === 3 ? '🏆 CLEAN GETAWAY!' : vaults > 0 ? '🔓 HEIST OVER' : '🚨 HEIST FAILED', 640, 96, 44, vaults === 3 ? PALETTE.gold : PALETTE.text, 800);
  text(ctx, `You cracked ${vaults} of 3 vaults`, 640, 148, 20, PALETTE.muted, 600);
  text(ctx, `${game.totalScore}`, 640, 226, 72, PALETTE.gold, 800);
  text(ctx, 'TOTAL SCORE', 640, 272, 16, PALETTE.muted, 700);
  if (game.best > 0) text(ctx, `Best score: ${game.best}`, 640, 306, 18, PALETTE.muted, 600);
  fillRoundRect(ctx, 340, 340, 600, 170, 16, PALETTE.panel);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, 340, 340, 600, 170, 16);
  ctx.stroke();
  game.rounds.forEach((round, index) => {
    const y = 372 + index * 48;
    text(ctx, `Vault ${index + 1}`, 370, y, 17, PALETTE.muted, 600, 'left');
    text(ctx, `${round.start} → ${round.target}`, 520, y, 18, PALETTE.text, 600, 'left');
    text(ctx, round.won ? '✓ cracked' : '✗ shut', 760, y, 17, round.won ? PALETTE.green : PALETTE.red, 700, 'left');
    text(ctx, `${round.score} pts`, 910, y, 18, PALETTE.text, 700, 'right');
  });
  button(ctx, { x: 490, y: 560, w: 300, h: 60 }, '↻  PLAY AGAIN', PALETTE.gold);
  text(ctx, 'or press R', 640, 646, 15, PALETTE.muted, 500);
}

/** Draw the whole game for the current screen. */
export function render(ctx, game) {
  if (game.screen === SCREEN_TITLE) drawTitle(ctx, game);
  else if (game.screen === SCREEN_PLAY) drawPlay(ctx, game);
  else if (game.screen === SCREEN_OVER) drawOver(ctx, game);
}

/** Every clickable rectangle on the current screen, in logical canvas coordinates. */
export function buttonRects(game) {
  if (game.screen === SCREEN_TITLE) {
    return [{ id: 'start', x: 510, y: 530, w: 260, h: 60 }];
  }
  if (game.screen === SCREEN_OVER) {
    return [{ id: 'restart', x: 490, y: 560, w: 300, h: 60 }];
  }
  if (game.screen === SCREEN_PLAY) {
    if (game.roundOver !== null) {
      return game.round < 3 ? [{ id: 'next', x: 490, y: 430, w: 300, h: 60 }] : [];
    }
    const rects = [];
    KEY_ROWS.forEach((row, rowIndex) => {
      const width = row.length * KEY_W + (row.length - 1) * KEY_GAP;
      let left = (FIELD.width - width) / 2;
      for (const letter of row) {
        rects.push({ id: `key-${letter}`, x: left, y: KEY_Y[rowIndex], w: KEY_W, h: KEY_H });
        left += KEY_W + KEY_GAP;
      }
    });
    const row3Width = KEY_ROWS[2].length * KEY_W + (KEY_ROWS[2].length - 1) * KEY_GAP;
    const row3Left = (FIELD.width - row3Width) / 2;
    rects.push({ id: 'enter', x: row3Left - 118, y: KEY_Y[2], w: 108, h: KEY_H });
    rects.push({ id: 'backspace', x: row3Left + row3Width + 10, y: KEY_Y[2], w: 108, h: KEY_H });
    return rects;
  }
  return [];
}
