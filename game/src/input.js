// Keyboard turns: arrows/WASD/vi move (bumping a foe strikes it), and the
// priced verbs sit on single keys beside the movement hand.
const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
  q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1],
};
const VERBS = { f: 'strike', g: 'shove', r: 'rope', t: 'throw' };

/** Map a keydown to a rules action, or null. H/N/Enter are handled by main. */
export function actionForKey(event) {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (MOVES[key] && !(key === 'b' && event.shiftKey)) {
    const [dx, dy] = MOVES[key];
    return { type: 'move', dx, dy };
  }
  if (key === 'B' || event.key === 'B') return { type: 'brace' };
  if (VERBS[key]) return { type: VERBS[key] };
  if (key === '.') return { type: 'wait' };
  return null;
}
