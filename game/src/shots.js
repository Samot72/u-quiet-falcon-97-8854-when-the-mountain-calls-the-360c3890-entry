// Screenshot scenes (?shot=cover|gear|return|end): each stages a real run
// state through the game's own generation and intent planner — same seed,
// same frame — so the screenshots are renders of the game, never mock-ups.
import { newGame, region, planIntents } from './rules.js';
import { changePass } from './world.js';

function placeBeside(s, foe, dx, dy) {
  const r = region(s);
  const spots = [[dx, dy], [-dx, dy], [dx, -dy], [-dx, -dy], [0, dy], [dx, 0], [0, -dy], [-dx, 0]];
  for (const [ox, oy] of spots) {
    const x = foe.x + ox, y = foe.y + oy;
    if (r.tiles[y] && !['#', '^', '~', 'R'].includes(r.tiles[y][x])) {
      s.player.x = x; s.player.y = y; return;
    }
  }
}

function refreshIntents(s) {
  for (const foe of region(s).foes) foe.intent = null;
  planIntents(s);
}

export function stageShot(name, seed) {
  const s = newGame(seed);
  if (name === 'gear') {
    // Region 3: climbing the scree wall on pitons, lantern waiting beyond.
    s.regionIdx = 2;
    s.player.gear = ['pitons'];
    s.turn = 18; s.player.hp = 12; s.player.stamina = 4;
    const wall = region(s).path.find((p) => region(s).tiles[p.y][15] === '%');
    s.player.x = 14; s.player.y = wall ? wall.y : region(s).west.y;
    const crow = region(s).foes.find((f) => f.kind === 'crow');
    if (crow) { crow.x += 3; crow.y -= 2; }
    s.log = ['Scree wall % blocks region 3. Without pitons it is a wall;',
      'with pitons (region 2) you climb it — gear gates the danger.',
      'Beyond it: the lantern, and dark Wind Teeth where intents hide.'];
  } else if (name === 'return') {
    // Quest settled: the changed, snowbound pass on the way home.
    s.pass.quest.done = true;
    changePass(s.pass);
    s.regionIdx = 5;
    s.player.gear = ['pitons', 'lantern', 'rope', 'crampons'];
    s.turn = 96; s.player.hp = 9; s.player.stamina = 3; s.player.rations = 2; s.kills = 5;
    const wraith = region(s).foes.find((f) => f.kind === 'wraith');
    if (wraith) placeBeside(s, wraith, -1, 0);
    s.log = ['QUEST SETTLED. Snow fell: floors iced (*), rockfalls (R) choke the verges,',
      'snow wraiths (S) now walk the snowbound pass. The pass home is not the pass you crossed.',
      'Crampons keep your footing; brace+pitons anchors against the ram and wind.'];
  } else if (name === 'end') {
    // Death on the return leg ends the run, outcome reported.
    s.pass.quest.done = true;
    changePass(s.pass);
    s.regionIdx = 6;
    s.player.gear = ['pitons', 'lantern', 'rope', 'crampons'];
    s.turn = 121; s.player.hp = 0; s.player.stamina = 0; s.player.rations = 1; s.kills = 7;
    s.over = 'dead';
    const wolf = region(s).foes.find((f) => f.kind === 'wolf');
    if (wolf) placeBeside(s, wolf, -1, 0);
    s.log = ['The wolf lunged where the red outline said it would.',
      'Death ends the run. The outcome is reported; a new seed calls.'];
  } else {
    // Cover: an ordinary encounter in region 5, every intent telegraphed,
    // every answer priced — strike, shove, brace, rope-pull, ration.
    s.regionIdx = 4;
    s.player.gear = ['pitons', 'lantern', 'rope'];
    s.turn = 47; s.player.hp = 11; s.player.stamina = 4; s.player.rations = 2; s.kills = 3;
    const goat = region(s).foes.find((f) => f.kind === 'goat');
    if (goat) placeBeside(s, goat, -1, 0);
    s.log = ['Ordinary encounter, region 5/9: the goat telegraphs its ram (red outline).',
      'Strike it, shove it back, brace anchored on pitons,',
      'rope-pull the crow, or spend a ration — each choice is priced at right.'];
  }
  refreshIntents(s);
  return s;
}
