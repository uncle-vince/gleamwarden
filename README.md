# gleamwarden

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/uncle-vince/gleamwarden/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/uncle-vince/gleamwarden/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**GLEAMWARDEN — Tide of Shards.** An original arcade shooter that runs in a
desktop browser from static files, with no network request. You are the
Tidekeeper in a crescent skiff: blast the falling gloam shards before they
cross the harbour line, catch the sunseeds they drop, and skim shards at
near-miss range to charge OVERDRIVE — double points and a twin cannon for
eight seconds. Four shard kinds escalate across waves (drifting shards,
sine-wave divers, armoured brutes that drop pickups, and the Rift Warden
every fifth wave). Score sits at the top of the screen, lives in the
top-left corner, the wave number top-right, and the game-over screen shows
the final score with wave, accuracy and sunseed stats.

Controls: WASD / arrow keys / mouse to fly, Space or mouse button to fire,
P pauses, Enter or click starts and restarts instantly.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Or serve the `game/` folder with any static file server and open
`game/index.html`. There is no build step and the game loads nothing from
the network; all sound is synthesised with WebAudio.

Screenshots in `screenshots/` are real renders of the game's own code,
posed by the deterministic scenes in `game/src/shots.js` (see `shots.json`).

## Layout

- `game/index.html`, `game/style.css` — the page and its presentation
- `game/src/main.js` — boot and the fixed-step loop
- `game/src/world.js` — waves, entities, collisions and scoring
- `game/src/render.js` — all drawing: sprites, HUD and screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — WebAudio synth sounds, no audio files
- `game/src/config.js` — palette and tuning constants
- `game/src/random.js` — seeded random for reproducible scenes
- `game/src/shots.js` — the posed screenshot scenes
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
