// Sunset Strikers — keyboard and mouse input.
// Tracks held keys, the mouse position on the canvas, and edge events
// (pressed / released this frame) so a charged shot fires exactly on release.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const released = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };

  function keyName(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(keyName(e));
    keys.add(keyName(e));
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(keyName(e));
    released.add(keyName(e));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    mouse.clicked = true;
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    // Held-state queries, read every frame by the player controller.
    isDown(code) {
      return keys.has(code);
    },
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    sprinting() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight');
    },
    // Edge queries, true only on the frame the event happened.
    wasPressed(code) {
      return pressed.has(code);
    },
    wasReleased(code) {
      return released.has(code);
    },
    mouseClicked() {
      return mouse.clicked;
    },
    isMouseDown() {
      return mouse.down;
    },
    mousePos() {
      return { x: mouse.x, y: mouse.y };
    },
    // Called at the end of each frame so edges do not leak into the next one.
    endFrame() {
      pressed.clear();
      released.clear();
      mouse.clicked = false;
    },
  };
}
