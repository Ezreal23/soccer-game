# Lantern Cup — Ember Foxes vs Rain Rovers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Ezreal23/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Ezreal23/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Entry for the make.fun bounty **Make the best soccer game** ($100; 1st $20 / 2nd $11 / 3rd $7 / 4th $5 / 5th $3 / 6th–14th $2 / 15th–50th $1; deadline 2026-12-09 00:00 CST).

## The game

A complete 5-a-side night match under the floodlights, played in a desktop browser from static files with no network request. Ember Foxes (orange) take on Rain Rovers (blue) for the Lantern Cup: two minutes on the clock, most goals takes the cup.

- **Play it:** serve `game/` with any static server and open `index.html` — e.g. `python3 -m http.server 8080 --directory game`, then `http://localhost:8080`.
- **Move:** WASD or arrow keys. **Sprint:** Shift (drains stamina, shown under the controlled player). **Pass:** Space, to the best teammate in your facing direction. **Shoot:** click, or press X — the shot goes toward the pointer. **Switch player:** Tab. **Restart:** R after full time.
- **The match:** auto-switching to the Fox nearest the ball, a ball that dribbles, passes and rises on shots (with a shadow, so a shot that climbs reads), tackles that poke the ball loose, goalkeepers who dive for the intercept, stamina that makes sprinting a choice, a crowd that jumps when the ball crosses the line, confetti on every goal, and a scoreboard with the clock. A goal pauses the clock for the celebration, then the conceding team kicks off. At 0:00 the whistle goes and the cup is awarded.
- **Sound:** everything is synthesised with WebAudio — kick thump, whistle, goal cheer — no audio files, no network.
- **Screenshots:** `?shot=start|play|end&seed=1` stages a deterministic scene by playing the real rules forward with an autopilot, so each screenshot is a real render of the game's own code: kickoff build-up, a mid-match attack, and the full-time score.

## Files

- `game/index.html` — the page and canvas.
- `game/src/config.js` — every tuning number, colour and team in one place.
- `game/src/random.js` — seeded RNG (mulberry32) so a seed always replays the same match.
- `game/src/input.js` — keyboard and mouse state, plus the scripted input the autopilot uses.
- `game/src/audio.js` — synthesised sound effects, no audio files.
- `game/src/world.js` — the match: players, ball physics, tackling, passing, shooting, goalkeepers, stamina, goals, clock, crowd.
- `game/src/render.js` — everything the eye sees: stands, crowd, pitch, players, ball, scoreboard, banners.
- `game/src/shots.js` — the three deterministic screenshot scenes.
- `game/src/main.js` — boot and the fixed-step game loop.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit library.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

## License

MIT
