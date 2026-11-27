// Midnight Coop — configuration: the night farm, the patrols and the tuning.
// A top-down stealth escape: the turkey sneaks across a dark farmyard,
// dodges the farmer's lantern cone and the patrolling dogs, hides in the hay,
// steals 3 keys and slips out the north gate before dawn.
export const TILE = 32;
export const COLS = 30;
export const ROWS = 20;
export const VIEW_W = COLS * TILE; // 960
export const VIEW_H = ROWS * TILE; // 640

export const GAME = {
  title: 'MIDNIGHT COOP',
  subtitle: "A Turkey's Great Escape",
  timeLimit: 300, // seconds until dawn
  hearts: 3,
  keysNeeded: 3,
  cornScore: 25,
  keyScore: 500,
  timeBonusPerSecond: 10,
  ghostBonus: 500, // escape without ever being fully spotted
};

export const TURKEY = {
  radius: 13,
  walkSpeed: 150, // px per second
  sneakSpeed: 72,
  haySpeed: 60, // wading through a hay bale
  invulnerableSeconds: 2,
};

export const FARMER = {
  radius: 14,
  patrolSpeed: 58,
  searchSpeed: 85,
  chaseSpeed: 138,
  coneRange: 215,
  coneHalfAngle: 0.65, // radians, ~37 deg each side
  detectPerSecond: 75, // alert gained while the turkey is seen
  sneakDetectPerSecond: 38,
  alertDecayPerSecond: 26,
  chaseGiveUpSeconds: 2.5, // without sight before he searches
  searchSeconds: 3,
  catchRadius: 26,
  // Patrol loop, in tile coordinates (tile centres). Routed around the pond
  // and the barn so the walk never has to slide along a wall.
  waypoints: [
    [4, 15], [12, 10], [19, 16], [14, 5], [22, 2], [23, 7], [26, 7],
  ],
};

export const DOG = {
  radius: 11,
  patrolSpeed: 78,
  chaseSpeed: 168,
  coneRange: 155,
  coneHalfAngle: 0.55,
  detectPerSecond: 95,
  hearRadius: 72, // hears a running (not sneaking) turkey, no sight needed
  chaseGiveUpSeconds: 3,
  catchRadius: 22,
  patrols: [
    { name: 'Biscuit', waypoints: [[8, 6], [16, 9], [12, 13], [6, 10]] },
    { name: 'Gravy', waypoints: [[22, 3], [23, 7], [27, 8], [20, 5]] },
  ],
};

export const OVEN = {
  tile: [22, 16], // the farmhouse oven, glowing hot by the kitchen door
  heatRadiusTiles: 2.3,
  heatSecondsToBurn: 1.2,
};

// Tile kinds. Walls, trees and the oven block movement and sight; hay is a
// hiding spot (walkable, slow, and the turkey cannot be seen inside it);
// water blocks movement but not sight; the gate is the exit.
export const TILE_KIND = {
  GRASS: '.',
  PATH: ',',
  WALL: '#',
  BARN: 'B',
  HOUSE: 'K',
  OVEN: 'O',
  TREE: 'T',
  HAY: 'H',
  WATER: '~',
  GATE: 'G',
  CORN: 'C',
  KEY: '*',
  START: 'S',
};

export const BLOCKS_MOVE = new Set(['#', 'B', 'K', 'O', 'T', '~']);
export const BLOCKS_SIGHT = new Set(['#', 'B', 'K', 'O', 'T', 'H']);

// Everything the map is made of, as stamps and lists (tile coordinates).
export const MAP = {
  gate: [26, 1],
  start: [3, 17],
  farmhouse: { x0: 21, y0: 14, x1: 25, y1: 17, door: [21, 16] },
  barn: { x0: 13, y0: 6, x1: 16, y1: 8, door: [14, 8] },
  pond: { x0: 24, y0: 4, x1: 27, y1: 5 },
  trees: [
    [5, 1], [6, 1], [5, 2], [6, 2], [20, 2], [21, 2],
    [24, 3], [3, 8], [9, 13], [25, 10], [26, 10], [13, 17], [14, 17],
  ],
  hay: [
    [8, 2], [9, 3], [3, 4], [8, 11], [9, 11],
    [3, 12], [24, 8], [25, 13], [18, 16], [7, 18],
  ],
  // Dirt paths, as [x0, y0, x1, y1] runs.
  paths: [
    [3, 10, 18, 10], [17, 4, 17, 13], [4, 17, 16, 17],
    [26, 1, 26, 6], [10, 10, 10, 16], [19, 16, 20, 16],
  ],
  corn: [
    [3, 6], [11, 4], [19, 6], [3, 13], [22, 12], [8, 16], [26, 15], [15, 3],
  ],
  keys: [
    [14, 7], // inside the barn
    [20, 16], // outside the kitchen door, in the oven's glow
    [24, 1], // the far north-east field, under Gravy's nose
  ],
};

export function tileCenter(tx, ty) {
  return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
}
