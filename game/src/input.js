// SAMUDRA — keyboard and mouse. The game is played with both: arrows or
// WASD steer and thrust, E scans, H harvests, F docks, and the mouse sets
// an autopilot waypoint or clicks a body to fly to it. Edge detection
// (wasPressed / wasClicked) lets the game react once per key press.
export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, inside: false, clicked: false, worldX: 0, worldY: 0 };

  function keyName(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(keyName(e));
    down.add(keyName(e));
  });
  window.addEventListener('keyup', (e) => {
    down.delete(keyName(e));
  });
  window.addEventListener('blur', () => {
    down.clear();
  });

  function setMouse(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    mouse.inside = mouse.x >= 0 && mouse.x < canvas.width && mouse.y >= 0 && mouse.y < canvas.height;
  }

  canvas.addEventListener('mousemove', setMouse);
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    setMouse(e);
    mouse.clicked = true;
  });

  return {
    mouse,
    isDown(code) {
      return down.has(code);
    },
    // True when any of the codes is held.
    anyDown(codes) {
      return codes.some((c) => down.has(c));
    },
    // True once, on the frame after the key went down.
    wasPressed(code) {
      return pressed.has(code);
    },
    wasAnyPressed(codes) {
      return codes.some((c) => pressed.has(c));
    },
    wasClicked() {
      return mouse.clicked;
    },
    // Steer axis from the arrow keys / WASD: -1 left, +1 right.
    steerAxis(leftCodes, rightCodes) {
      const left = leftCodes.some((c) => down.has(c)) ? 1 : 0;
      const right = rightCodes.some((c) => down.has(c)) ? 1 : 0;
      return right - left;
    },
    // Called at the end of every frame: edges live for one frame only.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
