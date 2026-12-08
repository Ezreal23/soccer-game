// Keyboard and mouse state, in canvas coordinates. The game reads this each
// step; nothing here knows about soccer, only about keys and the pointer.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    // Pointer in logical canvas pixels (the renderer scales the canvas).
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    // Edge-triggered actions, consumed by the world each step.
    passPressed: false,
    shootPressed: false,
    switchPressed: false,
    anyPressed: false,
    restartPressed: false,
  };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    input.mouseX = (event.clientX - rect.left) * scaleX;
    input.mouseY = (event.clientY - rect.top) * scaleY;
  }

  function keyName(event) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    return key === ' ' ? 'space' : key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(event.key.toLowerCase()) || event.key === ' ') {
      event.preventDefault();
    }
    if (!event.repeat) {
      if (key === 'space') input.passPressed = true;
      if (key === 'x' || key === 'enter') input.shootPressed = true;
      if (key === 'tab') input.switchPressed = true;
      if (key === 'r') input.restartPressed = true;
      input.anyPressed = true;
    }
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', toCanvas);
  canvas.addEventListener('pointerdown', (event) => {
    toCanvas(event);
    input.mouseDown = true;
    input.shootPressed = true;
    input.anyPressed = true;
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });

  input.axis = function axis() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  };

  input.sprinting = function sprinting() {
    return keys.has('shift');
  };

  input.consume = function consume() {
    const out = {
      pass: input.passPressed,
      shoot: input.shootPressed,
      switch: input.switchPressed,
      any: input.anyPressed,
      restart: input.restartPressed,
    };
    input.passPressed = false;
    input.shootPressed = false;
    input.switchPressed = false;
    input.anyPressed = false;
    input.restartPressed = false;
    return out;
  };

  return input;
}

// A scripted input for the screenshot autopilot and for AI-controlled teams:
// the world asks it where to run and when to pass or shoot.
export function createScriptedInput() {
  return {
    keys: new Set(),
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    axis() {
      return { x: 0, y: 0 };
    },
    sprinting() {
      return false;
    },
    consume() {
      return { pass: false, shoot: false, switch: false, any: false, restart: false };
    },
  };
}
