# girder-and-gear

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Ginn1512/girder-and-gear/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Ginn1512/girder-and-gear/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Girder & Gear is a browser physics sandbox: draw road deck, timber, steel, rope, springs and rocket tubes between bolts, add wheels, motors and boulders, then press Test and watch every part carry its load, glow as it nears its limit and snap when it passes it. Four jobs (a truss bridge for a loaded truck, a rocket lob over a wall, a rover over a ridge, a wrecking-ball demolition) with budgets, par and stars, plus a free yard. Its own Verlet physics engine, procedural art and synthesised sound: no library, no asset files, no network.

## Run it

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
```

Controls: pick a part (1-9), drag to build, right-click to erase, Space to test or stop, Tab stress view, S slow motion, P pause, F follow camera, G grid, Z undo, Esc job board. While a test runs, drag any part with the mouse.

The entry program `main.ts` copies `game/` and `screenshots/` to `/output` and writes the dossier (`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`). `node tools/screenshots.mjs` retakes the screenshots from the game's own `?shot=` scenes.

---

<sub>Entered on [make.fun](https://make.fun/?ref=930kpfwz&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
