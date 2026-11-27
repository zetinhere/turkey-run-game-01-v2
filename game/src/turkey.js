// The turkey: a runaway bird with three hearts, a sneak, and a habit of
// hiding in hay bales. Walks, sneaks, gets caught, respawns at the coop.
import { TURKEY, GAME } from './config.js';
import { moveCircle, isHayTile } from './world.js';
import { clamp } from './random.js';

export function createTurkey(start) {
  return {
    x: start.x,
    y: start.y,
    radius: TURKEY.radius,
    facing: -Math.PI / 2,
    moving: false,
    sneaking: false,
    inHay: false,
    hearts: GAME.hearts,
    invulnerable: 0, // seconds of flashing safety after being caught
    heat: 0, // 0..1, how long it has stood in the oven's glow
    walkPhase: 0,
  };
}

export function updateTurkey(turkey, world, move, sneaking, dt) {
  turkey.sneaking = sneaking;
  turkey.inHay = isHayTile(world, turkey.x, turkey.y);
  turkey.moving = move.x !== 0 || move.y !== 0;
  let speed = sneaking ? TURKEY.sneakSpeed : TURKEY.walkSpeed;
  if (turkey.inHay) speed = Math.min(speed, TURKEY.haySpeed);
  if (turkey.moving) {
    turkey.facing = Math.atan2(move.y, move.x);
    turkey.walkPhase += dt * (sneaking ? 7 : 12);
    moveCircle(world, turkey, move.x * speed * dt, move.y * speed * dt);
  }
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
  return turkey;
}

// Caught by the farmer or a dog: lose a heart, wake up back in the coop.
export function turkeyCaught(turkey, world) {
  turkey.hearts = Math.max(0, turkey.hearts - 1);
  turkey.x = world.start.x;
  turkey.y = world.start.y;
  turkey.facing = -Math.PI / 2;
  turkey.invulnerable = TURKEY.invulnerableSeconds;
  turkey.heat = 0;
  return turkey.hearts;
}

// The oven's heat: standing in its glow builds heat; a full bar burns.
export function updateOvenHeat(turkey, world, oven, dt) {
  const dist = Math.hypot(oven.x - turkey.x, oven.y - turkey.y);
  const radius = 2.3 * 32;
  if (dist < radius && turkey.invulnerable <= 0) {
    turkey.heat = clamp(turkey.heat + dt / 1.2, 0, 1);
    if (turkey.heat >= 1) {
      turkey.heat = 0;
      return true; // burned
    }
  } else {
    turkey.heat = clamp(turkey.heat - dt * 1.5, 0, 1);
  }
  return false;
}
