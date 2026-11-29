// The yard's jobs. Each level gives the rock (polygons), the bolts the player may build from,
// the ready-made parts it places, the tools on sale, a budget with a par for the third star, and
// a goal the goals module checks while the test runs.
import { testTruck, timberTower } from './prefab-builds.js';

const FLOOR = 900;

export const LEVELS = [
  {
    key: 'gully',
    name: 'Rustgully Crossing',
    brief: 'Bridge the gully so the Mule truck can haul its crate to the flag.',
    terrain: [
      [[0, 560], [380, 560], [470, 600], [500, 610], [520, 900], [0, 900]],
      [[1080, 610], [1110, 600], [1200, 560], [1600, 560], [1600, 900], [1060, 900]],
      [[740, 900], [760, 790], [800, 770], [840, 790], [860, 900]],
    ],
    anchors: [[500, 610], [440, 586], [520, 700], [1080, 610], [1140, 586], [1060, 700], [800, 770]],
    prefabs: [testTruck('mule-', 290, 532)],
    tools: ['road', 'wood', 'steel', 'rope', 'erase'],
    budget: 5200,
    par: 3000,
    goal: { type: 'reach', who: 'mule-k1', x: 1380, flag: [1380, 560] },
    water: 840,
    timeLimit: 30,
  },
  {
    key: 'lob',
    name: 'Quarry Lob',
    brief: 'Throw the quarry stone over the wall and into the hopper.',
    terrain: [
      [[0, 700], [1600, 700], [1600, 900], [0, 900]],
      [[640, 700], [660, 430], [720, 430], [740, 700]],
      [[1240, 700], [1250, 520], [1270, 520], [1280, 690], [1440, 690], [1450, 520], [1470, 520], [1480, 700]],
    ],
    anchors: [[180, 700], [260, 700], [340, 700], [420, 700], [500, 700], [660, 430], [720, 430]],
    prefabs: [{ nodes: [{ id: 'stone', x: 300, y: 670, kind: 'boulder', r: 19, mass: 20, locked: true }], beams: [] }],
    tools: ['wood', 'steel', 'rope', 'spring', 'rocket', 'wheel', 'erase'],
    budget: 3400,
    par: 500,
    goal: { type: 'inside', who: 'stone', box: [1275, 560, 1445, 690], hold: 1 },
    timeLimit: 14,
  },
  {
    key: 'rover',
    name: 'Cinder Ridge Rover',
    brief: 'Build a rover in the bay that rolls over Cinder Ridge to the beacon.',
    terrain: [
      [[0, 640], [300, 640], [420, 610], [520, 640], [620, 590], [700, 560], [760, 600], [880, 640], [960, 640], [1010, 590], [1060, 600], [1160, 690], [1260, 690], [1300, 640], [1600, 600], [1600, 900], [0, 900]],
    ],
    anchors: [],
    buildZone: [60, 420, 300, 640],
    prefabs: [],
    tools: ['wood', 'steel', 'wheel', 'motor', 'spring', 'rocket', 'boulder', 'erase'],
    budget: 2600,
    par: 1500,
    goal: { type: 'reach-any', x: 1450, flag: [1450, 600] },
    timeLimit: 30,
  },
  {
    key: 'wreck',
    name: 'Old Kiln Demolition',
    brief: 'Bring the old kiln down: knock its cap below the red line. The gantry stump still takes bolts.',
    terrain: [
      [[0, 720], [1600, 720], [1600, 900], [0, 900]],
      [[820, 720], [850, 300], [940, 300], [960, 720]],
    ],
    anchors: [[860, 300], [920, 300], [300, 720], [420, 720], [540, 720]],
    prefabs: [timberTower('kiln-', 1180, 720, 4, 100, 72)],
    tools: ['wood', 'steel', 'rope', 'spring', 'rocket', 'wheel', 'motor', 'boulder', 'erase'],
    budget: 2400,
    par: 1300,
    goal: { type: 'below', who: 'kiln-cap', y: 600, line: [960, 600, 1400, 600] },
    timeLimit: 16,
  },
  {
    key: 'yard',
    name: 'Free Yard',
    brief: 'No job, no bill: build anything, smash anything.',
    terrain: [
      [[0, 760], [520, 760], [700, 700], [900, 700], [1000, 760], [1600, 760], [1600, 900], [0, 900]],
      [[1120, 760], [1180, 600], [1300, 600], [1340, 760]],
    ],
    anchors: [[700, 700], [900, 700], [1180, 600], [1300, 600]],
    freeAnchors: true,
    prefabs: [],
    tools: ['road', 'wood', 'steel', 'rope', 'spring', 'rocket', 'wheel', 'motor', 'boulder', 'anchor', 'erase'],
    budget: Infinity,
    par: Infinity,
    goal: { type: 'none' },
    timeLimit: Infinity,
  },
];

export const FLOOR_Y = FLOOR;

export function levelByKey(key) {
  return LEVELS.find((l) => l.key === key) ?? LEVELS[0];
}
