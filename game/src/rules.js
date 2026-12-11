// Turn rules: one keyboard turn at a time. Every foe telegraphs its intent
// a turn ahead (the tile it will bite, lunge to, ram through, or step to),
// and the player's ordinary-encounter choice is priced in stamina, rations
// and position: strike, shove, brace, wait, rope-pull, throw a ration, eat.
// Gear verbs gate the terrain dangers; death ends the run with its outcome.
import { PLAYER, GEAR, FOES } from './config.js';
import { generatePass, changePass, tileAt } from './world.js';

export function newGame(seed) {
  const pass = generatePass(seed);
  const start = pass.regions[0].west;
  const state = {
    pass, regionIdx: 0, turn: 0, kills: 0, over: null, braced: false,
    player: {
      x: start.x + 1, y: start.y, hp: PLAYER.hp, stamina: PLAYER.stamina,
      rations: PLAYER.rations, gear: [],
    },
    log: ['The mountain calls. Read the cairn (!), follow the true clue east.'],
  };
  planIntents(state);
  return state;
}

export const region = (s) => s.pass.regions[s.regionIdx];
export const has = (s, gear) => s.player.gear.includes(gear);
const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const sign = (n) => (n > 0 ? 1 : n < 0 ? -1 : 0);

function log(s, text) { s.log.push(text); if (s.log.length > 7) s.log.shift(); }

export function foeAt(s, x, y) {
  return region(s).foes.find((f) => f.hp > 0 && !f.fled && f.x === x && f.y === y);
}

function passable(s, x, y, who) {
  const t = tileAt(region(s), x, y);
  if (t === '#' || t === '^' || t === 'R' || t === '~') return false;
  if (t === '%') return who === 'player' && has(s, 'pitons');
  if (t === '=') return who === 'player' && has(s, 'rope');
  return true;
}

function hurt(s, dmg, why) {
  if (dmg <= 0) { log(s, `Braced: ${why} glances off.`); return; }
  s.player.hp -= dmg;
  log(s, `${why}: -${dmg} HP (${Math.max(0, s.player.hp)} left).`);
  if (s.player.hp <= 0 && !s.over) { s.over = 'dead'; log(s, 'Death ends the run. The pass keeps its secret.'); }
}

function settleQuest(s) {
  s.pass.quest.done = true;
  s.player.hp = Math.min(PLAYER.hp, s.player.hp + 4);
  s.player.stamina = PLAYER.stamina;
  changePass(s.pass);
  log(s, 'QUEST SETTLED. Snow falls: the pass changes behind you. Walk it home to H (region 1).');
}

function pickup(s) {
  const r = region(s), p = s.player;
  const i = r.items.findIndex((it) => it.x === p.x && it.y === p.y);
  if (i < 0) return;
  const item = r.items[i];
  if (item.kind === 'clue') { if (!item.seen) { item.seen = true; log(s, s.pass.quest.clue); } return; }
  if (item.kind === 'stone') { if (!item.seen) { item.seen = true; log(s, `Clue stone: ${item.hint}.`); } return; }
  r.items.splice(i, 1);
  if (GEAR[item.kind]) {
    p.gear.push(item.kind);
    log(s, `Gear: ${GEAR[item.kind].name} — ${GEAR[item.kind].verb}.`);
  } else if (item.kind === 'ration') { p.rations++; log(s, 'Picked up a ration (o). H eats, T throws.'); }
  else if (item.kind === 'relic') { log(s, 'Relic recovered from the Summit Vault.'); settleQuest(s); }
  else if (item.kind === 'curse') { log(s, 'The shrine cracks; the curse breaks.'); settleQuest(s); }
}

function killFoe(s, foe, how) {
  foe.hp = 0; s.kills++;
  s.player.stamina = Math.min(PLAYER.stamina, s.player.stamina + 1);
  log(s, `${FOES[foe.kind].name} ${how}.`);
  if (foe.kind === 'beast' && !s.pass.quest.done) settleQuest(s);
}

function damageFoe(s, foe, dmg, how) {
  foe.hp -= dmg;
  if (foe.hp <= 0) killFoe(s, foe, how);
  else log(s, `${FOES[foe.kind].name} ${how}: ${foe.hp} HP left.`);
}

function pushPlayer(s, dx, dy, steps, why) {
  const p = s.player;
  for (let i = 0; i < steps; i++) {
    const nx = p.x + dx, ny = p.y + dy;
    if (!passable(s, nx, ny, 'player') || foeAt(s, nx, ny)) {
      hurt(s, 1, `${why} into rock`);
      return;
    }
    p.x = nx; p.y = ny;
    if (tileAt(region(s), nx, ny) === '*') log(s, 'Ice carries you further than the shove did.');
  }
}

// ---- telegraphed intents -------------------------------------------------
export function intentText(s, foe) {
  if (region(s).dark && !has(s, 'lantern') && dist(foe, s.player) > 1)
    return `${FOES[foe.kind].name}: intent hidden in the dark (?) — a lantern would read it`;
  const it = foe.intent;
  if (!it) return `${FOES[foe.kind].name}: watching`;
  const name = FOES[foe.kind].name;
  if (it.type === 'bite') return `${name} will BITE tile ${it.tx},${it.ty} for ${FOES[foe.kind].bite}`;
  if (it.type === 'lunge') return `${name} will LUNGE to ${it.tx},${it.ty} and bite ${FOES[foe.kind].bite}`;
  if (it.type === 'charge') return `${name} will CHARGE to ${it.tx},${it.ty} for ${FOES[foe.kind].bite} — shove breaks it`;
  if (it.type === 'ram') return `${name} will RAM: shove you 2 tiles (+1 HP) — brace+pitons anchors`;
  if (it.type === 'steal') return `${name} will STEAL a ration, then flee`;
  if (it.type === 'flee') return `${name} is fleeing with your ration`;
  if (it.type === 'stunned') return `${name} is stunned: intent broken`;
  if (it.type === 'distracted') return `${name} is eating the thrown ration`;
  return `${name} will step to ${it.tx},${it.ty}`;
}

function planFoe(s, foe) {
  const p = s.player, d = dist(foe, p);
  const dx = sign(p.x - foe.x), dy = sign(p.y - foe.y);
  const aligned = foe.x === p.x || foe.y === p.y || Math.abs(p.x - foe.x) === Math.abs(p.y - foe.y);
  if (foe.stun > 0) { foe.intent = { type: 'stunned' }; return; }
  if (foe.kind === 'crow' && foe.stole) { foe.intent = { type: 'flee', tx: foe.x - dx, ty: foe.y - dy }; return; }
  if (d === 1) {
    if (foe.kind === 'crow') foe.intent = { type: 'steal', tx: p.x, ty: p.y };
    else if (foe.kind === 'goat') foe.intent = { type: 'ram', dx, dy, tx: p.x, ty: p.y };
    else foe.intent = { type: 'bite', tx: p.x, ty: p.y };
    return;
  }
  if (aligned && ((foe.kind === 'wolf' && d === 2) || (foe.kind === 'beast' && d <= 3))) {
    foe.intent = { type: foe.kind === 'beast' ? 'charge' : 'lunge', dx, dy, tx: p.x, ty: p.y };
    return;
  }
  if (d <= 5) {
    const tx = foe.x + dx, ty = foe.y + dy;
    if (passable(s, tx, ty, 'foe') && !foeAt(s, tx, ty)) { foe.intent = { type: 'move', tx, ty }; return; }
    const alt = [{ x: foe.x + dx, y: foe.y }, { x: foe.x, y: foe.y + dy }]
      .find((q) => passable(s, q.x, q.y, 'foe') && !foeAt(s, q.x, q.y));
    if (alt) { foe.intent = { type: 'move', tx: alt.x, ty: alt.y }; return; }
  }
  foe.intent = { type: 'move', tx: foe.x, ty: foe.y };
}

export function planIntents(s) {
  for (const foe of region(s).foes) if (foe.hp > 0 && !foe.fled && !foe.intent) planFoe(s, foe);
}

function executeFoe(s, foe) {
  const p = s.player, it = foe.intent;
  foe.intent = null;
  if (!it || s.over) return;
  if (it.type === 'stunned' || it.type === 'distracted') { foe.stun = Math.max(0, (foe.stun || 0) - 1); return; }
  if (it.type === 'move' || it.type === 'flee') {
    if (passable(s, it.tx, it.ty, 'foe') && !foeAt(s, it.tx, it.ty) && !(it.tx === p.x && it.ty === p.y)) {
      foe.x = it.tx; foe.y = it.ty;
    }
    if (it.type === 'flee' && dist(foe, p) > 6) foe.fled = true;
    return;
  }
  if (it.type === 'bite') {
    if (p.x === it.tx && p.y === it.ty) {
      hurt(s, s.braced ? Math.floor(FOES[foe.kind].bite / 2) : FOES[foe.kind].bite, `${FOES[foe.kind].name} bites`);
      if (foe.kind === 'wraith' && p.stamina > 0) { p.stamina--; log(s, 'The wraith drains 1 stamina.'); }
    } else log(s, `${FOES[foe.kind].name} bites empty air — you read the intent.`);
    return;
  }
  if (it.type === 'lunge' || it.type === 'charge') {
    const steps = it.type === 'charge' ? 3 : 2;
    for (let i = 0; i < steps; i++) {
      const nx = foe.x + it.dx, ny = foe.y + it.dy;
      if (nx === p.x && ny === p.y) {
        hurt(s, s.braced ? Math.floor(FOES[foe.kind].bite / 2) : FOES[foe.kind].bite, `${FOES[foe.kind].name} ${it.type}s`);
        return;
      }
      if (!passable(s, nx, ny, 'foe') || foeAt(s, nx, ny)) break;
      foe.x = nx; foe.y = ny;
    }
    log(s, `${FOES[foe.kind].name} ${it.type}s past where you stood.`);
    return;
  }
  if (it.type === 'ram') {
    if (dist(foe, p) === 1 && sign(p.x - foe.x) === it.dx && sign(p.y - foe.y) === it.dy) {
      if (s.braced && has(s, 'pitons')) { log(s, 'Anchored on pitons: the ram breaks against you.'); return; }
      hurt(s, s.braced ? 0 : 1, 'Scree Goat rams');
      pushPlayer(s, it.dx, it.dy, s.braced ? 1 : 2, 'Rammed');
    } else log(s, 'The goat rams empty air.');
    return;
  }
  if (it.type === 'steal') {
    if (dist(foe, p) === 1 && p.rations > 0) {
      p.rations--; foe.stole = true;
      log(s, `Ration Crow steals a ration (${p.rations} left) and flees — shove or strike stops it.`);
    } else log(s, 'The crow snatches at air.');
  }
}

// ---- priced ordinary-encounter choices -----------------------------------
export function nearestFoe(s) {
  let best = null;
  for (const foe of region(s).foes) {
    if (foe.hp <= 0 || foe.fled) continue;
    if (!best || dist(foe, s.player) < dist(best, s.player)) best = foe;
  }
  return best;
}

export function pricedChoices(s) {
  const foe = nearestFoe(s), p = s.player;
  if (!foe || dist(foe, p) > 4) return ['No foe in reach: walk, read clue stones,', 'keep stamina for the encounter.'];
  const name = FOES[foe.kind].name, d = dist(foe, p);
  return [
    `vs ${name} (${foe.hp} HP, ${d} tile${d > 1 ? 's' : ''} away)`,
    d === 1 ? 'F strike  -1 stamina: 2 dmg, breaks intent'
            : 'F strike: step adjacent first (eat the hit?)',
    d === 1 ? 'G shove   -2 stamina: push 2, hazard +dmg'
            : 'G shove: adjacent only; hazard behind it?',
    `B brace: halve hit${has(s, 'pitons') ? ' + piton anchor' : ''} · . wait +1 stam`,
    has(s, 'rope') ? 'R rope    -2 stamina: pull foe in line to you'
                   : 'R rope: locked — find rope (region 4)',
    `T throw ration (-1/${p.rations}): wolf/crow stops to eat`,
    `H eat ration: +7 HP, telegraphed intent lands`,
  ];
}

// ---- player actions --------------------------------------------------------
function spendStamina(s, n, verb) {
  if (s.player.stamina < n) { log(s, `Too winded to ${verb}: ${s.player.stamina} stamina (wait . to recover).`); return false; }
  s.player.stamina -= n;
  return true;
}

function strike(s, foe) {
  if (!spendStamina(s, 1, 'strike')) return false;
  const broke = foe.intent && ['lunge', 'charge', 'bite', 'ram', 'steal'].includes(foe.intent.type);
  foe.intent = null; foe.stun = Math.max(foe.stun || 0, 1);
  damageFoe(s, foe, PLAYER.strike, broke ? 'struck mid-intent' : 'struck');
  return true;
}

function shove(s, foe) {
  if (!spendStamina(s, 2, 'shove')) return false;
  const dx = sign(foe.x - s.player.x), dy = sign(foe.y - s.player.y);
  foe.intent = null; foe.stun = Math.max(foe.stun || 0, 1);
  for (let i = 0; i < 2; i++) {
    const nx = foe.x + dx, ny = foe.y + dy, t = tileAt(region(s), nx, ny);
    if (t === '~') { foe.x = nx; foe.y = ny; killFoe(s, foe, 'shoved into the chasm'); return true; }
    if (!passable(s, nx, ny, 'foe') || foeAt(s, nx, ny)) {
      damageFoe(s, foe, 2, 'shoved into rock');
      return true;
    }
    foe.x = nx; foe.y = ny;
    if (t === '*') damageFoe(s, foe, 1, 'shoved skidding on ice');
    if (foe.hp <= 0) return true;
  }
  log(s, `${FOES[foe.kind].name} shoved back; its intent is broken.`);
  return true;
}

function movePlayer(s, dx, dy) {
  const p = s.player, nx = p.x + dx, ny = p.y + dy;
  const foe = foeAt(s, nx, ny);
  if (foe) return strike(s, foe);
  const t = tileAt(region(s), nx, ny);
  if (t === '%' && !has(s, 'pitons')) { log(s, 'Scree wall %: pitons (region 2) climb it.'); return false; }
  if (t === '=' && !has(s, 'rope')) { log(s, 'Chasm bridge =: rope (region 4) makes it safe.'); return false; }
  if (!passable(s, nx, ny, 'player')) { log(s, 'Blocked.'); return false; }
  p.x = nx; p.y = ny;
  if (t === '*') {
    if (has(s, 'crampons')) log(s, 'Crampons bite the ice. No slide.');
    else {
      const sx = p.x + dx, sy = p.y + dy;
      if (passable(s, sx, sy, 'player') && !foeAt(s, sx, sy)) { p.x = sx; p.y = sy; log(s, 'Ice! You slide a tile further (crampons stop this).'); }
      else hurt(s, 1, 'Slid into rock');
    }
  }
  // Region gates and home.
  const here = tileAt(region(s), p.x, p.y);
  if (here === '>' && s.regionIdx < 8) {
    s.regionIdx++;
    const w = region(s).west; p.x = w.x + 1; p.y = w.y;
    log(s, `Region ${s.regionIdx + 1}/9: ${region(s).name}${region(s).dark ? ' (dark: intents hidden without lantern)' : ''}${region(s).wind ? ' (wind gusts shove west every 4th turn)' : ''}.`);
  } else if (here === '<' && s.regionIdx > 0) {
    s.regionIdx--;
    const e = region(s).east; p.x = e.x - 1; p.y = e.y;
    log(s, `Back to region ${s.regionIdx + 1}/9: ${region(s).name}.`);
  } else if (here === 'H') {
    if (s.pass.quest.done) { s.over = 'won'; log(s, 'Home. The mountain lets you go — this time.'); }
    else log(s, 'Home (H). The quest is not settled; the pass east still calls.');
  }
  pickup(s);
  return true;
}

export function act(s, action) {
  if (s.over) return s;
  s.braced = false;
  let spent = false;
  const p = s.player;
  if (action.type === 'move') spent = movePlayer(s, action.dx, action.dy);
  else if (action.type === 'strike' || action.type === 'shove') {
    const foe = nearestFoe(s);
    if (!foe || dist(foe, p) !== 1) { log(s, `No foe adjacent to ${action.type}.`); return s; }
    spent = action.type === 'strike' ? strike(s, foe) : shove(s, foe);
  } else if (action.type === 'brace') { s.braced = true; log(s, has(s, 'pitons') ? 'Braced and anchored on pitons.' : 'Braced: next hit halved.'); spent = true; }
  else if (action.type === 'wait') { p.stamina = Math.min(PLAYER.stamina, p.stamina + 1); log(s, 'You catch your breath: +1 stamina.'); spent = true; }
  else if (action.type === 'rope') {
    if (!has(s, 'rope')) { log(s, 'No rope yet (region 4).'); return s; }
    const foe = region(s).foes.find((f) => f.hp > 0 && !f.fled && dist(f, p) >= 2 && dist(f, p) <= 3 &&
      (f.x === p.x || f.y === p.y || Math.abs(f.x - p.x) === Math.abs(f.y - p.y)));
    if (!foe) { log(s, 'Rope-pull: no foe in line within 3 tiles.'); return s; }
    if (!spendStamina(s, 2, 'rope-pull')) return s;
    foe.intent = null; foe.stun = Math.max(foe.stun || 0, 1);
    foe.x = p.x + sign(foe.x - p.x); foe.y = p.y + sign(foe.y - p.y);
    log(s, `${FOES[foe.kind].name} rope-pulled to your side; intent broken.`);
    spent = true;
  } else if (action.type === 'throw') {
    const foe = nearestFoe(s);
    if (p.rations <= 0) { log(s, 'No rations to throw.'); return s; }
    if (!foe || dist(foe, p) > 5 || !['wolf', 'crow'].includes(foe.kind)) { log(s, 'Throw: only a wolf or crow within 5 tiles stops for food.'); return s; }
    p.rations--; foe.stun = Math.max(foe.stun || 0, 2); foe.intent = { type: 'distracted' };
    log(s, `Thrown ration: the ${FOES[foe.kind].name} stops to eat (${p.rations} rations left).`);
    spent = true;
  } else if (action.type === 'eat') {
    if (p.rations <= 0) { log(s, 'No rations left.'); return s; }
    p.rations--; p.hp = Math.min(PLAYER.hp, p.hp + PLAYER.rationHeal);
    log(s, `Ate a ration: +${PLAYER.rationHeal} HP (${p.rations} left). The telegraphed intent still lands.`);
    spent = true;
  }
  if (!spent || s.over) { planIntents(s); return s; }
  s.turn++;
  // Foes execute what they telegraphed, then telegraph the next turn.
  for (const foe of [...region(s).foes]) if (foe.hp > 0 && !foe.fled) executeFoe(s, foe);
  if (!s.over && region(s).wind && s.turn % 4 === 0) {
    if (s.braced && has(s, 'pitons')) log(s, 'Wind gust: anchored on pitons, you hold.');
    else { log(s, 'Wind gust shoves you west.'); pushPlayer(s, -1, 0, 1, 'Wind'); }
  }
  pickup(s);
  planIntents(s);
  return s;
}

export function outcomeText(s) {
  const q = s.pass.quest;
  if (s.over === 'won')
    return [`OUTCOME: HOME — quest settled (${q.title.toLowerCase()}), pass walked back changed.`,
      `${s.turn} turns, ${s.kills} foes felled, ${s.player.hp} HP and ${s.player.rations} rations left.`];
  if (s.over === 'dead')
    return [`OUTCOME: DEAD in region ${s.regionIdx + 1}/9 (${region(s).name}) — death ends the run.`,
      `Quest ${q.done ? 'settled, but the changed pass took you on the way home' : 'unsettled'}: ${s.turn} turns, ${s.kills} foes felled.`];
  return [];
}
