// FOOTHOLD tuning: every number, name and colour the game uses, in one place.
// The playfield is a fixed 1280x720 logical canvas; the renderer scales it to
// the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const MAP = { w: 30, h: 19, tile: 27, x: 18, y: 74 };
export const PANEL_X = 866;

export const PLAYER = { hp: 18, stamina: 6, rations: 4, strike: 2, rationHeal: 7 };

export const REGION_NAMES = [
  'Trailhead Pines', 'Scree Steps', 'Lantern Hollow', 'Wind Teeth',
  'Chasm Bridge', 'Ice Shelf', 'Howling Col', 'Shrine Cirque', 'Summit Vault',
];

// Gear is found in the pass and each piece opens a named danger ahead of it:
// pitons climb scree and anchor against wind, the lantern reads intents in
// the dark, rope crosses the chasm bridge, crampons walk ice without sliding.
export const GEAR = {
  pitons:   { glyph: 'p', name: 'Pitons',   region: 1, verb: 'climb scree %, anchor vs wind' },
  lantern:  { glyph: 'l', name: 'Lantern',  region: 2, verb: 'read intents in dark regions' },
  rope:     { glyph: 'r', name: 'Rope',     region: 3, verb: 'cross bridge =, pull foes (R)' },
  crampons: { glyph: 'c', name: 'Crampons', region: 5, verb: 'walk ice * without sliding' },
};

// Ordinary foes. Each telegraphs one intent a turn ahead; the priced choice
// is how you answer it (strike, shove, brace, rope-pull, throw a ration).
export const FOES = {
  wolf:  { glyph: 'w', name: 'Pass Wolf', hp: 3, bite: 2, note: 'lunges 2 tiles in a line' },
  goat:  { glyph: 'g', name: 'Scree Goat', hp: 4, bite: 1, note: 'rams: shoves you 2 tiles' },
  crow:  { glyph: 'k', name: 'Ration Crow', hp: 2, bite: 0, note: 'steals a ration, then flees' },
  wraith:{ glyph: 'S', name: 'Snow Wraith', hp: 3, bite: 2, note: 'return leg only; drains stamina' },
  beast: { glyph: 'B', name: 'The Pass Beast', hp: 10, bite: 3, note: 'quest beast: shove breaks its charge' },
};

export const QUESTS = {
  relic: { verb: 'Recover the relic', glyph: '*', site: 'a relic glinting in the Summit Vault' },
  curse: { verb: 'Break the curse', glyph: '&', site: 'a cursed shrine in the Summit Vault' },
  beast: { verb: 'Drive out the beast', glyph: 'B', site: 'the Pass Beast denning in the Summit Vault' },
};

export const PALETTE = {
  bg: '#0d1218', panel: '#16202b', panelEdge: '#2c4257', text: '#eef3f6',
  muted: '#9db2c2', amber: '#ffc857', teal: '#5ee0c0', red: '#ff6b5e',
  violet: '#c39bff', floor: '#5b7183', rock: '#aebfd0', pine: '#4fae7d',
  ice: '#bfe9ff', hazard: '#ff9d5c', dark: '#33414f',
};
export const FONT = 'ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace';
export const CREDITS = 'Art: original ASCII glyphs drawn in code; no external asset pack used.';
