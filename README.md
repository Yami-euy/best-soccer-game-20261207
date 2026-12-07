[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Yami-euy/best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Yami-euy/best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# STADION SENJA — Arunika FC vs Samudra FC

A complete, original 5v5 soccer game that plays offline in a desktop browser,
built for the make.fun bounty
[best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600)
("Make the best soccer game").

## Play

Serve `game/` with any static server (or `node serve.ts`) and open
`game/index.html` in desktop Chrome. No network request, no build step.

- **Move:** WASD / arrow keys
- **Shoot:** Space / J (aims toward the mouse cursor)
- **Pass:** K / X, or click on the pitch to pass toward that point
- **Sprint:** Shift (drains stamina, shown at the bottom)
- **Pause:** P — restart any time from the full-time screen

Two 45-minute halves (played in ~3 minutes), halftime, full-time whistle with
the scorers list. Teammates hold shape and make runs, opponents press and
tackle, goalkeepers dive for saves, and the crowd erupts on every goal.

## Structure

- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (Node 22, standard library only).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html` + `game/src/` — the game itself, vanilla JS + canvas 2D:
  `config`, `random`, `input`, `audio` (synthesised WebAudio sounds),
  `physics`, `ai`, `teams`, `world`, `render`, `crowd`, `hud`, `shots`, `main`
  — one clear job per file.
- `screenshots/` — four real renders of the game's own code: kickoff,
  open play, a goal celebration, and full time.
- `serve.ts` — a tiny static server for local play-testing.

## License

MIT — see `LICENSE`.
