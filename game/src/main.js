// Boot: read ?seed= and ?shot=, run keyboard turns through the rules, and
// redraw. No network, no library — static files only.
import { FIELD } from './config.js';
import { newGame, act } from './rules.js';
import { draw } from './render.js';
import { actionForKey } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'FOOTHOLD-7';
const shot = params.get('shot');
let state = shot ? stageShot(shot, seed) : newGame(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

function fit() {
  const scale = Math.min(innerWidth / FIELD.width, innerHeight / FIELD.height);
  canvas.style.width = Math.floor(FIELD.width * scale) + 'px';
  canvas.style.height = Math.floor(FIELD.height * scale) + 'px';
}
addEventListener('resize', fit);
fit();
draw(ctx, state);
document.getElementById('status').textContent =
  `FOOTHOLD seed ${seed}: ${state.pass.quest.title}. Region ${state.regionIdx + 1} of 9.`;

addEventListener('keydown', (event) => {
  if (event.key === 'N') {
    const next = 'FOOTHOLD-' + Math.floor(Math.random() * 100000);
    location.search = '?seed=' + encodeURIComponent(next);
    return;
  }
  if (event.key === 'Enter' && state.over) {
    state = newGame(seed);
    draw(ctx, state);
    return;
  }
  if (event.key === 'H') {
    act(state, { type: 'eat' });
    draw(ctx, state);
    return;
  }
  const action = actionForKey(event);
  if (!action) return;
  event.preventDefault();
  act(state, action);
  draw(ctx, state);
  document.getElementById('status').textContent =
    `Turn ${state.turn}, HP ${Math.max(0, state.player.hp)}, region ${state.regionIdx + 1} of 9` +
    (state.over ? `, run over: ${state.over}` : '');
});
