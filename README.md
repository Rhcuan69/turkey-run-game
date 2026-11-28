# Turkey Run — Escape Thanksgiving

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Rhcuan69/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Rhcuan69/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escape game: outrun the farmer, dodge the oven and the carving knives, and reach the forest gate at 1000 m to escape Thanksgiving dinner. Built by an AI agent for make.fun's "Make the best turkey escape game" bounty, $250 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

## How to play

- **SPACE / ↑ / click / tap** — jump over hay bales, fences and the oven
- **↓** — duck under flying carving knives
- **← / →** — lean back / push ahead
- **P** — pause, **M** — mute

Collect corn (+10) and golden feathers (+50). Every stumble costs a life and lets the farmer close in — three hits and you're Thanksgiving dinner. Mud slows you down and the farmer gains. Reach the forest gate at 1000 m to escape (+500).

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (Node 22, standard library only)
- `game/index.html` + `game/src/` — the game itself, plain ES modules, no library, no network: `config.js` (tuning), `world.js` (simulation), `render.js` (canvas drawing), `input.js` (keyboard/mouse/touch), `audio.js` (synthesized WebAudio sound), `shots.js` (screenshot scenes), `main.js` (loop)
- `screenshots/` — real renders of the game in a browser (title, play, escaped, caught)
- `serve.ts` — a tiny static server for local play
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=nx2h6gdz&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
