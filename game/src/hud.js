// The HUD: hearts, keys, corn, score, the countdown to dawn and the
// farmer's suspicion meter — plus the objective line and the alerts.
import { VIEW_W, GAME } from './config.js';
import { formatTime } from './random.js';
import { drawHeart, drawKeyIcon, drawCornIcon } from './render.js';

export function drawHud(ctx, game) {
  const { turkey, score, timeLeft, keysGot } = game;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(5, 8, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, 46);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(0, 46, VIEW_W, 1);

  // Hearts.
  for (let i = 0; i < GAME.hearts; i++) {
    drawHeart(ctx, 26 + i * 26, 23, 20, i < turkey.hearts);
  }
  // Keys.
  for (let i = 0; i < GAME.keysNeeded; i++) {
    drawKeyIcon(ctx, 110 + i * 30, 23, 20, i < keysGot);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${keysGot}/${GAME.keysNeeded}`, 196, 24);

  // Corn + score.
  drawCornIcon(ctx, 262, 23, 15);
  ctx.fillText(`x ${game.cornGot}`, 276, 24);
  ctx.textAlign = 'right';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`SCORE ${score}`, 560, 24);

  // Dawn countdown.
  const urgent = timeLeft < 60;
  ctx.fillStyle = urgent && Math.floor(game.time * 3) % 2 === 0 ? '#ff6b6b' : '#ffd94a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`DAWN ${formatTime(timeLeft)}`, 700, 24);

  // Objective: short, so it fits the bar. The full gate instruction
  // becomes a banner below the bar once every key is stolen.
  ctx.textAlign = 'left';
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  if (keysGot < GAME.keysNeeded) {
    const remaining = GAME.keysNeeded - keysGot;
    ctx.fillText(`Steal ${remaining} more key${remaining > 1 ? 's' : ''}`, 760, 24);
  } else {
    ctx.fillStyle = '#7ec850';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('ALL KEYS — GO!', 760, 24);
    const banner = 'ALL KEYS STOLEN — RUN FOR THE NORTH GATE!';
    ctx.font = 'bold 15px sans-serif';
    const bw = ctx.measureText(banner).width + 24;
    ctx.fillStyle = 'rgba(5, 8, 18, 0.75)';
    ctx.fillRect((VIEW_W - bw) / 2, 52, bw, 26);
    ctx.strokeStyle = 'rgba(126, 200, 80, 0.7)';
    ctx.strokeRect((VIEW_W - bw) / 2 + 0.5, 52.5, bw - 1, 25);
    ctx.fillStyle = '#7ec850';
    ctx.textAlign = 'center';
    ctx.fillText(banner, VIEW_W / 2, 70);
    ctx.textAlign = 'left';
  }

  // Suspicion meter, under the bar, only while the farmer is onto something.
  const alert = game.farmer.alert;
  if (alert > 4) {
    const w = 260;
    const x = (VIEW_W - w) / 2;
    const y = 56;
    ctx.fillStyle = 'rgba(5, 8, 18, 0.7)';
    ctx.fillRect(x - 8, y - 8, w + 16, 30);
    ctx.fillStyle = '#222';
    ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = alert > 80 ? '#ff3b30' : alert > 45 ? '#ff9500' : '#ffd94a';
    ctx.fillRect(x, y, (w * alert) / 100, 10);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 9);
    ctx.fillStyle = alert > 80 ? '#ff3b30' : '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    const label = alert > 80 ? 'HE SEES YOU — RUN!' : alert > 45 ? 'Suspicious…' : 'Did he hear that?';
    ctx.fillText(label, VIEW_W / 2, y + 24);
  }

  // Heat warning while the oven cooks the turkey.
  if (turkey.heat > 0.05) {
    const w = 200;
    const x = (VIEW_W - w) / 2;
    const y = 96;
    ctx.fillStyle = 'rgba(5, 8, 18, 0.7)';
    ctx.fillRect(x - 8, y - 8, w + 16, 28);
    ctx.fillStyle = '#3a1500';
    ctx.fillRect(x, y, w, 9);
    ctx.fillStyle = '#ff6a00';
    ctx.fillRect(x, y, (w * turkey.heat) / 1, 9);
    ctx.fillStyle = '#ffb37a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE OVEN IS TOO HOT — MOVE!', VIEW_W / 2, y + 21);
  }

  // "Hidden" tag while tucked inside a hay bale.
  if (turkey.inHay && game.state === 'playing') {
    ctx.fillStyle = 'rgba(126, 200, 80, 0.95)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN IN THE HAY', turkey.x, turkey.y - 26);
  }

  // Sneak tag.
  if (turkey.sneaking && turkey.moving && game.state === 'playing') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('sneaking…', turkey.x, turkey.y + 28);
  }
  ctx.restore();
}
