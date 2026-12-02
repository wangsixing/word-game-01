// CHAINLIGHT — the game logic: one chain of words, one lantern, one timer.
// A new word must start with the last letter of the previous word. The glowing
// spark letter is a bonus: use it in your word for extra points and extra time.

const WORD_SET = new Set(WORDS);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const START_TIME = 90;
const TIME_PER_WORD = 4;
const MAX_TIME = 99;

const state = {
  screen: "title", // title | play | end
  chain: [],
  score: 0,
  combo: 0,
  bestCombo: 0,
  lives: 3,
  timeLeft: START_TIME,
  spark: "A",
  longest: "",
  message: "",
  messageKind: "",
  endReason: "",
  timerId: null,
};

let rng = mulberry32((Date.now() % 2147483647) || 1);

function pick(array) {
  return array[Math.floor(rng() * array.length)];
}

function drawSpark() {
  state.spark = pick(SPARK_LETTERS);
}

function comboMultiplier() {
  return Math.min(4, 1 + Math.floor(state.combo / 3));
}

function lastLetterOf(word) {
  return word[word.length - 1];
}

function requiredStart() {
  if (state.chain.length === 0) return null;
  return lastLetterOf(state.chain[state.chain.length - 1]);
}

// Score one valid word and fold it into the chain. Returns the points earned.
function scoreWord(word) {
  const base = word.length * 10;
  const mult = comboMultiplier();
  const sparkHit = word.includes(state.spark.toLowerCase());
  const points = base * mult + (sparkHit ? 30 : 0);
  state.score += points;
  state.combo += 1;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  if (word.length > state.longest.length) state.longest = word;
  state.timeLeft = Math.min(MAX_TIME, state.timeLeft + TIME_PER_WORD + (sparkHit ? 2 : 0));
  return { points, mult, sparkHit };
}

// Validate and play a word. Returns { ok, reason?, points?, mult?, sparkHit? }.
function playWord(raw) {
  const word = raw.trim().toLowerCase();
  if (word.length < 3) return { ok: false, reason: "Too short — words need at least 3 letters." };
  if (!WORD_SET.has(word)) return { ok: false, reason: '"' + word.toUpperCase() + '" is not in the lantern\'s word list.' };
  if (state.chain.includes(word)) return { ok: false, reason: '"' + word.toUpperCase() + '" is already in your chain.' };
  const need = requiredStart();
  if (need && word[0] !== need) {
    return { ok: false, reason: "Your word must start with '" + need.toUpperCase() + "' — the last letter of " + state.chain[state.chain.length - 1].toUpperCase() + "." };
  }
  const scored = scoreWord(word);
  state.chain.push(word);
  if (scored.sparkHit) drawSpark();
  return { ok: true, ...scored, word };
}

function loseLife(reason) {
  state.lives -= 1;
  state.combo = 0;
  state.message = reason;
  state.messageKind = "bad";
  if (state.lives <= 0) endGame("The lantern went out — no lives left.");
}

function submitCurrent() {
  const input = document.getElementById("word-input");
  const value = input.value;
  input.value = "";
  input.focus();
  if (!value.trim()) return;
  const result = playWord(value);
  if (result.ok) {
    const sparkText = result.sparkHit ? " · SPARK! +30" : "";
    state.message = "+" + result.points + "  " + result.word.toUpperCase() + "  ·  combo x" + result.mult + sparkText;
    state.messageKind = "good";
  } else {
    loseLife(result.reason);
  }
  render();
}

function startGame(seedWord) {
  state.chain = [];
  state.score = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.lives = 3;
  state.timeLeft = START_TIME;
  state.longest = "";
  state.message = "";
  state.messageKind = "";
  state.endReason = "";
  state.screen = "play";
  drawSpark();
  const seed = (seedWord || pick(SEED_WORDS)).toLowerCase();
  state.chain.push(seed);
  state.longest = seed;
  state.message = "Chain starts with " + seed.toUpperCase() + " — your word must start with '" + lastLetterOf(seed).toUpperCase() + "'.";
  state.messageKind = "info";
  if (state.timerId) clearInterval(state.timerId);
  state.timerId = setInterval(tick, 100);
  render();
  const input = document.getElementById("word-input");
  if (input) input.focus();
}

function tick() {
  if (state.screen !== "play") return;
  state.timeLeft = Math.max(0, Math.round((state.timeLeft - 0.1) * 10) / 10);
  if (state.timeLeft <= 0) {
    endGame("Time's up — the lantern burned down.");
    return;
  }
  renderTimer();
}

function endGame(reason) {
  if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
  state.screen = "end";
  state.endReason = reason;
  render();
}

// ---- rendering ----

function el(id) { return document.getElementById(id); }

function render() {
  el("screen-title").hidden = state.screen !== "title";
  el("screen-play").hidden = state.screen !== "play";
  el("screen-end").hidden = state.screen !== "end";
  if (state.screen === "play") renderPlay();
  if (state.screen === "end") renderEnd();
}

function renderPlay() {
  const chainEl = el("chain-list");
  chainEl.innerHTML = "";
  state.chain.forEach((word, i) => {
    const row = document.createElement("div");
    row.className = "chain-word";
    if (i === 0) {
      row.innerHTML = '<span class="chain-seed">SEED</span> ' + escapeHtml(word.toUpperCase());
    } else {
      const link = word[0].toUpperCase();
      const rest = word.slice(1).toUpperCase();
      row.innerHTML = '<span class="chain-link">' + link + '</span>' + escapeHtml(rest) +
        ' <span class="chain-note">starts with ' + link + '</span>';
    }
    chainEl.appendChild(row);
  });
  chainEl.scrollTop = chainEl.scrollHeight;

  el("score-num").textContent = state.score;
  el("combo-num").textContent = "x" + comboMultiplier();
  el("chain-num").textContent = state.chain.length;
  el("lives-num").textContent = "●".repeat(state.lives) + "○".repeat(Math.max(0, 3 - state.lives));
  el("spark-letter").textContent = state.spark;
  const need = requiredStart();
  el("need-letter").textContent = need ? need.toUpperCase() : "—";
  const msg = el("feedback");
  msg.textContent = state.message;
  msg.className = "feedback " + state.messageKind;
  renderTimer();
}

function renderTimer() {
  const t = el("time-num");
  if (!t) return;
  t.textContent = Math.ceil(state.timeLeft) + "s";
  const bar = el("time-fill");
  bar.style.width = Math.max(0, (state.timeLeft / MAX_TIME) * 100) + "%";
  bar.classList.toggle("low", state.timeLeft <= 15);
}

function renderEnd() {
  el("end-reason").textContent = state.endReason;
  el("final-score").textContent = state.score;
  el("final-chain").textContent = state.chain.length + " words";
  el("final-longest").textContent = state.longest ? state.longest.toUpperCase() + " (" + state.longest.length + ")" : "—";
  el("final-combo").textContent = "x" + Math.min(4, 1 + Math.floor(state.bestCombo / 3)) + " best (" + state.bestCombo + " in a row)";
  const best = el("end-chain-list");
  best.innerHTML = "";
  state.chain.forEach((word) => {
    const chip = document.createElement("span");
    chip.className = "end-chip";
    chip.textContent = word.toUpperCase();
    best.appendChild(chip);
  });
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ---- demo shots: real renders of the app in fixed states, for screenshots ----
// ?shot=play&seed=7  -> mid-game with a real chain, score and timer
// ?shot=end&seed=7   -> finished game with a real final score
function loadDemoShot(kind, seed) {
  rng = mulberry32(seed || 7);
  startGame("lantern");
  const demoWords = ["nest", "tide", "echo", "orbit", "train"];
  let last = null;
  for (const w of demoWords) {
    last = playWord(w);
    if (!last.ok) break;
  }
  if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
  if (kind === "play") {
    state.timeLeft = 47;
    state.message = "+" + (last ? last.points : 0) + "  " + (last && last.word ? last.word.toUpperCase() : "") +
      "  ·  combo x" + (last ? last.mult : 1) + (last && last.sparkHit ? " · SPARK! +30" : "");
    state.messageKind = "good";
  } else {
    state.timeLeft = 0;
    endGame("Time's up — the lantern burned down.");
  }
  render();
}

// ---- wiring ----

function wire() {
  el("btn-start").addEventListener("click", () => startGame());
  el("btn-again").addEventListener("click", () => startGame());
  el("btn-title").addEventListener("click", () => {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    state.screen = "title";
    render();
  });
  el("btn-submit").addEventListener("click", submitCurrent);
  el("word-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitCurrent();
  });
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  const seed = Number(params.get("seed") || "7");
  if (shot === "play" || shot === "end") {
    loadDemoShot(shot, seed);
  } else {
    render();
  }
}

document.addEventListener("DOMContentLoaded", wire);
