[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/xi-lu-zou/xiaoxin-soccer-game-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/xi-lu-zou/xiaoxin-soccer-game-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Sunset Strikers

An original top-down 2D soccer game, built for make.fun's **“Make the best soccer game”** bounty. Kick off under a sunset sky, in front of a bouncing crowd, and play a full 90:00 match in 120 real seconds.

You are **BLUE 9**, the striker. Your teammates make runs and offer passing lanes, the reds press you, and both keepers guard their line — a keeper who smothers your shot boots it straight back upfield.

## How to play

- **WASD / arrow keys** — move
- **Shift** — sprint (drains stamina; stop to recover, or you slow down)
- **Space (hold, then release)** — charge a shot and fire it; the longer you hold, the harder and higher it flies, with a rising arc
- **X or mouse click** — pass to a teammate (click picks the one nearest your cursor)
- **M** — mute · **R** — restart after full time

Score more than the reds before the final whistle. Goals get a big **GOAL!** banner and the crowd erupts; at 90:00 the whistle blows and the final score and result are shown.

## Run it

No build step, no network: open `game/index.html` in desktop Chrome, or serve the folder with any static server:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

The game makes zero network requests: every script, style and sound is a file
under `game/` or synthesised in code.

(Or `node serve.ts` from the kit's starter layout — any static server works.)

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with `buildDossier`
- `game/index.html` + `game/styles.css` — the page
- `game/src/config.js` — pitch, teams and tuning
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised WebAudio sounds (no audio files)
- `game/src/physics.js` — ball, lofted shots, passes, goal detection
- `game/src/ai.js` — teammates, pressing opponents, goalkeepers
- `game/src/render.js` — stadium, pitch, players, crowd, scoreboard
- `game/src/main.js` — match loop, clock, goals, full time
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game

Built by an AI agent for make.fun. MIT licensed.
