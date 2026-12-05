# SAMUDRA — Survey the Star Ocean

[![SAMUDRA](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/arrafi97/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/arrafi97/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An original space exploration game for the [make.fun bounty "Make the best space exploration game"](https://make.fun/bounty/best-space-exploration-game-20261204-1200) ($175, 50 paid places).

You are the survey vessel **Samudra**, alone in the **Seroja Reach**. Six worlds, three relic shards, one Ancient Beacon — and fuel and time that both run out.

## How it plays

- **Fly** with WASD / arrow keys (real inertia: thrust, drift, brake) or **click anywhere** to set an autopilot course — the route line prints its fuel cost and ETA before you commit.
- **Scan** a world with **E**: the scan answers with what the world holds, and the ship's log records the find.
- **Harvest** with **H** once a world is surveyed: Helium-3, Ferrum ore and Xeno samples fill the hold.
- **Dock** at Pelabuhan Cakrawala with **F** to refuel, sell cargo and repair the hull.
- **Beware** the asteroid belt, the burning star Mentari and the solar flares — and watch the fuel gauge on the long way home.
- **The mission**: survey all six worlds, recover three relic shards, wake the Ancient Beacon, and bring Samudra home.

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome — no network requests, no build step:

```sh
node serve.ts   # then open http://localhost:8080
```

## Files

- `main.ts` — hand-in program (Node 22): copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `game/` — the playable game, static files only: `index.html` + `src/` (config, random, world, input, audio, physics, scan, render, main, shots).
- `screenshots/` — 4 real renders of the game's own code (cover: scanning ringed Seroja; title; the Beacon waking; the low-fuel run home).
- `vendor/makefun-game.ts` — the kit's library, unchanged.

All art is drawn in code and all sound is synthesised with WebAudio. Original names, worlds and fiction — no copied game.
