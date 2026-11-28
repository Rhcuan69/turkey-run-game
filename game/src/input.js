// Keyboard, mouse and touch input for Turkey Run. One object reads the
// controls every frame; the loop asks it for a direction and for the actions
// (confirm, pause, mute) that happened since the last frame.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

/** Keys that jump, duck, confirm, pause and mute. */
const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Space', 'Enter', 'ArrowUp', 'KeyW']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

/** Wire the canvas and the window; returns the input reader. */
export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let pointerDown = false;

  function onKeyDown(event) {
    if (JUMP_KEYS.has(event.code) || DUCK_KEYS.has(event.code) || event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    if (CONFIRM_KEYS.has(event.code)) actions |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(event.code)) actions |= ACTION_PAUSE;
    if (MUTE_KEYS.has(event.code)) actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    event.preventDefault();
    pointerDown = true;
    actions |= ACTION_CONFIRM;
  }

  function onPointerUp() {
    pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** -1, 0 or 1: lean back, cruise, or push ahead. */
    direction() {
      const left = held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0;
      const right = held.has('ArrowRight') || held.has('KeyD') ? 1 : 0;
      return right - left;
    },
    /** Is a jump control held (keyboard, or a pointer held down)? */
    jumpHeld() {
      return pointerDown || [...JUMP_KEYS].some((code) => held.has(code));
    },
    /** Is a duck control held? */
    duckHeld() {
      return [...DUCK_KEYS].some((code) => held.has(code));
    },
    /** Actions since the last call, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
