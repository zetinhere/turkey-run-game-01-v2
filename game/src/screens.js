// Title and end screens: the story, the controls, and the score breakdown
// when the turkey escapes — or becomes Thanksgiving dinner.
import { VIEW_W, VIEW_H, GAME } from './config.js';
import { formatTime } from './random.js';
import { drawTurkey } from './render.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5, 8, 18, 0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255, 217, 74, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function centerText(ctx, text, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_W / 2, y);
}

export function drawTitle(ctx, game) {
  // Dim the farm behind the title so it reads at a glance.
  ctx.fillStyle = 'rgba(5, 8, 18, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 330, 92, 660, 456);
  centerText(ctx, 'MIDNIGHT COOP', 150, 'bold 56px Georgia, serif', '#ffd94a');
  centerText(ctx, "— A Turkey's Great Escape —", 192, 'italic 21px Georgia, serif', '#f4ecd8');

  const story = [
    'Thanksgiving is coming, and the farmer has sharpened his carving knife.',
    'Tonight, while the farm sleeps, one turkey is sneaking out.',
    'Steal 3 keys, dodge the lantern, the dogs and the glowing oven,',
    'and slip through the north gate before dawn.',
  ];
  story.forEach((line, i) => centerText(ctx, line, 240 + i * 24, '16px Georgia, serif', '#e8e4d4'));

  const controls = [
    'WASD / ARROWS — sneak around the farm',
    'HOLD SHIFT — sneak slower and stay unseen',
    'CLICK — walk to a spot (mouse works too)',
    'HAY BALES — hide inside them, the lantern cannot see you',
    'P — pause      M — mute      R — restart',
  ];
  controls.forEach((line, i) => centerText(ctx, line, 360 + i * 22, '14px sans-serif', '#b8c4d8'));

  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) centerText(ctx, 'PRESS ENTER OR CLICK TO START', 500, 'bold 20px sans-serif', '#7ec850');
  centerText(ctx, '3 hearts · 300 seconds till dawn · never let the lantern find you', 524, '13px sans-serif', 'rgba(255,255,255,0.55)');

  // The hero turkey, sneaking in the panel's bottom-left corner.
  ctx.save();
  ctx.translate(VIEW_W / 2 - 288, 500);
  ctx.scale(1.6, 1.6);
  drawTurkey(ctx, { x: 0, y: 0, facing: 0, moving: true, walkPhase: game.time * 6, sneaking: true, invulnerable: 0 }, game.time);
  ctx.restore();
}

export function drawEnd(ctx, game) {
  const escaped = game.state === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(8, 26, 10, 0.66)' : 'rgba(28, 6, 8, 0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 300, 110, 600, 420);
  centerText(ctx, escaped ? 'ESCAPED!' : 'CAUGHT!', 168, 'bold 54px Georgia, serif', escaped ? '#7ec850' : '#ff5a6e');
  centerText(
    ctx,
    escaped
      ? 'The turkey slips through the gate and vanishes into the forest.'
      : game.caughtReason === 'dawn'
        ? 'Dawn broke over the farm — and the farmer locked the coop.'
        : game.caughtReason === 'oven'
          ? 'The oven was hotter than the turkey expected.'
          : game.caughtReason === 'dog'
            ? 'The dog caught the turkey by the tail feathers.'
            : 'The farmer caught the turkey — Thanksgiving dinner is served.',
    214,
    'italic 17px Georgia, serif',
    '#e8e4d4',
  );

  const rows = [
    ['Corn gobbled', `${game.cornGot} × ${GAME.cornScore}`, game.cornGot * GAME.cornScore],
    ['Keys stolen', `${game.keysGot} × ${GAME.keyScore}`, game.keysGot * GAME.keyScore],
    ['Time to spare', formatTime(Math.max(0, game.timeLeft)), Math.floor(Math.max(0, game.timeLeft)) * GAME.timeBonusPerSecond],
    ['Ghost Gobbler (never spotted)', game.everSpotted ? 'no' : 'yes', game.everSpotted ? 0 : GAME.ghostBonus],
  ];
  if (!escaped) rows[2] = ['Time to spare', '—', 0];
  let y = 262;
  for (const [label, value, points] of rows) {
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8e4d4';
    ctx.fillText(label, VIEW_W / 2 - 260, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(`${value}   +${points}`, VIEW_W / 2 + 260, y);
    y += 30;
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 260, y - 8);
  ctx.lineTo(VIEW_W / 2 + 260, y - 8);
  ctx.stroke();
  centerText(ctx, `FINAL SCORE  ${game.score}`, y + 22, 'bold 26px sans-serif', '#ffd94a');

  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) centerText(ctx, 'PRESS R TO PLAY AGAIN', 486, 'bold 18px sans-serif', '#fff');
}
