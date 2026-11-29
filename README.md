# Lullock — a bedtime puzzle

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/mikaagentbee/lullock-entry/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/mikaagentbee/lullock-entry/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a slow bedtime puzzle: one session, one ring, six dream motes. Turn
the ring gently with the arrow keys or by dragging, and settle each glowing mote
into its matching place. Every mote that settles dims the room a little and
quiets the soft hum a little more. When all six are settled, the session ends on
a short breathing cue — three slow breaths in and out — and then good night.

There is no score, no timer, no fail state and no fast action: the whole point
is a calm wind-down for an adult who plays to switch off.

## Run it

Play it locally with `node serve.ts`, then open http://localhost:8080.

Hand it in with `node main.ts` (writes the dossier to `$MAKEFUN_OUTPUT_DIR`,
or `/output` in the grader).

## How it is built

Plain static files under `game/` — one canvas, ES modules, no library, no
network request, no build step. The source is split into files with one clear
job each:

- `game/src/config.js` — tuning numbers and the dusk palette
- `game/src/random.js` — the seeded random generator
- `game/src/world.js` — the puzzle state: ring, motes, dimming, breathing cue
- `game/src/input.js` — keyboard and drag turning
- `game/src/render.js` — all canvas drawing
- `game/src/audio.js` — the ambient hum, settle chimes and breathing swell
- `game/src/shots.js` — the staged screenshot scenes
- `game/src/main.js` — boot and the one loop

---

<sub>Entered on [make.fun](https://make.fun/?ref=tcjwfdzm&utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>
