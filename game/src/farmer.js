// The farmer: he walks his lantern patrol around the farm, and when his
// light falls on the turkey his suspicion grows. Sure of himself, he drops
// the lantern, draws the carving knife and chases. Lose him and he searches
// where he last saw the bird, then goes back to his rounds.
import { FARMER, tileCenter } from './config.js';
import { moveCircle } from './world.js';
import { updateAlert } from './vision.js';
import { angleDifference, clamp, distance } from './random.js';

export function createFarmer() {
  const [tx, ty] = FARMER.waypoints[0];
  const start = tileCenter(tx, ty);
  return {
    x: start.x,
    y: start.y,
    radius: FARMER.radius,
    facing: 0,
    state: 'patrol', // patrol | chase | search
    waypointIndex: 1,
    alert: 0,
    sees: false,
    lastSeen: null,
    loseSightTimer: 0,
    searchTimer: 0,
    searchLook: 0,
    knifeOut: false,
  };
}

function steerToward(body, tx, ty, speed, dt, world) {
  const dx = tx - body.x;
  const dy = ty - body.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return true;
  const step = Math.min(dist, speed * dt);
  body.facing = Math.atan2(dy, dx);
  moveCircle(world, body, (dx / dist) * step, (dy / dist) * step);
  return false;
}

export function updateFarmer(farmer, world, turkey, dt, onCaught) {
  // Suspicion only grows while the turkey is out of the hay and in the light.
  const becameSure = updateAlert(world, farmer, turkey, dt, {
    range: FARMER.coneRange,
    halfAngle: FARMER.coneHalfAngle,
    rate: FARMER.detectPerSecond,
    sneakRate: FARMER.sneakDetectPerSecond,
    decay: FARMER.alertDecayPerSecond,
  });

  if (farmer.state !== 'chase' && becameSure) {
    farmer.state = 'chase';
    farmer.knifeOut = true;
    farmer.loseSightTimer = 0;
  }

  if (farmer.state === 'patrol') {
    const [tx, ty] = FARMER.waypoints[farmer.waypointIndex];
    const target = tileCenter(tx, ty);
    if (steerToward(farmer, target.x, target.y, FARMER.patrolSpeed, dt, world)) {
      farmer.waypointIndex = (farmer.waypointIndex + 1) % FARMER.waypoints.length;
    }
    if (farmer.alert > 55 && farmer.sees) {
      // He is getting suspicious: turn toward the bird.
      farmer.facing += angleDifference(farmer.facing, Math.atan2(turkey.y - farmer.y, turkey.x - farmer.x)) * dt * 2;
    }
  } else if (farmer.state === 'chase') {
    farmer.lastSeen = { x: turkey.x, y: turkey.y };
    if (farmer.sees) {
      farmer.loseSightTimer = 0;
    } else {
      farmer.loseSightTimer += dt;
      if (farmer.loseSightTimer > FARMER.chaseGiveUpSeconds) {
        farmer.state = 'search';
        farmer.searchTimer = 0;
        farmer.knifeOut = false;
      }
    }
    if (farmer.state === 'chase') {
      steerToward(farmer, turkey.x, turkey.y, FARMER.chaseSpeed, dt, world);
      if (distance(farmer.x, farmer.y, turkey.x, turkey.y) < FARMER.catchRadius + turkey.radius
        && turkey.invulnerable <= 0) {
        onCaught('farmer');
      }
    }
  } else if (farmer.state === 'search') {
    farmer.searchTimer += dt;
    if (farmer.lastSeen) {
      const arrived = steerToward(farmer, farmer.lastSeen.x, farmer.lastSeen.y, FARMER.searchSpeed, dt, world);
      if (arrived) {
        // Look around, sweeping the lantern.
        farmer.searchLook += dt;
        farmer.facing += dt * 2.4;
      }
    }
    if (farmer.searchTimer > FARMER.searchSeconds + 2) {
      farmer.state = 'patrol';
      farmer.alert = 0;
      farmer.lastSeen = null;
    }
  }

  farmer.alert = clamp(farmer.alert, 0, 100);
  return farmer;
}
