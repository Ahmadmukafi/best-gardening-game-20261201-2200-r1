// Keyboard and pointer input. Number keys pick a seed (1-5) or the can (6 / W); Space
// confirms or ends the day; P pauses; R restarts; M mutes. Pointer clicks are queued
// with their field coordinates, so a click between two frames is never lost. The
// pointer position is converted to field coordinates with the same scale the renderer
// uses, so the watering can follows the cursor exactly.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

const TOOL_KEYS = {
  Digit1: 'lobak',
  Digit2: 'wortel',
  Digit3: 'tomat',
  Digit4: 'labu',
  Digit5: 'bunga',
  Digit6: 'water',
  KeyW: 'water',
};
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const RESTART = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let actions = 0;
  let pendingTool = null;
  let click = null;
  const cursor = { x: FIELD.width / 2, y: FIELD.height / 2, inside: false };

  function toField(event) {
    const rect = target.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (TOOL_KEYS[event.code]) {
      pendingTool = TOOL_KEYS[event.code];
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  target.addEventListener('pointermove', (event) => {
    const p = toField(event);
    cursor.x = p.x;
    cursor.y = p.y;
    cursor.inside = true;
  });
  target.addEventListener('pointerdown', (event) => {
    const p = toField(event);
    cursor.x = p.x;
    cursor.y = p.y;
    cursor.inside = true;
    click = p;
    // A click is NOT a confirm press: on the play screen Space ends the day, and a
    // plot click must never end the day by accident. Clicks are taken via takeClick().
  });
  target.addEventListener('pointerleave', () => {
    cursor.inside = false;
  });

  return {
    /** The cursor in field coordinates. */
    cursor() {
      return cursor;
    },
    /** The tool key pressed since the last call, or null. */
    takeTool() {
      const tool = pendingTool;
      pendingTool = null;
      return tool;
    },
    /** The pointer click since the last call, as field coordinates, or null. */
    takeClick() {
      const at = click;
      click = null;
      return at;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
