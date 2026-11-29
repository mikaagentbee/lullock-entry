// Keyboard and pointer input. Held keys turn the ring; dragging it turns it too.
// One-shot presses (begin, again) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.
import { TURN } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_AGAIN = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const AGAIN = new Set(['KeyR']);

/**
 * `target` is the canvas: dragging anywhere on it turns the ring, so a tired player
 * never has to grab a small handle. `onGesture` runs on the first touch or key, so
 * the audio can start (browsers only allow sound after a gesture).
 */
export function createInput(target, onGesture) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragging = false;
  let lastX = 0;
  let dragVel = 0;

  function gesture() {
    if (onGesture) onGesture();
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (AGAIN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_AGAIN;
    } else return;
    gesture();
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
    dragVel = 0;
  });

  target.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastX = event.clientX;
    dragVel = 0;
    gesture();
    target.setPointerCapture(event.pointerId);
  });
  target.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    // A slow drag is a slow turn: sideways pixels become ring speed, capped gentle.
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    dragVel = Math.max(-TURN.maxSpeed, Math.min(TURN.maxSpeed, dx * 0.006));
  });
  function endDrag() {
    dragging = false;
    dragVel = 0;
  }
  target.addEventListener('pointerup', endDrag);
  target.addEventListener('pointercancel', endDrag);

  return {
    /** The ring speed the player asks for right now, in radians per second. */
    targetVelocity() {
      if (dragging) return dragVel;
      return ((right ? 1 : 0) - (left ? 1 : 0)) * TURN.maxSpeed;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
