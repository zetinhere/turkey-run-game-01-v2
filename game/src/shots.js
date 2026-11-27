// Screenshot mode: ?shot=start|play|escaped|caught&seed=N renders one fixed,
// deterministic scene, so the dossier screenshots show the game at its best
// without a human having to play it. The play shot stages a tense moment:
// the turkey tucked behind hay, the farmer's lantern sweeping past, Gravy
// on patrol, two keys already stolen.
import { tileCenter } from './config.js';

export function applyShot(game, shot) {
  const { turkey, farmer, dogs, world } = game;
  if (shot === 'start') {
    game.state = 'title';
    return;
  }
  if (shot === 'play') {
    game.state = 'playing';
    // Turkey tucked inside the hay at (9, 11), two keys + some corn got.
    const hide = tileCenter(9, 11);
    turkey.x = hide.x;
    turkey.y = hide.y;
    turkey.facing = Math.PI / 2;
    turkey.sneaking = true;
    turkey.moving = true;
    turkey.inHay = true;
    turkey.walkPhase = 1.2;
    world.keys[0].taken = true;
    world.keys[1].taken = true;
    world.corn[0].taken = true;
    world.corn[1].taken = true;
    world.corn[3].taken = true;
    game.keysGot = 2;
    game.cornGot = 3;
    game.score = 2 * 500 + 3 * 25;
    game.timeLeft = 187;
    // The farmer mid-patrol, lantern cone sweeping toward the hay.
    farmer.x = tileCenter(12, 10).x;
    farmer.y = tileCenter(12, 10).y;
    farmer.facing = Math.PI * 0.78;
    farmer.alert = 62;
    farmer.sees = true;
    // Gravy on the north patrol, Biscuit mid-field.
    dogs[1].x = tileCenter(24, 5).x;
    dogs[1].y = tileCenter(24, 5).y;
    dogs[1].facing = -Math.PI / 2;
    dogs[0].x = tileCenter(13, 12).x;
    dogs[0].y = tileCenter(13, 12).y;
    dogs[0].facing = Math.PI;
    return;
  }
  if (shot === 'escaped') {
    game.state = 'escaped';
    game.keysGot = 3;
    game.cornGot = 6;
    game.timeLeft = 96;
    game.score = 3 * 500 + 6 * 25 + 96 * 10 + 500;
    game.everSpotted = false;
    world.keys.forEach((k) => { k.taken = true; });
    for (let i = 0; i < 6; i++) world.corn[i].taken = true;
    turkey.x = tileCenter(26, 1).x;
    turkey.y = tileCenter(26, 1).y;
    turkey.facing = -Math.PI / 2;
    return;
  }
  if (shot === 'caught') {
    game.state = 'caught';
    game.caughtReason = 'farmer';
    game.keysGot = 2;
    game.cornGot = 4;
    game.timeLeft = 132;
    game.score = 2 * 500 + 4 * 25;
    game.everSpotted = true;
    turkey.hearts = 0;
    world.keys[0].taken = true;
    world.keys[1].taken = true;
    for (let i = 0; i < 4; i++) world.corn[i].taken = true;
    // The farmer stands over the turkey, knife out.
    farmer.x = turkey.x + 30;
    farmer.y = turkey.y - 6;
    farmer.facing = Math.PI;
    farmer.knifeOut = true;
    farmer.state = 'chase';
    farmer.alert = 100;
    return;
  }
}
