// Vision: a watcher sees the turkey when it stands inside the lantern
// cone, within range, with a clear line of sight — and the turkey is not
// hiding in the hay. Sneaking halves how fast the watcher gets sure.
import { angleDifference, clamp } from './random.js';
import { hasLineOfSight, isHidden } from './world.js';

export function canSee(world, watcher, turkey, range, halfAngle) {
  if (isHidden(world, turkey)) return false;
  const dx = turkey.x - watcher.x;
  const dy = turkey.y - watcher.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range) return false;
  if (dist < 26) return hasLineOfSight(world, watcher.x, watcher.y, turkey.x, turkey.y);
  const angle = Math.atan2(dy, dx);
  if (Math.abs(angleDifference(watcher.facing, angle)) > halfAngle) return false;
  return hasLineOfSight(world, watcher.x, watcher.y, turkey.x, turkey.y);
}

// Raises watcher.alert (0..100) while the turkey is seen, decays otherwise.
// Returns true the moment the watcher becomes sure (alert hits 100).
export function updateAlert(world, watcher, turkey, dt, opts) {
  const seen = canSee(world, watcher, turkey, opts.range, opts.halfAngle);
  let rate = seen ? (turkey.sneaking ? opts.sneakRate : opts.rate) : -opts.decay;
  if (!seen && watcher.heard) rate = opts.hearRate ?? 0; // dogs hear running feet
  watcher.alert = clamp(watcher.alert + rate * dt, 0, 100);
  watcher.sees = seen;
  return seen && watcher.alert >= 100;
}
