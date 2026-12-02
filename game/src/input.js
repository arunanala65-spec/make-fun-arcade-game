// Keyboard and mouse state, sampled once per fixed step so controls answer in the same frame.

export function makeInput(canvas, field) {
  const keys = new Set();
  let mouseDown = false;
  const state = {
    moveX: 0,
    moveY: 0,
    aimX: field.width / 2,
    aimY: field.height / 2 - 160,
    firing: false,
    dashPressed: false,
    startPressed: false,
    pausePressed: false,
  };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * field.width,
      y: ((event.clientY - rect.top) / rect.height) * field.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!event.repeat) {
      if (key === 'shift') state.dashPressed = true;
      if (key === 'enter') state.startPressed = true;
      if (key === 'p' || key === 'escape') state.pausePressed = true;
    }
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointermove', (event) => {
    const point = toField(event);
    state.aimX = point.x;
    state.aimY = point.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toField(event);
    state.aimX = point.x;
    state.aimY = point.y;
    mouseDown = true;
    state.firing = true;
  });
  window.addEventListener('pointerup', () => { mouseDown = false; state.firing = false; });

  function sample() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    const length = Math.hypot(x, y) || 1;
    state.moveX = x / length;
    state.moveY = y / length;
    state.firing = state.firing || keys.has(' ');
    if (!keys.has(' ') && !mouseDown) state.firing = false;
    return state;
  }

  function consume() {
    state.dashPressed = false;
    state.startPressed = false;
    state.pausePressed = false;
  }

  return { state, sample, consume };
}
