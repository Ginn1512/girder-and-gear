// The foreman's sample builds, one per job, drawn in level coordinates with the level's bolt ids
// (bolt0, bolt1, ...). The screenshot scenes run them, and the tests use them to prove every job
// can be done within its budget.

let n = 0;
const joint = (x, y, extra = {}) => ({ id: `s${++n}`, x, y, ...extra });
const beam = (a, b, mat) => ({ id: `sb${++n}`, a: a.id ?? a, b: b.id ?? b, mat });

/** Rustgully: a six-bay Warren truss, road deck below, timber web, steel top chord. */
export function gullyTruss() {
  n = 0;
  const nodes = [], beams = [];
  const bays = 6, x0 = 500, x1 = 1080, y = 610, rise = 108;
  const deck = ['bolt0'];
  for (let i = 1; i < bays; i++) { const j = joint(x0 + ((x1 - x0) * i) / bays, y); nodes.push(j); deck.push(j.id); }
  deck.push('bolt3');
  const top = [];
  for (let i = 0; i < bays; i++) { const j = joint(x0 + ((x1 - x0) * (i + 0.5)) / bays, y - rise); nodes.push(j); top.push(j.id); }
  for (let i = 0; i < bays; i++) beams.push(beam(deck[i], deck[i + 1], 'road'));
  for (let i = 0; i < bays; i++) { beams.push(beam(deck[i], top[i], 'wood')); beams.push(beam(deck[i + 1], top[i], 'wood')); }
  for (let i = 0; i < bays - 1; i++) beams.push(beam(top[i], top[i + 1], i === 2 ? 'steel' : 'wood'));
  beams.push(beam('bolt1', top[0], 'wood'));
  beams.push(beam('bolt4', top[bays - 1], 'wood'));
  return { nodes, beams };
}

/** Rustgully, the cheap way: a bare road deck. It snaps under the Mule. */
export function gullyBareDeck() {
  n = 0;
  const nodes = [], beams = [];
  const bays = 5, x0 = 500, x1 = 1080, y = 610;
  const deck = ['bolt0'];
  for (let i = 1; i < bays; i++) { const j = joint(x0 + ((x1 - x0) * i) / bays, y); nodes.push(j); deck.push(j.id); }
  deck.push('bolt3');
  for (let i = 0; i < bays; i++) beams.push(beam(deck[i], deck[i + 1], 'road'));
  return { nodes, beams };
}

/** Quarry Lob: a rocket tube lashed to the stone, nose up over the wall (thrust through its centre). */
export function lobRocketStone(angle = -1.2, length = 64) {
  n = 0;
  const nose = joint(300 + Math.cos(angle) * length, 681 + Math.sin(angle) * length);
  return { nodes: [nose], beams: [beam('stone', nose, 'rocket')] };
}

/** Old Kiln: a steel boom off the gantry stump and a boulder on a rope, swung into the tower. */
export function kilnWreckingBall(startX = 990, startY = 60) {
  n = 0;
  const nodes = [], beams = [];
  const tip = joint(1080, 280), brace = joint(1000, 340);
  const ball = joint(startX, startY, { kind: 'boulder' });
  nodes.push(tip, brace, ball);
  beams.push(beam('bolt1', tip, 'steel'), beam('bolt0', brace, 'steel'), beam(brace, tip, 'steel'), beam('bolt1', brace, 'steel'));
  beams.push(beam(tip, ball, 'rope'));
  return { nodes, beams };
}

/** Cinder Ridge: a long-wheelbase rover with sprung bogies. */
export function cinderRover() {
  n = 0;
  const nodes = [], beams = [];
  const w1 = joint(90, 600, { kind: 'wheel', motor: 1 });
  const w2 = joint(170, 600, { kind: 'wheel', motor: 1 });
  const w3 = joint(250, 600, { kind: 'wheel', motor: 1 });
  const a = joint(110, 560), b = joint(210, 560), c = joint(270, 566);
  nodes.push(w1, w2, w3, a, b, c);
  beams.push(beam(a, b, 'steel'), beam(b, c, 'steel'), beam(w1, a, 'wood'), beam(w2, a, 'wood'), beam(w2, b, 'wood'), beam(w3, b, 'wood'), beam(w3, c, 'wood'), beam(w1, w2, 'spring'), beam(w2, w3, 'spring'));
  return { nodes, beams };
}
