// World generation: a seeded mountain pass of nine connected regions in a
// chain, west gate to east gate, each with its own terrain danger and the
// gear that answers the next one. The seed fixes the single quest (relic,
// curse or beast), the true clue at the trailhead cairn, and every layout.
import { MAP, REGION_NAMES, GEAR, FOES, QUESTS } from './config.js';
import { makeRng } from './random.js';

const { w: W, h: H } = MAP;
const key = (x, y) => x + ',' + y;

function carvePath(rng) {
  // A guaranteed west-to-east corridor: step east, wander north/south.
  const path = [];
  let y = Math.floor(H / 2);
  for (let x = 1; x < W - 1; x++) {
    path.push({ x, y });
    if (rng.chance(0.45)) {
      const dy = rng.pick([-1, 1]);
      const ny = Math.max(2, Math.min(H - 3, y + dy));
      if (ny !== y) { path.push({ x, y: ny }); y = ny; }
    }
  }
  return path;
}

function baseRegion(rng, index) {
  const tiles = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) row.push(x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : '.');
    tiles.push(row);
  }
  const path = carvePath(rng);
  const onPath = new Set(path.map((p) => key(p.x, p.y)));
  // Scatter rock and pine off the corridor; the map reads at a glance.
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (onPath.has(key(x, y))) continue;
    const r = rng.next();
    const pineBias = index === 0 ? 0.20 : 0.07;
    if (r < 0.13) tiles[y][x] = '#';
    else if (r < 0.13 + pineBias) tiles[y][x] = '^';
    else if (r < 0.20 + pineBias) tiles[y][x] = ',';
  }
  for (const p of path) tiles[p.y][p.x] = '.';
  const west = path[0], east = path[path.length - 1];
  tiles[west.y][1] = '<';
  tiles[east.y][W - 2] = '>';
  return {
    index, name: REGION_NAMES[index], tiles, path, items: [], foes: [],
    west, east, dark: index === 3, wind: index === 6, changed: false,
  };
}

function pathPoint(region, frac) {
  return region.path[Math.min(region.path.length - 1, Math.floor(region.path.length * frac))];
}

function placeFoe(rng, region, kind, frac) {
  const p = pathPoint(region, frac);
  const spots = [{ x: p.x, y: p.y - 1 }, { x: p.x + 1, y: p.y }, { x: p.x, y: p.y + 1 }, p];
  const s = spots.find((q) => region.tiles[q.y] && region.tiles[q.y][q.x] === '.') || p;
  region.foes.push({
    kind, x: s.x, y: s.y, hp: FOES[kind].hp, intent: null, home: { x: s.x, y: s.y }, fled: false,
  });
}

function columnGate(region, x, fill, gateTile) {
  const p = region.path.find((q) => q.x === x) || pathPoint(region, 0.5);
  for (let y = 1; y < H - 1; y++) region.tiles[y][x] = fill;
  region.tiles[p.y][x] = gateTile;
  return p;
}

export function generatePass(seedText) {
  const rng = makeRng(seedText);
  const questKind = rng.pick(Object.keys(QUESTS));
  const regions = [];
  for (let i = 0; i < 9; i++) regions.push(baseRegion(rng, i));

  // Region 1: home and the true clue cairn.
  const r1 = regions[0];
  r1.tiles[r1.west.y][2] = 'H';
  const cairn = pathPoint(r1, 0.22);
  r1.items.push({ x: cairn.x, y: cairn.y, kind: 'clue' });
  placeFoe(rng, r1, 'crow', 0.75);

  // Gear in the region before its danger, on the corridor where it is seen.
  for (const [kind, def] of Object.entries(GEAR)) {
    const region = regions[def.region];
    const p = pathPoint(region, kind === 'crampons' ? 0.18 : kind === 'lantern' ? 0.72 : 0.45);
    region.items.push({ x: p.x, y: p.y, kind });
  }
  // Scree wall in region 3 (climb with pitons), chasm in region 5 (rope).
  columnGate(regions[2], 15, '#', '%');
  columnGate(regions[4], 15, '~', '=');
  // Ice shelf and howling col: ice tiles you slide on without crampons.
  for (const idx of [5, 6]) {
    const region = regions[idx];
    for (const p of region.path) if (p.x > 8 && region.tiles[p.y][p.x] === '.' && rng.chance(0.55)) region.tiles[p.y][p.x] = '*';
    for (let y = 1; y < H - 1; y++) for (let x = 9; x < W - 1; x++)
      if (region.tiles[y][x] === '.' && rng.chance(0.25)) region.tiles[y][x] = '*';
  }
  // A spare ration in the shrine cirque; clue stones hint the next danger.
  for (const idx of [3, 5, 7]) {
    const rationAt = pathPoint(regions[idx], 0.4);
    regions[idx].items.push({ x: rationAt.x, y: rationAt.y, kind: 'ration' });
  }
  const hints = ['pitons ahead', 'scree wall: pitons', 'dark ahead: lantern', 'chasm: rope',
    'ice: crampons', 'wind: brace, anchored', 'the vault is east', 'quest site east', 'turn for home'];
  regions.forEach((region, i) => {
    const p = pathPoint(region, 0.12);
    region.items.push({ x: p.x, y: p.y, kind: 'stone', hint: hints[i] });
  });

  // Ordinary foes per region: the encounters the priced choices answer.
  const roster = [[], ['wolf', 'goat'], ['wolf', 'crow'], ['wolf', 'goat'],
    ['goat', 'crow'], ['wolf', 'goat'], ['wolf', 'goat'], ['wolf', 'goat', 'crow'], ['wolf', 'goat']];
  roster.forEach((kinds, i) => kinds.forEach((kind, j) => placeFoe(rng, regions[i], kind, 0.55 + j * 0.16)));

  // Quest site in region 9, guarded; the beast is itself the site.
  const vault = regions[8];
  const site = pathPoint(vault, 0.92);
  if (questKind === 'beast') {
    vault.foes.push({ kind: 'beast', x: site.x, y: site.y, hp: FOES.beast.hp, intent: null, home: { ...site }, fled: false });
  } else {
    vault.items.push({ x: site.x, y: site.y, kind: questKind });
  }

  const quest = {
    kind: questKind, done: false,
    title: QUESTS[questKind].verb,
    clue: `True clue (cairn, region 1): ${QUESTS[questKind].site}. ` +
      'Gear on the way gets you past each danger: pitons, lantern, rope, crampons. ' +
      'Then the pass changes behind you — walk it home to H.',
  };
  return { seed: String(seedText), quest, regions };
}

// The return leg: once the quest is settled the pass is changed — snowfall
// ices the floor, rockfalls choke the verges, snow wraiths walk regions
// 2-8, and every region is renamed snowbound. The corridor stays walkable;
// the choices on it do not stay the same.
export function changePass(pass) {
  const rng = makeRng(pass.seed + ':return');
  for (const region of pass.regions) {
    region.changed = true;
    region.name = REGION_NAMES[region.index] + ' — snowbound';
    const onPath = new Set(region.path.map((p) => key(p.x, p.y)));
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const t = region.tiles[y][x];
      if (t === '.' && rng.chance(onPath.has(key(x, y)) ? 0.16 : 0.30)) region.tiles[y][x] = '*';
      else if ((t === '^' || t === ',') && rng.chance(0.35)) region.tiles[y][x] = 'R';
    }
    if ([1, 3, 5, 7].includes(region.index)) {
      const p = pathPoint(region, 0.5);
      region.foes.push({ kind: 'wraith', x: p.x, y: p.y, hp: FOES.wraith.hp, intent: null, home: { ...p }, fled: false });
    }
  }
}

export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  return region.tiles[y][x];
}
