# Sproutwick — A Garden of Four Seasons

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/yiyirosilah0/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/yiyirosilah0/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sproutwick** is a complete gardening game that runs offline in a desktop browser
from static files. You are the gardener of a small plot through four seasons:
plant carrots, tomatoes, sunflowers and pumpkins, keep the soil wet with your
watering can, pull the weeds before they choke a bed, and harvest before the
year ends on Day 12.

Entered on [make.fun](https://make.fun/?ref=ss8k9qwc&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) for the
[best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with
`node serve.ts` and open http://localhost:8080). No network, no build step.

| Key | Action |
| --- | --- |
| W A S D / arrows | Walk the gardener |
| Space | Use the current tool on the nearest bed |
| Click a bed | Use the current tool on that bed |
| 1–4 | Plant carrot / tomato / sunflower / pumpkin |
| 5 | Watering can |
| 6 | Harvest hand |
| 7 | Trowel — pull out weeds |
| B | Buy 3 seeds of the selected crop |
| P / Esc | Pause |
| M | Mute |

- **Seasons:** each season lasts 3 days and each day lasts 45 seconds. Spring
  grows crops fast, Summer is steady, Autumn slows down, Winter is harsh —
  water often and harvest before the cold.
- **Water:** wet soil grows crops about 4× faster than dry soil. The watering
  can refills by the well and slowly trickles back on its own.
- **Weeds** sprout on their own and choke a bed until you dig them out.
- **Score** counts every coin you earn from harvests, plus a bonus per
  harvest and per day survived. The year ends after Day 12 (Winter).

## What is in this repo

- `game/` — the playable game: `index.html` plus its ES modules under `src/`
  (config, random, world, audio, input, render, shots, main). Canvas 2D, no
  libraries, no network requests, all art drawn in code and all sounds
  synthesized with WebAudio.
- `main.ts` — the hand-in program (Node 22, standard library only): it copies
  `game/` and `screenshots/` to the output directory and writes
  `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game's own code: the title screen
  (cover), mid-game gardening with the watering can, harvest time in Summer,
  and the year-end summary.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — a tiny static server for local play-testing.

## Screenshots

![Title](screenshots/1-start.jpg)
![Mid-game gardening](screenshots/2-play.jpg)
![Harvest time](screenshots/3-harvest.jpg)
![The year ends](screenshots/4-end.jpg)

<sub>Entered on [make.fun](https://make.fun/?ref=ss8k9qwc&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
