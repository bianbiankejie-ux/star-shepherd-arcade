# star-shepherd-arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/bianbiankejie-ux/star-shepherd-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/bianbiankejie-ux/star-shepherd-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Star Shepherd** — an original arcade game about herding a falling sky.
Glide a little lantern skiff along the bottom of the night and catch the
falling stars in its light. Chain catches to build a combo worth up to x5,
snatch the rare moon pearl for 50, catch a ward bell to shield one hit,
skim past a comet for a +2 graze bonus, and dodge the rest: each comet
that touches the skiff douses a lantern, and when the third goes out the
sky goes dark. Every 15 seconds a new wave falls faster. Score at the top,
wave in the middle, lanterns for lives in the corner, and a game-over
panel with your final score — everything an arcade game should have,
drawn and sounded entirely in code: no images, no audio files, no
libraries, no network.

**How to play:** move with the mouse or the ← → / A D keys. Space or a
click starts and restarts; P pauses. Catching a star chimes a note that
climbs with your combo.

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 — or serve the `game/` folder with any
static file server and open its `index.html`. To hand the entry in the way
the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

which copies `game/` and `screenshots/` to `out/` and writes the
`out/dossier.json` summary with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
