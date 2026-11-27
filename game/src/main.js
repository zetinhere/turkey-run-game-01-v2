// Midnight Coop: the game loop. States: title → playing → escaped/caught.
// The turkey steals 3 keys and slips out the north gate before dawn, while
// the farmer sweeps his lantern, the dogs patrol, and the oven glows hot.
import { GAME, FARMER, DOG } from './config.js';
import { makeRandom } from './random.js';
import { buildWorld, collectPickups, gateUnlocked, atGate } from './world.js';
import { createTurkey, updateTurkey, turkeyCaught, updateOvenHeat } from './turkey.js';
import { createFarmer, updateFarmer } from './farmer.js';
import { createDog, updateDog, barkRaisesFarmer } from './dog.js';
import { createInput, readMove, isSneaking } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld, drawNight, drawCone, drawTurkey, drawFarmer, drawDog } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawEnd } from './screens.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = createAudio();

const game = {
  state: 'title', // title | playing | paused | escaped | caught
  time: 0,
  timeLeft: GAME.timeLimit,
  score: 0,
  cornGot: 0,
  keysGot: 0,
  everSpotted: false,
  caughtReason: null,
  random: makeRandom(seed),
  world: buildWorld(),
  turkey: null,
  farmer: null,
  dogs: [],
  nightCanvas: null,
};
game.turkey = createTurkey(game.world.start);
game.farmer = createFarmer();
game.dogs = DOG.patrols.map((spec) => createDog(spec));

const input = createInput(canvas, (action) => {
  if (action === 'start') {
    audio.unlock();
    if (game.state === 'title') startGame();
  } else if (action === 'pause') {
    if (game.state === 'playing') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'playing';
  } else if (action === 'mute') {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  } else if (action === 'restart') {
    if (game.state === 'escaped' || game.state === 'caught') startGame();
  }
});

function announce(text) {
  statusEl.textContent = text;
}

function startGame() {
  game.world = buildWorld();
  game.turkey = createTurkey(game.world.start);
  game.farmer = createFarmer();
  game.dogs = DOG.patrols.map((spec) => createDog(spec));
  game.state = 'playing';
  game.timeLeft = GAME.timeLimit;
  game.score = 0;
  game.cornGot = 0;
  game.keysGot = 0;
  game.everSpotted = false;
  game.caughtReason = null;
  audio.gobble();
  announce('The escape begins. Steal 3 keys and reach the north gate before dawn.');
}

function endGame(escaped, reason) {
  game.state = escaped ? 'escaped' : 'caught';
  game.caughtReason = reason;
  if (escaped) {
    const timeBonus = Math.floor(Math.max(0, game.timeLeft)) * GAME.timeBonusPerSecond;
    const ghost = game.everSpotted ? 0 : GAME.ghostBonus;
    game.score += timeBonus + ghost;
    audio.win();
    announce(`Escaped! Final score ${game.score}.`);
  } else {
    audio.lose();
    announce('Caught! Press R to try again.');
  }
}

function onCaught(by) {
  if (game.state !== 'playing' || game.turkey.invulnerable > 0) return;
  audio.caught();
  const heartsLeft = turkeyCaught(game.turkey, game.world);
  game.farmer = createFarmer();
  game.dogs = DOG.patrols.map((spec) => createDog(spec));
  if (heartsLeft <= 0) {
    endGame(false, by);
  } else {
    announce(`Caught by the ${by === 'dog' ? 'dog' : 'farmer'}! ${heartsLeft} heart${heartsLeft > 1 ? 's' : ''} left. Back to the coop.`);
  }
}

function onBark() {
  audio.bark();
}

function update(dt) {
  // Screenshot mode freezes the simulation: the staged scene never moves,
  // so every screenshot renders the same frame.
  if (shot) return;
  if (game.state !== 'playing') return;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    endGame(false, 'dawn');
    return;
  }

  const move = readMove(input, game.turkey);
  updateTurkey(game.turkey, game.world, move, isSneaking(input), dt);

  // The oven burns.
  if (updateOvenHeat(game.turkey, game.world, game.world.oven, dt)) {
    audio.burn();
    const heartsLeft = turkeyCaught(game.turkey, game.world);
    if (heartsLeft <= 0) {
      endGame(false, 'oven');
      return;
    }
    announce('Ouch! The oven burned the turkey. Back to the coop.');
  }

  // Pickups.
  collectPickups(game.world, game.turkey, () => {
    game.cornGot += 1;
    game.score += GAME.cornScore;
    audio.pickup();
  }, () => {
    game.keysGot += 1;
    game.score += GAME.keyScore;
    audio.key();
    announce(`Key ${game.keysGot} of ${GAME.keysNeeded} stolen!`);
  });

  // The farmer and the dogs.
  updateFarmer(game.farmer, game.world, game.turkey, dt, onCaught);
  if (game.farmer.state === 'chase') game.everSpotted = true;
  for (const dog of game.dogs) {
    updateDog(dog, game.world, game.turkey, dt, onCaught, onBark);
    if (dog.state === 'chase') game.everSpotted = true;
  }
  barkRaisesFarmer(game.farmer, game.dogs, dt);

  // Escape?
  if (gateUnlocked(game.world) && atGate(game.world, game.turkey)) {
    endGame(true, null);
  }
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawWorld(ctx, game, game.time);
  drawNight(ctx, game);
  // Lantern light cuts through the dark.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawCone(ctx, game.farmer, FARMER.coneRange, FARMER.coneHalfAngle, 'rgba(255, 214, 130, 0.16)');
  for (const dog of game.dogs) {
    drawCone(ctx, dog, DOG.coneRange, DOG.coneHalfAngle, 'rgba(255, 220, 150, 0.10)');
  }
  ctx.restore();
  for (const dog of game.dogs) drawDog(ctx, dog, game.time);
  drawFarmer(ctx, game.farmer);
  drawTurkey(ctx, game.turkey, game.time);

  if (game.state === 'playing' || game.state === 'paused') {
    drawHud(ctx, game);
    if (game.state === 'paused') {
      ctx.fillStyle = 'rgba(5, 8, 18, 0.6)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = 'bold 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd94a';
      ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2 - 10);
      ctx.font = '16px sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText('Press P to keep sneaking', canvas.width / 2, canvas.height / 2 + 26);
    }
  } else if (game.state === 'title') {
    drawTitle(ctx, game);
  } else {
    drawHud(ctx, game);
    drawEnd(ctx, game);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

if (shot) applyShot(game, shot);
announce('Midnight Coop: a turkey escape game. Press Enter to start.');
requestAnimationFrame(frame);
