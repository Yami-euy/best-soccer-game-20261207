// Keyboard and mouse input. Held keys give a steering direction; one-shot presses (shoot,
// pass, confirm, pause, sprint is held) are queued as bit flags and taken once by the loop, so
// a press between two frames is never lost and never counted twice. The mouse position is kept
// in logical 1280x720 coordinates so a click on the pitch can aim a pass or a shot.

export const ACTION_SHOOT = 1;
export const ACTION_PASS = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const SHOOT = new Set(['Space', 'KeyJ']);
const PASS = new Set(['KeyK', 'KeyX']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);

export function createInput(canvas) {
  const keys = { up: false, down: false, left: false, right: false, sprint: false };
  let actions = 0;
  let mouse = { x: 640, y: 360, inside: false, clicked: false, clickX: 0, clickY: 0 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) keys.up = true;
    else if (DOWN.has(event.code)) keys.down = true;
    else if (LEFT.has(event.code)) keys.left = true;
    else if (RIGHT.has(event.code)) keys.right = true;
    else if (SPRINT.has(event.code)) keys.sprint = true;
    else if (SHOOT.has(event.code)) { if (!event.repeat) actions |= ACTION_SHOOT; }
    else if (PASS.has(event.code)) { if (!event.repeat) actions |= ACTION_PASS; }
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) keys.up = false;
    else if (DOWN.has(event.code)) keys.down = false;
    else if (LEFT.has(event.code)) keys.left = false;
    else if (RIGHT.has(event.code)) keys.right = false;
    else if (SPRINT.has(event.code)) keys.sprint = false;
  });
  window.addEventListener('blur', () => {
    keys.up = keys.down = keys.left = keys.right = keys.sprint = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    mouse = { ...mouse, x: point.x, y: point.y, inside: true };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    mouse = { ...mouse, x: point.x, y: point.y, inside: true, clicked: true, clickX: point.x, clickY: point.y };
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Normalised steering direction from the held movement keys. */
    moveDirection() {
      const x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length };
    },
    sprinting() {
      return keys.sprint;
    },
    mousePosition() {
      return mouse;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. With a mask, only those
     * bits are taken and the rest stay queued for the next caller. */
    takeActions(mask) {
      const wanted = mask === undefined ? actions : actions & mask;
      actions &= ~wanted;
      return wanted;
    },
    /** The last click point on the pitch, if one arrived since the last call. */
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
  };
}
