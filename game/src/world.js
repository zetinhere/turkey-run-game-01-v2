// The night farm: builds the tile grid from the config stamps, answers
// movement collision and line-of-sight, and owns the pickups (corn, keys)
// and the gate.
import {
  TILE, COLS, ROWS, MAP, BLOCKS_MOVE, BLOCKS_SIGHT, tileCenter,
} from './config.js';

export function buildWorld() {
  // Start all grass, ringed by fence.
  const grid = [];
  for (let y = 0; y < ROWS; y++) {
    grid.push(new Array(COLS).fill('.'));
    grid[y][0] = '#';
    grid[y][COLS - 1] = '#';
  }
  for (let x = 0; x < COLS; x++) {
    grid[0][x] = '#';
    grid[ROWS - 1][x] = '#';
  }

  // Dirt paths.
  for (const [x0, y0, x1, y1] of MAP.paths) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
        if (grid[y][x] === '.') grid[y][x] = ',';
      }
    }
  }

  // The pond.
  for (let y = MAP.pond.y0; y <= MAP.pond.y1; y++) {
    for (let x = MAP.pond.x0; x <= MAP.pond.x1; x++) grid[y][x] = '~';
  }

  // Trees and hay bales.
  for (const [x, y] of MAP.trees) grid[y][x] = 'T';
  for (const [x, y] of MAP.hay) grid[y][x] = 'H';

  // The barn, with its door.
  const barn = MAP.barn;
  for (let y = barn.y0; y <= barn.y1; y++) {
    for (let x = barn.x0; x <= barn.x1; x++) grid[y][x] = 'B';
  }
  grid[barn.door[1]][barn.door[0]] = ',';
  grid[barn.y0 + 1][barn.x0 + 1] = ','; // barn floor, where key 1 waits

  // The farmhouse, with its door and the glowing oven just inside it.
  const house = MAP.farmhouse;
  for (let y = house.y0; y <= house.y1; y++) {
    for (let x = house.x0; x <= house.x1; x++) grid[y][x] = 'K';
  }
  grid[house.door[1]][house.door[0]] = ',';
  grid[house.y0 + 1][house.x0 + 1] = ',';
  grid[house.y0 + 1][house.x0 + 2] = ',';
  grid[house.y0 + 1][house.x0 + 3] = ',';
  grid[house.y0 + 2][house.x0 + 1] = ',';
  grid[house.y0 + 2][house.x0 + 2] = ',';
  grid[house.y0 + 2][house.x0 + 3] = ',';
  grid[16][22] = 'O'; // the oven

  // The gate in the north fence, the start in the coop. The gate is two
  // tiles tall so its lower half shows below the HUD bar.
  grid[MAP.gate[1]][MAP.gate[0]] = 'G';
  grid[MAP.gate[1] - 1][MAP.gate[0]] = 'G';
  grid[MAP.start[1]][MAP.start[0]] = 'S';

  const corn = MAP.corn.map(([x, y]) => ({ ...tileCenter(x, y), tx: x, ty: y, taken: false }));
  const keys = MAP.keys.map(([x, y]) => ({ ...tileCenter(x, y), tx: x, ty: y, taken: false }));
  const oven = tileCenter(22, 16);

  return { grid, corn, keys, oven, gate: tileCenter(...MAP.gate), start: tileCenter(...MAP.start) };
}

export function tileAt(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return '#';
  return world.grid[ty][tx];
}

export function tileAtPx(world, x, y) {
  return tileAt(world, Math.floor(x / TILE), Math.floor(y / TILE));
}

export function isBlockedMove(world, x, y) {
  return BLOCKS_MOVE.has(tileAtPx(world, x, y));
}

export function isHayTile(world, x, y) {
  return tileAtPx(world, x, y) === 'H';
}

// Move a circle, sliding along walls: try the full step, then each axis.
export function moveCircle(world, body, dx, dy) {
  const r = body.radius;
  const tryMove = (nx, ny) => {
    const points = [
      [nx - r * 0.7, ny - r * 0.7], [nx + r * 0.7, ny - r * 0.7],
      [nx - r * 0.7, ny + r * 0.7], [nx + r * 0.7, ny + r * 0.7],
      [nx, ny - r], [nx, ny + r], [nx - r, ny], [nx + r, ny],
    ];
    return points.every(([px, py]) => !isBlockedMove(world, px, py));
  };
  if (tryMove(body.x + dx, body.y + dy)) {
    body.x += dx;
    body.y += dy;
    return true;
  }
  if (dx !== 0 && tryMove(body.x + dx, body.y)) {
    body.x += dx;
    return true;
  }
  if (dy !== 0 && tryMove(body.x, body.y + dy)) {
    body.y += dy;
    return true;
  }
  return false;
}

// Line of sight between two points, sampled every 6px: blocked by walls,
// trees, the oven and hay (a bale hides whatever is behind it).
export function hasLineOfSight(world, ax, ay, bx, by) {
  const dist = Math.hypot(bx - ax, by - ay);
  const steps = Math.max(1, Math.ceil(dist / 6));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const kind = tileAtPx(world, ax + (bx - ax) * t, ay + (by - ay) * t);
    if (BLOCKS_SIGHT.has(kind)) return false;
  }
  return true;
}

// The turkey is hidden while it stands inside a hay bale.
export function isHidden(world, turkey) {
  return isHayTile(world, turkey.x, turkey.y);
}

// Pickups the turkey walks over: corn (+score) and keys (unlock the gate).
export function collectPickups(world, turkey, onCorn, onKey) {
  for (const cob of world.corn) {
    if (!cob.taken && Math.hypot(cob.x - turkey.x, cob.y - turkey.y) < 24) {
      cob.taken = true;
      onCorn(cob);
    }
  }
  for (const key of world.keys) {
    if (!key.taken && Math.hypot(key.x - turkey.x, key.y - turkey.y) < 26) {
      key.taken = true;
      onKey(key);
    }
  }
}

// The gate opens only once every key is stolen.
export function gateUnlocked(world) {
  return world.keys.every((key) => key.taken);
}

export function atGate(world, turkey) {
  return Math.hypot(world.gate.x - turkey.x, world.gate.y - turkey.y) < 26;
}
