# Deep Lantern Abyss

[![Make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/Andikaraeng008/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/Andikaraeng008/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A lantern fishing game on a painted cross-section of the sea: your boat and
its lamp float at the surface, and the line drops through five glowing depth
zones to the starless floor at 400 m. Ten bioluminescent species own those
bands — Lantern Sardines in the shallows, Abyss Anglers and Ghost Koi in the
garden, a Starwhale Calf on the floor — and the deeper you dare, the richer
the light you haul up.

- **Cast** to a chosen depth (↑↓ or mouse), **steer** the sinking lure (←→)
  around drifting jellyfish, **strike** on the flashing **!**, then **reel**
  by holding Space or the mouse, keeping line tension inside the green SAFE
  band while the fish surges.
- Every landed fish is counted in the HUD (**Catch X / quota**), sold into
  the **catch log**, and paid in coins the same moment.
- Spend coins in the **Lantern Shop**: **Glow Lure** (faster, rarer bites),
  **Abyss Jelly** (deep species rise), **Deep Crystal** (wider safe tension),
  **Lantern Oil** (light reaches deeper, fish worth more) — three levels each.
- A day is 12 casts against a rising quota; the day-end ledger shows what
  the day was worth before the next dawn.
- Keyboard and mouse throughout, synthesized Web Audio sounds, no assets,
  no network: open `game/index.html` in a desktop browser.
- `?seed=N` grows a different sea (same seed, same sea, every time);
  `?shot=cover|cast|shop|caught` poses the screenshot scenes.

Source is split one job per file under `game/src/`: `config.js` tuning and
zones, `world.js` the bestiary, `random.js` seeded RNG, `rules.js` the run
state machine, `render.js` the painted cross-section and HUD, `audio.js`
synthesized sound, `shots.js` screenshot scenes, `main.js` input wiring.
