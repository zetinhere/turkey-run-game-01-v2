// The farm dogs: Biscuit patrols the middle field, Gravy guards the north
// gate. A dog's nose is as good as its eyes — run too close and it hears
// you. Spotted, it barks (which makes the farmer suspicious too) and chases;
// it is faster than the turkey, but it gives up quickly and trots home.
import { DOG, tileCenter } from './config.js';
import { moveCircle } from './world.js';
import { updateAlert } from './vision.js';
import { distance } from './random.js';

export function createDog(spec) {
  const [tx, ty] = spec.waypoints[0];
  const start = tileCenter(tx, ty);
  return {
    name: spec.name,
    waypoints: spec.waypoints,
    x: start.x,
    y: start.y,
    homeX: start.x,
    homeY: start.y,
    radius: DOG.radius,
    facing: 0,
    state: 'patrol', // patrol | chase
    waypointIndex: 1,
    alert: 0,
    sees: false,
    heard: false,
    barking: false,
    chaseTimer: 0,
    barkCooldown: 0,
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

export function updateDog(dog, world, turkey, dt, onCaught, onBark) {
  // Hearing: running feet nearby, even out of sight (sneaking is silent).
  const hearDist = distance(dog.x, dog.y, turkey.x, turkey.y);
  dog.heard = !turkey.sneaking && !turkey.inHay && hearDist < DOG.hearRadius;

  const becameSure = updateAlert(world, dog, turkey, dt, {
    range: DOG.coneRange,
    halfAngle: DOG.coneHalfAngle,
    rate: DOG.detectPerSecond,
    sneakRate: DOG.detectPerSecond * 0.5,
    decay: 30,
    hearRate: 45,
  });

  if (dog.state === 'patrol' && (becameSure || dog.heard)) {
    dog.state = 'chase';
    dog.chaseTimer = 0;
    dog.barking = true;
    onBark(dog);
  }

  if (dog.state === 'patrol') {
    const [tx, ty] = dog.waypoints[dog.waypointIndex];
    const target = tileCenter(tx, ty);
    if (steerToward(dog, target.x, target.y, DOG.patrolSpeed, dt, world)) {
      dog.waypointIndex = (dog.waypointIndex + 1) % dog.waypoints.length;
    }
    dog.barking = false;
  } else {
    dog.chaseTimer += dt;
    dog.barking = dog.sees || dog.heard;
    if (dog.barking && dog.barkCooldown <= 0) {
      onBark(dog);
      dog.barkCooldown = 1.1;
    }
    dog.barkCooldown -= dt;
    steerToward(dog, turkey.x, turkey.y, DOG.chaseSpeed, dt, world);
    const dist = distance(dog.x, dog.y, turkey.x, turkey.y);
    const homeDist = distance(dog.x, dog.y, dog.homeX, dog.homeY);
    if (dist < DOG.catchRadius + turkey.radius && turkey.invulnerable <= 0) {
      onCaught('dog');
      dog.state = 'patrol';
      dog.alert = 0;
    } else if (dog.chaseTimer > DOG.chaseGiveUpSeconds || homeDist > 420) {
      dog.state = 'patrol';
      dog.alert = 0;
      dog.barking = false;
    }
  }
  return dog;
}

// A barking dog makes the farmer suspicious from across the yard.
export function barkRaisesFarmer(farmer, dogs, dt) {
  for (const dog of dogs) {
    if (dog.barking) farmer.alert = Math.min(100, farmer.alert + 30 * dt);
  }
}
