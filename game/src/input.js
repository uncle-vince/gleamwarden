// Keyboard and mouse input. Keys are tracked as a held-set so flight is
// smooth; the mouse steers the skiff toward the pointer while it moves, and
// either Space or a held mouse button fires.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const input = {
    mouseX: null,
    mouseY: null,
    mouseDown: false,
    usingMouse: false,
    held,
    wasPressed(code) {
      return pressed.has(code);
    },
    axisX() {
      let x = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
      return x;
    },
    axisY() {
      let y = 0;
      if (held.has('ArrowUp') || held.has('KeyW')) y -= 1;
      if (held.has('ArrowDown') || held.has('KeyS')) y += 1;
      return y;
    },
    firing() {
      return held.has('Space') || input.mouseDown;
    },
    endFrame() {
      pressed.clear();
    },
  };

  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
    input.usingMouse = false;
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    input.mouseDown = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = toGame(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.usingMouse = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toGame(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.usingMouse = true;
    input.mouseDown = true;
    pressed.add('Pointer');
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
  return input;
}
