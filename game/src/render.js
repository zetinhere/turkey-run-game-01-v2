// Rendering: the night farm, drawn top-down on one canvas — moonlit grass,
// the farmhouse oven glowing, lantern cones sweeping the yard, the turkey
// sneaking between hay bales. Everything is vector-drawn; no image assets.
import { TILE, COLS, ROWS, VIEW_W, VIEW_H, FARMER } from './config.js';
import { tileAt, gateUnlocked } from './world.js';

const NIGHT = 'rgba(8, 12, 28, 0.48)';

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-8, -3, -5, -10, 0, -5);
  ctx.bezierCurveTo(5, -10, 8, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5a6e' : 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.stroke();
  ctx.restore();
}

function drawKeyIcon(ctx, x, y, size, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = lit ? '#ffd94a' : 'rgba(255,255,255,0.35)';
  ctx.fillStyle = lit ? '#ffd94a' : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = Math.max(1.5, size / 8);
  ctx.beginPath();
  ctx.arc(-size * 0.18, 0, size * 0.26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.05, 0);
  ctx.lineTo(size * 0.5, 0);
  ctx.moveTo(size * 0.32, 0);
  ctx.lineTo(size * 0.32, size * 0.22);
  ctx.moveTo(size * 0.46, 0);
  ctx.lineTo(size * 0.46, size * 0.22);
  ctx.stroke();
  ctx.restore();
}

function drawCornIcon(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#ffcf3d';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.32, size * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a91c';
  for (let r = -1; r <= 1; r++) {
    for (let c = -1; c <= 1; c++) {
      ctx.beginPath();
      ctx.arc(c * size * 0.14, r * size * 0.26, size * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#7ec850';
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, size * 0.3);
  ctx.lineTo(0, size * 0.62);
  ctx.lineTo(size * 0.3, size * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// The turkey, drawn top-down: brown body, fanned tail, red wattle, beak
// pointing where it faces. It bobs while it walks and crouches while sneaking.
export function drawTurkey(ctx, turkey, time) {
  const bob = turkey.moving ? Math.sin(turkey.walkPhase) * 1.5 : Math.sin(time * 2) * 0.6;
  const squash = turkey.sneaking ? 0.82 : 1;
  ctx.save();
  ctx.translate(turkey.x, turkey.y + bob * 0.4);
  ctx.rotate(turkey.facing);
  ctx.scale(1, squash);
  if (turkey.invulnerable > 0 && Math.floor(time * 8) % 2 === 0) ctx.globalAlpha = 0.35;
  // Tail fan.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.42);
    ctx.beginPath();
    ctx.ellipse(-13, 0, 9, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(2, 0, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#54341a';
  ctx.beginPath();
  ctx.ellipse(-2, 6, 7, 3.5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Head + beak + wattle.
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.arc(12, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.moveTo(16, -2.5);
  ctx.lineTo(22, 0);
  ctx.lineTo(16, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23c3c';
  ctx.beginPath();
  ctx.arc(15, 3.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(13.5, -2, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The farmer: overalls, straw hat, and a lantern in patrol — or the carving
// knife when he is chasing.
export function drawFarmer(ctx, farmer) {
  ctx.save();
  ctx.translate(farmer.x, farmer.y);
  ctx.rotate(farmer.facing);
  // Lantern glow behind him when patrolling.
  if (!farmer.knifeOut) {
    const glow = ctx.createRadialGradient(14, 0, 2, 14, 0, 26);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.5)');
    glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(14, 0, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body: blue overalls.
  ctx.fillStyle = '#3a5a8c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4a75';
  ctx.fillRect(-4, -8, 10, 16);
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(11, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b64a';
  ctx.beginPath();
  ctx.ellipse(11, 0, 9.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b3922e';
  ctx.beginPath();
  ctx.arc(11, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  // Lantern in hand, or the knife.
  if (farmer.knifeOut) {
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -4);
    ctx.lineTo(26, -8);
    ctx.stroke();
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(11, -6, 5, 4);
  } else {
    ctx.fillStyle = '#3a2c14';
    ctx.fillRect(15, -4, 4, 8);
    ctx.fillStyle = '#ffd682';
    ctx.fillRect(16, -3, 2.5, 6);
  }
  ctx.restore();
}

// A farm dog: brown, floppy ears, tail up when it chases.
export function drawDog(ctx, dog, time) {
  ctx.save();
  ctx.translate(dog.x, dog.y);
  ctx.rotate(dog.facing);
  const wag = dog.state === 'chase' ? Math.sin(time * 14) * 0.5 : Math.sin(time * 3) * 0.15;
  // Tail.
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.quadraticCurveTo(-17, -4 + wag * 6, -19, -8 + wag * 6);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.fillStyle = '#5a3418';
  ctx.beginPath();
  ctx.ellipse(8, -5, 4, 2.6, 0.4, 0, Math.PI * 2);
  ctx.ellipse(8, 5, 4, 2.6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head + snout.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(11, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c89a6a';
  ctx.beginPath();
  ctx.ellipse(15, 0, 3.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(17.5, 0, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Bark marks.
  if (dog.barking) {
    ctx.save();
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    const label = 'WOOF!';
    ctx.strokeText(label, dog.x, dog.y - 20);
    ctx.fillText(label, dog.x, dog.y - 20);
    ctx.restore();
  }
}

// A vision cone: a soft wedge of lantern light on the grass.
export function drawCone(ctx, watcher, range, halfAngle, color) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(watcher.x, watcher.y);
  ctx.arc(watcher.x, watcher.y, range, watcher.facing - halfAngle, watcher.facing + halfAngle);
  ctx.closePath();
  const grad = ctx.createRadialGradient(watcher.x, watcher.y, 10, watcher.x, watcher.y, range);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

function drawTile(ctx, world, tx, ty, time, random) {
  const kind = tileAt(world, tx, ty);
  const x = tx * TILE;
  const y = ty * TILE;
  const wobble = Math.sin(tx * 12.9898 + ty * 78.233) * 43758.5453;
  const shade = (wobble - Math.floor(wobble)) * 0.08;
  if (kind === '#') {
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = '#5d452a';
    ctx.fillRect(x, y, TILE, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, y + TILE - 4, TILE, 4);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.moveTo(x, y + 14);
    ctx.lineTo(x + TILE, y + 14);
    ctx.stroke();
  } else if (kind === 'B') {
    ctx.fillStyle = '#7a2e22';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = '#93392a';
    ctx.fillRect(x, y, TILE, 4);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x + 8, y + TILE);
    ctx.moveTo(x + 24, y);
    ctx.lineTo(x + 24, y + TILE);
    ctx.stroke();
  } else if (kind === 'K') {
    ctx.fillStyle = '#8c7a5a';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = '#a08e6c';
    ctx.fillRect(x, y, TILE, 4);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  } else if (kind === 'O') {
    // The oven: hot iron, glowing mouth, embers breathing.
    const flicker = 0.75 + Math.sin(time * 6 + tx) * 0.15 + Math.sin(time * 13) * 0.1;
    ctx.fillStyle = '#2b2b30';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = `rgba(255, ${Math.floor(120 * flicker)}, 30, ${0.85 * flicker})`;
    ctx.beginPath();
    ctx.arc(x + 16, y + 18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.arc(x + 16, y + 18, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#555';
    ctx.fillRect(x + 2, y + 2, TILE - 4, 5);
  } else if (kind === 'T') {
    ctx.fillStyle = '#1d3319';
    ctx.beginPath();
    ctx.arc(x + 16, y + 16, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a4a24';
    ctx.beginPath();
    ctx.arc(x + 13, y + 13, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a5c2f';
    ctx.beginPath();
    ctx.arc(x + 18, y + 11, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'H') {
    ctx.fillStyle = '#c9a13b';
    ctx.beginPath();
    ctx.ellipse(x + 16, y + 18, 15, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dcbb55';
    ctx.beginPath();
    ctx.ellipse(x + 16, y + 14, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 85, 20, 0.6)';
    ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 16 + i * 5, y + 8);
      ctx.lineTo(x + 16 + i * 5, y + 22);
      ctx.stroke();
    }
  } else if (kind === '~') {
    const shimmer = Math.sin(time * 1.5 + tx * 0.8 + ty) * 0.08;
    ctx.fillStyle = `rgb(28, ${Math.floor(70 + shimmer * 100)}, 110)`;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = 'rgba(160, 210, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(x + 5, y + 10 + Math.sin(time * 2 + tx) * 2);
    ctx.lineTo(x + 27, y + 10 + Math.sin(time * 2 + tx) * 2);
    ctx.moveTo(x + 5, y + 22 + Math.cos(time * 1.7 + ty) * 2);
    ctx.lineTo(x + 27, y + 22 + Math.cos(time * 1.7 + ty) * 2);
    ctx.stroke();
  } else if (kind === 'G') {
    const open = gateUnlocked(world);
    ctx.fillStyle = open ? '#2f6b2f' : '#6b4a1f';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = open ? '#7ec850' : '#8a5f2a';
    ctx.fillRect(x + 3, y + 4, 5, TILE - 8);
    ctx.fillRect(x + 24, y + 4, 5, TILE - 8);
    ctx.fillRect(x + 3, y + 8, TILE - 6, 4);
    ctx.fillRect(x + 3, y + 20, TILE - 6, 4);
    if (open) {
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OPEN', x + 16, y + 16);
    }
  } else if (kind === ',' || kind === 'S') {
    ctx.fillStyle = `rgb(${Math.floor(96 + shade * 255)}, ${Math.floor(76 + shade * 200)}, ${Math.floor(48 + shade * 120)})`;
    ctx.fillRect(x, y, TILE, TILE);
    if (kind === 'S') {
      // The coop: a little fenced pen where the night began.
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
      ctx.fillStyle = '#6b4a1f';
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 26);
      ctx.lineTo(x + 16, y + 12);
      ctx.lineTo(x + 24, y + 26);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Grass, two tones + the odd blade.
    ctx.fillStyle = `rgb(${Math.floor(34 + shade * 255)}, ${Math.floor(58 + shade * 200)}, ${Math.floor(30 + shade * 120)})`;
    ctx.fillRect(x, y, TILE, TILE);
    if (shade > 0.05) {
      ctx.strokeStyle = 'rgba(120, 180, 90, 0.35)';
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 20);
      ctx.lineTo(x + 12, y + 12);
      ctx.moveTo(x + 20, y + 24);
      ctx.lineTo(x + 22, y + 16);
      ctx.stroke();
    }
  }
  void random;
}

export function drawWorld(ctx, game, time) {
  const { world } = game;
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) drawTile(ctx, world, tx, ty, time, game.random);
  }

  // The oven's heat glow spills out of the kitchen door.
  const ovenGlow = ctx.createRadialGradient(world.oven.x, world.oven.y, 4, world.oven.x, world.oven.y, 90);
  ovenGlow.addColorStop(0, 'rgba(255, 140, 40, 0.35)');
  ovenGlow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = ovenGlow;
  ctx.beginPath();
  ctx.arc(world.oven.x, world.oven.y, 90, 0, Math.PI * 2);
  ctx.fill();

  // Corn cobs, bobbing gently.
  for (const cob of world.corn) {
    if (cob.taken) continue;
    const bobY = Math.sin(time * 3 + cob.x) * 1.5;
    drawCornIcon(ctx, cob.x, cob.y + bobY, 13);
  }
  // Keys, glinting gold.
  for (const key of world.keys) {
    if (key.taken) continue;
    const pulse = 0.6 + Math.sin(time * 4 + key.x) * 0.25;
    const glow = ctx.createRadialGradient(key.x, key.y, 2, key.x, key.y, 22);
    glow.addColorStop(0, `rgba(255, 217, 74, ${0.5 * pulse})`);
    glow.addColorStop(1, 'rgba(255, 217, 74, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(key.x, key.y, 22, 0, Math.PI * 2);
    ctx.fill();
    drawKeyIcon(ctx, key.x, key.y, 22, true);
  }

  // The gate beacon: a soft light column when it is unlocked.
  if (gateUnlocked(world)) {
    const beam = ctx.createLinearGradient(0, world.gate.y - 40, 0, world.gate.y + 16);
    beam.addColorStop(0, 'rgba(126, 200, 80, 0)');
    beam.addColorStop(1, 'rgba(126, 200, 80, 0.5)');
    ctx.fillStyle = beam;
    ctx.fillRect(world.gate.x - 14, world.gate.y - 60, 28, 76);
  }

  // The moon.
  ctx.fillStyle = '#f4ecd8';
  ctx.beginPath();
  ctx.arc(60, 52, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 190, 160, 0.7)';
  ctx.beginPath();
  ctx.arc(54, 48, 4, 0, Math.PI * 2);
  ctx.arc(66, 58, 3, 0, Math.PI * 2);
  ctx.fill();
}

export function drawNight(ctx, game) {
  // Darkness on its own layer, lifted by lantern light, the oven and the
  // moon — punched as holes so the world beneath is never erased.
  if (!game.nightCanvas) {
    game.nightCanvas = document.createElement('canvas');
    game.nightCanvas.width = VIEW_W;
    game.nightCanvas.height = VIEW_H;
  }
  const night = game.nightCanvas.getContext('2d');
  night.clearRect(0, 0, VIEW_W, VIEW_H);
  night.fillStyle = NIGHT;
  night.fillRect(0, 0, VIEW_W, VIEW_H);
  night.globalCompositeOperation = 'destination-out';
  const cut = (x, y, r, alpha) => {
    const g = night.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${alpha})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    night.fillStyle = g;
    night.beginPath();
    night.arc(x, y, r, 0, Math.PI * 2);
    night.fill();
  };
  cut(game.turkey.x, game.turkey.y, 110, 0.75);
  cut(game.farmer.x, game.farmer.y, 130, 0.85);
  for (const dog of game.dogs) cut(dog.x, dog.y, 80, 0.6);
  cut(game.world.oven.x, game.world.oven.y, 110, 0.8);
  cut(60, 52, 70, 0.5);
  night.globalCompositeOperation = 'source-over';
  ctx.drawImage(game.nightCanvas, 0, 0);
}

export { drawHeart, drawKeyIcon, drawCornIcon };
