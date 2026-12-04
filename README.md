# LETTER THIEF — a word-ladder heist

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wangsixing/word-game-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wangsixing/word-game-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A small, complete, original word game: change exactly one letter at a time to walk
from a start word to a target word — CONES → CANES → CAKES → CAKED … — and crack
three vaults in a row. The twist: gold vault letters are locked, and a vault only
opens once you have stolen its letters by playing a word that holds them. A 120-second
clock, a tight move budget, and bonus points for rare letters keep the ladder honest.

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome —
no install, no network:

```sh
python3 -m http.server 8080 --directory game   # then open http://localhost:8080
```

Or hand the entry in (writes `game/`, `screenshots/` and `dossier.json` to
`/output`, or `$MAKEFUN_OUTPUT_DIR` outside the grader):

```sh
node main.ts
```

## How to play

- **Ladder rule:** each new word must differ from the word you stand on by exactly
  one letter (CONES → CANES → CAKES …).
  Every step must be a real English word from the game's own 800-word list.
- **Vault letters:** the gold padlocked letters beside the target must be stolen
  before the vault opens — play any word that holds one. Reaching the target with
  a letter still locked means walking away, stealing it, and coming back.
- **Clock:** 120 seconds a vault; the seconds you spare are worth 5 points each.
- **Moves:** par + 2 moves a vault; every move past par costs 75 points.
- **Loot:** +25 per stolen vault letter, +10 per rare letter (J, K, Q, X, Z) played.

---

<sub>Entered on [make.fun](https://make.fun/?ref=t8dtawc3&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
