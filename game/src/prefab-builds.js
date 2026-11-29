// Ready-made builds a level places for the player: the yard's test truck and a demolition tower.
// Each returns blueprint pieces (nodes and beams) with ids under its own prefix and a `locked`
// flag, so the editor shows them but never lets the player edit or bill them.

/** The Mule: a six-joint steel truck with two motor wheels and a heavy crate on the bed. */
export function testTruck(prefix, x, y, crateMass = 34) {
  const id = (s) => `${prefix}${s}`;
  const nodes = [
    { id: id('w1'), x, y, kind: 'wheel', motor: 1 },
    { id: id('w2'), x: x + 96, y, kind: 'wheel', motor: 1 },
    { id: id('b1'), x: x - 16, y: y - 30 },
    { id: id('b2'), x: x + 48, y: y - 32 },
    { id: id('b3'), x: x + 116, y: y - 30 },
    { id: id('c1'), x: x + 92, y: y - 64 },
    { id: id('k1'), x: x + 14, y: y - 58, kind: 'boulder', r: 17, mass: crateMass, look: 'crate' },
  ];
  const pairs = [['w1', 'b1'], ['w1', 'b2'], ['w2', 'b2'], ['w2', 'b3'], ['b1', 'b2'], ['b2', 'b3'], ['w1', 'w2'], ['b3', 'c1'], ['b2', 'c1'], ['k1', 'b1'], ['k1', 'b2']];
  const beams = pairs.map(([a, b], i) => ({ id: id(`s${i}`), a: id(a), b: id(b), mat: 'steel', unbreakable: true }));
  return { nodes: nodes.map((n) => ({ ...n, locked: true })), beams: beams.map((b) => ({ ...b, locked: true })) };
}

/** An old, dry timber tower bolted to the ground (half the strength of new timber), for the demolition level. */
export function timberTower(prefix, x, groundY, floors = 4, width = 90, storey = 70) {
  const id = (s) => `${prefix}${s}`;
  const nodes = [];
  const beams = [];
  for (let f = 0; f <= floors; f++) {
    const w = width - f * 8;
    nodes.push({ id: id(`l${f}`), x: x - w / 2, y: groundY - f * storey, anchor: f === 0 });
    nodes.push({ id: id(`r${f}`), x: x + w / 2, y: groundY - f * storey, anchor: f === 0 });
  }
  let n = 0;
  const beam = (a, b) => beams.push({ id: id(`t${n++}`), a: id(a), b: id(b), mat: 'wood', brittle: 0.5 });
  for (let f = 0; f < floors; f++) {
    beam(`l${f}`, `l${f + 1}`);
    beam(`r${f}`, `r${f + 1}`);
    beam(`l${f + 1}`, `r${f + 1}`);
    beam(f % 2 === 0 ? `l${f}` : `r${f}`, f % 2 === 0 ? `r${f + 1}` : `l${f + 1}`);
  }
  nodes.push({ id: id('cap'), x, y: groundY - floors * storey - 40 });
  beam(`l${floors}`, 'cap');
  beam(`r${floors}`, 'cap');
  return { nodes: nodes.map((p) => ({ ...p, locked: true })), beams: beams.map((b) => ({ ...b, locked: true })) };
}
