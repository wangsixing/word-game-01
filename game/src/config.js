// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A heist is this many rounds (vaults) back to back; the score carries across them. */
export const ROUNDS_PER_GAME = 3;

/** Seconds on the clock when a round starts. */
export const ROUND_SECONDS = 120;

/** Extra moves over the shortest path the player may spend before the vault slams shut. */
export const MOVE_SLACK = 2;

/** How many letters of the target word are locked vault letters each round. */
export const VAULT_LETTERS = 2;

export const SCORE = {
  /** Points a round starts at; the heist pays less the longer the escape takes. */
  roundBase: 1000,
  /** Lost for every move spent beyond the shortest path. */
  perExtraMove: 75,
  /** Earned for each vault letter stolen. */
  perVaultLetter: 25,
  /** Earned per second left on the clock when the vault opens. */
  perSecondLeft: 5,
  /** Earned for each rare letter (J, K, Q, X, Z) in a word the player plays. */
  perRareLetter: 10,
};

export const RARE_LETTERS = new Set(['J', 'K', 'Q', 'X', 'Z']);

export const PALETTE = {
  backdrop: '#0e1420',
  panel: '#182234',
  panelEdge: '#2c3d5c',
  gold: '#f2c94c',
  goldDim: '#8a7433',
  teal: '#4fc3f7',
  green: '#5fd68a',
  red: '#e5534b',
  text: '#eef1f5',
  muted: '#93a0b5',
  tile: '#22304a',
  tileEdge: '#3b4f74',
  tileCurrent: '#2e4a6e',
  vaultLocked: '#f2c94c',
  vaultStolen: '#5fd68a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letter-thief.best';
