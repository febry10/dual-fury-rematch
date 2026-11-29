# Dual Fury: Rematch

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/febry10/dual-fury-rematch/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/febry10/dual-fury-rematch/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game that runs offline in a desktop browser
from static files. Built for the make.fun bounty
**best-two-player-fighting-game-20261129-1200** ("Make the best two-player
fighting game") — see the [bounty page](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: every file the game loads sits under
`game/`.

## The game

- **Two players on one keyboard** — P1: `A/D` move, `W` jump, `S` block,
  `F` jab, `G` kick, `H` heavy, `R` surge, `T` special. P2: arrow keys to
  move, `K` jab, `L` kick, `;` heavy, `P` surge, `O` special. Double-tap
  a direction to dash. `Esc` pauses, `M` mutes.
- **Or VS CPU** — press `C` on the select screen to cycle 2 PLAYERS →
  ROOKIE → VETERAN → MASTER.
- **Four original fighters** — Rook (Ember Vanguard), Vexa (Storm
  Duelist), Mira (Gale Dancer), Bram (Iron Brawler). Each has its own HP,
  speed, reach, damage and silhouette, plus a ranged surge and a
  meter-burning special.
- **Three original stages** — Ember Foundry, Storm Pier, Moonlit Dojo.
- **Best of three rounds**, 60-second timer, round pips, health bars and a
  super meter that builds as you fight.
- **Feel** — hit-stop on clean hits, screen shake on heavies, hit sparks,
  block sparks, floating damage numbers, KO slow-motion and a rematch flow.

## Layout

- `game/` — the playable game (`index.html` + `src/*.js`, one job per file)
- `game/src/config.js` — arena, fighters, stages, controls
- `game/src/input.js` — keyboard + mouse, edge-triggered presses, dash
- `game/src/audio.js` — synthesized WebAudio SFX and music (no audio files)
- `game/src/moves.js` — the move table: startup, active, recovery, range
- `game/src/fighters.js` — fighter state machine
- `game/src/combat.js` — physics, hit resolution, projectiles, rounds, KO
- `game/src/ai.js` — the CPU opponent (three difficulties)
- `game/src/particles.js` — sparks, dust, damage numbers, screen shake
- `game/src/stage.js` — procedural stage backdrops
- `game/src/render.js` — fighter figures and the HUD
- `game/src/ui.js` — title, fighter/stage select, pause, match end
- `game/src/shots.js` — scripted `?shot=` scenes for screenshots
- `game/src/main.js` — boot, fixed-timestep loop, event wiring
- `main.ts` — the make.fun hand-in program (writes `game/`,
  `screenshots/` and `dossier.json` to `/output`)
- `screenshots/` — four real renders of the game

## Screenshots

`?shot=select|fight|ko|win` drives the game into a scripted scene for
photography; the frames are real renders of the game's own code.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=xttqesbf&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
