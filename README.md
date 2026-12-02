# make.fun entry — "Make the best arcade game"

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/77Lynn/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/77Lynn/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Neon Harvest** — a neon arcade catcher. Catch the star-fruit,
dodge the glitch blocks, chase the combo.

## The game

A fast little arcade game drawn entirely in code on one canvas —
no image or audio assets — over a synthwave backdrop of stars, a
striped sun, a skyline and a scrolling grid:

- **Catch** the falling star-fruit with your hover-basket (mouse,
  arrow keys or A/D). Each catch pays 10 × your combo multiplier.
- **Combo** climbs ×1 → ×8 as you chain catches, with a shrinking
  timer bar; drop a fruit or touch a glitch block and it resets.
- **Glitch blocks** cost a life if they hit the basket — let them
  fall. You have 3 lives.
- **Golden fruit** pays 50 × multiplier and refills the combo
  timer; a rare **heart** gives a life back.
- **Levels** rise every 15 catches: everything falls faster and
  glitch blocks multiply. Every 3rd level opens a 5-second
  **Fruit Storm** — a dense wave of fruit and no blocks.
- Tiny WebAudio bleeps are synthesised in code (the catch blip
  climbs in pitch with your combo). P pauses; Enter restarts.

Open `game/index.html` in a desktop browser, or run `node serve.ts`
and visit http://localhost:8080. It plays fully offline.

## Hand-in program

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`
using `vendor/makefun-game.ts`:

```
node main.ts
```

Output directory: `$MAKEFUN_OUTPUT_DIR`, else `./output` in a
sandbox checkout, else `/output`.

## Layout

- `game/index.html` — the shell; `game/src/` holds the game, one
  job per file (background, entities, player, particles, scoring,
  hud, input, audio, shots, config, random, main).
- `screenshots/` — real renders of the four staged scenes in
  `shots.json`.

MIT licensed — see `LICENSE`.

---

Entered on [make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000).
