# FOOTHOLD — When the Mountain Calls

[![make.fun competition](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Samot72/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-entry/rank.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Samot72/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-entry/reward.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original seeded ASCII roguelike for the desktop browser. One adventurer
(`@`) crosses a mountain pass of nine connected regions, one keyboard turn
at a time. Each seed sets exactly one quest — recover a relic, break a curse,
or drive out a beast — and a true clue at the trailhead cairn points the way.

The decisions come from priced ordinary encounters: every foe telegraphs its
intent a turn ahead (bite, lunge, ram, steal), and each answer costs
something — strike (-1 stamina), shove (-2, hazards add damage), brace
(halve the hit; pitons anchor), wait (+1 stamina, full hit), rope-pull,
throw a ration, or eat while the telegraphed hit still lands. Gear found in
the pass gates its dangers: pitons climb scree and anchor against wind, the
lantern reads intents in the dark, rope crosses the chasm bridge, crampons
walk ice without sliding. Settle the quest and the pass changes behind you —
snowfall, rockfalls, snow wraiths — for the walk home. Death ends the run
and reports its outcome.

## Play

Serve `game/` with any static server (`node serve.ts`, then
http://localhost:8080) or open `game/index.html`. No network, no build step.
Add `?seed=YOUR-SEED` to share a pass; `?shot=cover|gear|return|end` stages
the screenshot scenes.

Keys: arrows/WASD/vi move (bump a foe to strike), F strike, G shove,
B (shift) brace, `.` wait, R rope-pull, T throw ration, H (shift) eat,
N (shift) new seed, Enter replay after a run ends.

## Structure

- `game/src/config.js` — tuning, gear/foe/quest definitions, palette
- `game/src/random.js` — seeded RNG (one seed fixes the whole pass)
- `game/src/world.js` — nine-region generation, quest/clue, changed return pass
- `game/src/rules.js` — turn engine: telegraphed intents, priced verbs, outcome
- `game/src/render.js` — ASCII map + panel (seed, region, quest, clue, gear, choices)
- `game/src/input.js` — keyboard turns
- `game/src/shots.js` — screenshot scenes staged through the real rules
- `game/src/main.js` — boot
- `main.ts` + `vendor/makefun-game.ts` — hand-in: copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`

Art: original ASCII glyphs drawn in code; no external asset pack used.
Original work, not a fork or port of an existing roguelike. MIT licensed.
