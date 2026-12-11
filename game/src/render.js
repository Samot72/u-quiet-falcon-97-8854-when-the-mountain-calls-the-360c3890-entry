// Rendering: the ASCII map reads at a glance — one glyph per tile, foes in
// colour with HP, telegraphed intent tiles outlined in red — beside a panel
// naming seed, region, quest, true clue, gear, intents and priced choices.
import { FIELD, MAP, PANEL_X, PALETTE, FONT, GEAR, FOES, QUESTS, CREDITS } from './config.js';
import { region, has, intentText, pricedChoices, outcomeText } from './rules.js';

const TILE_COLORS = {
  '#': PALETTE.rock, '^': PALETTE.pine, '.': PALETTE.floor, ',': '#8a7a5c',
  '%': PALETTE.hazard, '~': '#4fa8e0', '=': '#d9a05b', '*': PALETTE.ice,
  '>': PALETTE.teal, '<': PALETTE.teal, 'H': PALETTE.amber, 'R': '#c8d6e2',
};
const FOE_COLORS = { wolf: PALETTE.red, goat: PALETTE.hazard, crow: PALETTE.violet, wraith: '#dff4ff', beast: '#ff3b30' };

function wrap(ctx, text, x, y, maxWidth, lineHeight, maxLines = 99) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y); y += lineHeight; lines++; line = word;
      if (lines >= maxLines) return y;
    } else line = trial;
  }
  if (line) { ctx.fillText(line, x, y); y += lineHeight; }
  return y;
}

function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(title, x + 12, y + 22);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `14.5px ${FONT}`;
  return y + 44;
}

export function draw(ctx, s) {
  const r = region(s), p = s.player;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textBaseline = 'alphabetic';

  // Header: title, seed, region, quest, vitals.
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('FOOTHOLD', 18, 38);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText(`seed ${s.pass.seed} · Region ${s.regionIdx + 1}/9 ${r.name}`, 196, 38);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Quest: ${s.pass.quest.title}${s.pass.quest.done ? ' ✓ SETTLED — return home to H' : ' (region 9)'}`, 196, 60);
  ctx.fillStyle = p.hp <= 4 ? PALETTE.red : PALETTE.teal;
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`HP ${Math.max(0, p.hp)}/18 · Stam ${p.stamina}/6 · Rations ${p.rations} · Turn ${s.turn}`, 1266, 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('9 regions: ' + s.pass.regions.map((_, i) => (i === s.regionIdx ? `[${i + 1}]` : `${i + 1}`)).join('-'), 880, 60);

  // Map.
  const dark = r.dark && !has(s, 'lantern');
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  for (let y = 0; y < MAP.h; y++) for (let x = 0; x < MAP.w; x++) {
    const t = r.tiles[y][x];
    const cx = MAP.x + x * MAP.tile + MAP.tile / 2;
    const cy = MAP.y + y * MAP.tile + 20;
    const far = dark && Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) > 5;
    ctx.fillStyle = far ? PALETTE.dark : (TILE_COLORS[t] || PALETTE.floor);
    ctx.fillText(far ? '·' : t, cx, cy);
  }
  // Items: gear, clue cairn, stones, ration, quest site.
  for (const item of r.items) {
    const cx = MAP.x + item.x * MAP.tile + MAP.tile / 2;
    const cy = MAP.y + item.y * MAP.tile + 20;
    let glyph = '!', color = PALETTE.amber;
    if (GEAR[item.kind]) { glyph = GEAR[item.kind].glyph; color = PALETTE.teal; }
    else if (item.kind === 'ration') { glyph = 'o'; color = '#ffd9a0'; }
    else if (item.kind === 'relic' || item.kind === 'curse') { glyph = QUESTS[item.kind].glyph; color = PALETTE.amber; }
    else if (item.kind === 'stone') { glyph = '!'; color = PALETTE.muted; }
    ctx.fillStyle = color;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(glyph, cx, cy);
  }
  // Telegraphed intent tiles, then foes, then @.
  for (const foe of r.foes) {
    if (foe.hp <= 0 || foe.fled || !foe.intent || foe.intent.tx === undefined) continue;
    if (dark && Math.max(Math.abs(foe.x - p.x), Math.abs(foe.y - p.y)) > 1) continue;
    const x = MAP.x + foe.intent.tx * MAP.tile, y = MAP.y + foe.intent.ty * MAP.tile;
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1.5, y + 1.5, MAP.tile - 3, MAP.tile - 3);
    ctx.fillStyle = PALETTE.red;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText('!', x + MAP.tile - 5, y + 11);
  }
  for (const foe of r.foes) {
    if (foe.hp <= 0 || foe.fled) continue;
    const cx = MAP.x + foe.x * MAP.tile + MAP.tile / 2;
    const cy = MAP.y + foe.y * MAP.tile + 20;
    ctx.fillStyle = FOE_COLORS[foe.kind];
    ctx.font = `bold 23px ${FONT}`;
    ctx.fillText(FOES[foe.kind].glyph, cx, cy);
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(cx - 9, cy + 3, 18 * Math.max(0, foe.hp) / FOES[foe.kind].hp, 3);
  }
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `bold 25px ${FONT}`;
  ctx.fillText('@', MAP.x + p.x * MAP.tile + MAP.tile / 2, MAP.y + p.y * MAP.tile + 21);
  ctx.textAlign = 'left';

  // Log under the map.
  let ly = panelBox(ctx, 18, 522, 828, 132, 'LOG — what just happened, what it cost');
  ctx.font = `14.5px ${FONT}`;
  for (const line of s.log.slice(-4)) ly = wrap(ctx, '· ' + line, 30, ly, 800, 19, 2);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13.5px ${FONT}`;
  ctx.fillText('Move/bump-strike: arrows/WASD/vi · F strike · G shove · B brace · . wait · R rope · T throw ration · H eat · N new seed', 18, 682);
  ctx.fillText(CREDITS, 18, 704);

  // Side panel: clue, gear, intents, priced choices, legend.
  const pw = FIELD.width - PANEL_X - 14;
  let y = panelBox(ctx, PANEL_X, 74, pw, 118, 'TRUE CLUE');
  ctx.font = `14px ${FONT}`;
  wrap(ctx, s.pass.quest.clue, PANEL_X + 12, y, pw - 24, 18, 4);

  y = panelBox(ctx, PANEL_X, 200, pw, 104, 'GEAR CARRIED — verbs that gate danger');
  for (const [kind, def] of Object.entries(GEAR)) {
    ctx.fillStyle = has(s, kind) ? PALETTE.teal : PALETTE.muted;
    ctx.fillText(`${has(s, kind) ? '✓' : '·'} ${def.glyph} ${def.name}: ${def.verb}`, PANEL_X + 12, y);
    y += 19;
  }

  y = panelBox(ctx, PANEL_X, 312, pw, 112, 'TELEGRAPHED INTENTS — next turn');
  ctx.fillStyle = PALETTE.text;
  const near = r.foes.filter((f) => f.hp > 0 && !f.fled)
    .sort((a, b) => Math.max(Math.abs(a.x - p.x), Math.abs(a.y - p.y)) - Math.max(Math.abs(b.x - p.x), Math.abs(b.y - p.y)))
    .slice(0, 3);
  if (!near.length) ctx.fillText('No foes in this region.', PANEL_X + 12, y);
  for (const foe of near) y = wrap(ctx, '⚠ ' + intentText(s, foe), PANEL_X + 12, y, pw - 24, 18, 2);

  y = panelBox(ctx, PANEL_X, 432, pw, 176, 'ORDINARY ENCOUNTER — PRICED CHOICES');
  ctx.font = `13.5px ${FONT}`;
  for (const line of pricedChoices(s)) y = wrap(ctx, line, PANEL_X + 12, y, pw - 24, 17, 2);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  wrap(ctx, 'Legend: # rock ^ pine % scree ~ chasm = bridge * ice R rockfall > east < west H home ! clue', PANEL_X + 4, 626, pw - 8, 17, 2);
  wrap(ctx, 'Death ends the run — settle quest, walk home.', PANEL_X + 4, 662, pw - 8, 17, 2);

  // Outcome overlay.
  if (s.over) {
    ctx.fillStyle = 'rgba(6,10,14,0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const oy = panelBox(ctx, 240, 210, 800, 250, s.over === 'won' ? '★ THE MOUNTAIN LETS YOU GO' : '✝ THE MOUNTAIN KEEPS YOU');
    ctx.font = `bold 19px ${FONT}`;
    let yy = oy + 16;
    for (const line of outcomeText(s)) yy = wrap(ctx, line, 276, yy, 728, 27, 3);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    yy = wrap(ctx, `Seed ${s.pass.seed} · gear: ${p.gear.map((g) => GEAR[g].name).join(', ') || 'none'} · ` +
      'every ordinary encounter was a priced choice: strike, shove, brace, rope, ration.', 276, yy + 10, 728, 23, 3);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillText('Press N for a new seed, Enter to replay this seed.', 276, yy + 26);
  }
}
