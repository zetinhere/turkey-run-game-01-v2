// Keyboard and mouse input. WASD / arrows move, Shift sneaks, E interacts,
// P pauses, M mutes, Enter starts, R restarts. Clicking the farm sets a
// move target the turkey steers toward, so the game plays with mouse alone.
export function createInput(canvas, onAction) {
  const keys = new Set();
  const input = {
    keys,
    moveTarget: null, // {x, y} in world pixels, or null
    consumeAction(action) {
      const hit = input.actions.has(action);
      if (hit) input.actions.delete(action);
      return hit;
    },
    actions: new Set(),
  };

  const ACTION_KEYS = {
    Enter: 'start',
    Space: 'start',
    KeyP: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
    KeyE: 'interact',
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    const action = ACTION_KEYS[event.code];
    if (action) {
      input.actions.add(action);
      onAction(action);
      event.preventDefault();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    input.moveTarget = point;
    input.actions.add('start');
    onAction('start');
    event.preventDefault();
  });

  return input;
}

// The current move direction from keys, or from the click target.
export function readMove(input, turkey) {
  let dx = 0;
  let dy = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) dx -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) dx += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) dy -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) dy += 1;
  if (dx !== 0 || dy !== 0) {
    input.moveTarget = null; // keys take over from the mouse
    const len = Math.hypot(dx, dy);
    return { x: dx / len, y: dy / len, byMouse: false };
  }
  if (input.moveTarget) {
    const tx = input.moveTarget.x - turkey.x;
    const ty = input.moveTarget.y - turkey.y;
    const len = Math.hypot(tx, ty);
    if (len < 6) {
      input.moveTarget = null;
      return { x: 0, y: 0, byMouse: true };
    }
    return { x: tx / len, y: ty / len, byMouse: true };
  }
  return { x: 0, y: 0, byMouse: false };
}

export function isSneaking(input) {
  return input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
}
